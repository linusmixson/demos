#!/usr/bin/env node
/**
 * Live Real-Chrome WebGPU End-to-End Verification & Benchmark Suite
 * Zero external dependencies — uses Node 24 built-in http, WebSocket, child_process.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
function getArg(flag, fallback) {
    const i = args.indexOf(flag);
    return (i >= 0 && i + 1 < args.length) ? args[i + 1] : fallback;
}

const OUT_DIR = path.resolve(getArg('--out-dir', path.join(__dirname, 'out')));
const ARTIFACT_DIR = getArg('--artifact-dir', '');
const TARGET_URL = getArg('--url', '');
const CHROME_BIN = getArg('--chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');

fs.mkdirSync(OUT_DIR, { recursive: true });
if (ARTIFACT_DIR) fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.wgsl': 'text/plain; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
};

function startStaticServer(rootDir) {
    return new Promise((resolve, reject) => {
        const server = http.createServer((req, res) => {
            const urlPath = (req.url || '/').split('?')[0];
            const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
            const full = path.resolve(rootDir, rel);
            if (!full.startsWith(rootDir)) {
                res.writeHead(403);
                res.end('Forbidden');
                return;
            }
            fs.readFile(full, (err, data) => {
                if (err) {
                    res.writeHead(404);
                    res.end(`Not found: ${rel}`);
                    return;
                }
                const ext = path.extname(full).toLowerCase();
                res.writeHead(200, {
                    'Content-Type': MIME[ext] || 'application/octet-stream',
                    'Cache-Control': 'no-store',
                });
                res.end(data);
            });
        });
        server.on('error', reject);
        server.listen(0, '127.0.0.1', () => {
            const { port } = server.address();
            resolve({ server, url: `http://127.0.0.1:${port}/` });
        });
    });
}

async function waitForJson(url, timeoutMs = 15000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        try {
            const r = await fetch(url);
            if (r.ok) return await r.json();
        } catch {
            // retry
        }
        await new Promise((r) => setTimeout(r, 150));
    }
    throw new Error(`Timed out waiting for ${url}`);
}

class CdpClient {
    constructor(wsUrl) {
        this.wsUrl = wsUrl;
        this.ws = null;
        this.nextId = 1;
        this.pending = new Map();
        this.events = new Map();
    }

    async connect() {
        await new Promise((resolve, reject) => {
            const ws = new WebSocket(this.wsUrl);
            this.ws = ws;
            ws.addEventListener('open', resolve);
            ws.addEventListener('error', (e) => reject(new Error(`WS error: ${e.message || e}`)));
            ws.addEventListener('message', (ev) => {
                const msg = JSON.parse(ev.data);
                if (msg.id) {
                    const p = this.pending.get(msg.id);
                    if (p) {
                        this.pending.delete(msg.id);
                        if (msg.error) p.reject(new Error(`CDP ${p.method}: ${msg.error.message}`));
                        else p.resolve(msg.result);
                    }
                } else if (msg.method) {
                    const handlers = this.events.get(msg.method);
                    if (handlers) for (const fn of handlers) fn(msg.params);
                }
            });
        });
    }

    on(method, fn) {
        if (!this.events.has(method)) this.events.set(method, []);
        this.events.get(method).push(fn);
    }

    send(method, params = {}) {
        const id = this.nextId++;
        return new Promise((resolve, reject) => {
            this.pending.set(id, { resolve, reject, method });
            this.ws.send(JSON.stringify({ id, method, params }));
        });
    }

    async eval(expression) {
        const res = await this.send('Runtime.evaluate', {
            expression,
            awaitPromise: true,
            returnByValue: true,
        });
        if (res.exceptionDetails) {
            const txt = res.exceptionDetails.exception?.description || res.exceptionDetails.text;
            throw new Error(`Page eval exception: ${txt}`);
        }
        return res.result?.value;
    }

    close() {
        try { this.ws?.close(); } catch {}
    }
}

async function capturePng(cdp, filename, copyToArtifact = false) {
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(data, 'base64');
    const outPath = path.join(OUT_DIR, filename);
    fs.writeFileSync(outPath, buf);
    if (copyToArtifact && ARTIFACT_DIR) {
        fs.writeFileSync(path.join(ARTIFACT_DIR, filename), buf);
    }
    // Quick PNG IHDR dimension check
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    return { outPath, bytes: buf.length, width: w, height: h };
}

async function main() {
    let server = null;
    let url = TARGET_URL;
    if (!url) {
        const started = await startStaticServer(WEB_ROOT);
        server = started.server;
        url = started.url;
    }
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'webgpu-verify-'));
    const debugPort = 9222 + Math.floor(Math.random() * 500);

    const chromeArgs = [
        '--headless=new',
        '--window-size=1280,720',
        '--force-device-scale-factor=1',
        '--enable-unsafe-webgpu',
        '--use-angle=metal',
        '--enable-features=WebGPUDeveloperFeatures',
        '--disable-gpu-sandbox',
        '--no-first-run',
        '--no-default-browser-check',
        '--mute-audio',
        `--remote-debugging-port=${debugPort}`,
        `--user-data-dir=${userDataDir}`,
        'about:blank',
    ];

    const chrome = spawn(CHROME_BIN, chromeArgs, { stdio: ['ignore', 'pipe', 'pipe'] });
    let chromeStderr = '';
    chrome.stderr.on('data', (d) => { chromeStderr += d.toString(); });

    let cdp = null;
    const consoleErrors = [];
    const consoleWarnings = [];
    const consoleLogs = [];
    const pageExceptions = [];

    try {
        const targets = await waitForJson(`http://127.0.0.1:${debugPort}/json/list`, 15000);
        const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
        if (!pageTarget?.webSocketDebuggerUrl) {
            throw new Error(`No inspectable Chrome page target found: ${JSON.stringify(targets)}`);
        }

        cdp = new CdpClient(pageTarget.webSocketDebuggerUrl);
        await cdp.connect();
        await cdp.send('Runtime.enable');
        await cdp.send('Log.enable');
        await cdp.send('Page.enable');
        await cdp.send('Emulation.setDeviceMetricsOverride', {
            width: 1280,
            height: 720,
            deviceScaleFactor: 1,
            mobile: false,
        });

        cdp.on('Runtime.consoleAPICalled', (ev) => {
            const text = (ev.args || []).map((a) => a.value ?? a.description ?? a.type).join(' ');
            if (ev.type === 'error') consoleErrors.push(text);
            else if (ev.type === 'warning') consoleWarnings.push(text);
            else consoleLogs.push(`[${ev.type}] ${text}`);
        });
        cdp.on('Runtime.exceptionThrown', (ev) => {
            const desc = ev.exceptionDetails?.exception?.description || ev.exceptionDetails?.text || 'Unknown exception';
            pageExceptions.push(desc);
        });
        cdp.on('Log.entryAdded', (ev) => {
            const entry = ev.entry || {};
            if (entry.level === 'error') consoleErrors.push(`[Log:${entry.source}] ${entry.text}`);
            else if (entry.level === 'warning') consoleWarnings.push(`[Log:${entry.source}] ${entry.text}`);
        });

        console.log(`Navigating Chrome to ${url} ...`);
        await cdp.send('Page.navigate', { url });

        // Wait for window.__fluidSim to initialize (or fail fast on fatal error banner)
        const initStart = Date.now();
        let ready = false;
        while (Date.now() - initStart < 30000) {
            const check = await cdp.eval(`(() => {
                const errBanner = document.querySelector('.error-overlay:not(.hidden), #error-banner:not(.hidden)');
                const errText = errBanner ? errBanner.textContent.trim() : '';
                return {
                    hasApi: Boolean(window.__fluidSim),
                    errText,
                    webgpuErrors: (window.__webgpuErrors || []).slice(0, 10),
                };
            })()`);
            if (check.errText) {
                throw new Error(`App rendered error overlay: ${check.errText}`);
            }
            if (check.hasApi) {
                ready = true;
                break;
            }
            if (pageExceptions.length > 0) {
                throw new Error(`Uncaught page exception during startup: ${pageExceptions.join(' | ')}`);
            }
            await new Promise((r) => setTimeout(r, 200));
        }
        if (!ready) {
            throw new Error(`Timed out waiting for window.__fluidSim. ConsoleErrors=${JSON.stringify(consoleErrors)}`);
        }

        const report = { benchmarks: {}, checks: {}, screenshots: {} };

        // 1. Dam Chamber @ 8,000,000 particles (viz 0) — warm up PSOs first
        await cdp.eval(`window.__fluidSim.waitFrames(45)`);
        const t0 = performance.now();
        await cdp.eval(`window.__fluidSim.waitFrames(60)`);
        const dtDam = (performance.now() - t0) / 60;
        const stDam = await cdp.eval(`window.__fluidSim.getState()`);
        report.adapterInfo = stDam.adapterInfo;
        report.benchmarks.dam_chamber_8m = {
            numParticles: stDam.numParticles,
            maxParticles: stDam.maxParticles,
            frameMs: Number(dtDam.toFixed(2)),
            fps: Number((1000 / dtDam).toFixed(2)),
            hudFps: stDam.fps,
            canvas: `${stDam.width}x${stDam.height}`,
        };
        report.screenshots.dam_viz0 = await capturePng(cdp, 'webgpu_dam_8m_viz0.png', true);
        console.log('Dam Chamber 8M (viz 0):', report.benchmarks.dam_chamber_8m);

        // 1b. Pure-Shader HUD Canvas Pointer Hit-Testing & Open 4-Row Dropdown Check
        async function clickCanvas(x, y) {
            await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 });
            await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
            await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
        }
        // Click dropdown header (140, 54) -> should open 4-row dropdown
        await clickCanvas(140, 54);
        await cdp.eval(`window.__fluidSim.waitFrames(3)`);
        const hudOpened = await cdp.eval(`window.__fluidSim.getHudState()`);
        // Click row 3 (HOSE) at (140, 175) -> selects uiTool=3 & closes dropdown
        await clickCanvas(140, 175);
        await cdp.eval(`window.__fluidSim.waitFrames(3)`);
        const hudHose = await cdp.eval(`window.__fluidSim.getHudState()`);
        // Click MEDIUM toggle (140, 219) -> toggles hoseAir=true
        await clickCanvas(140, 219);
        await cdp.eval(`window.__fluidSim.waitFrames(3)`);
        const hudMediumAir = await cdp.eval(`window.__fluidSim.getHudState()`);
        // Click dropdown again to capture open 4-row pure-shader dropdown screenshot
        await clickCanvas(140, 54);
        await cdp.eval(`window.__fluidSim.waitFrames(4)`);
        report.screenshots.hud_dropdown_4row = await capturePng(cdp, 'webgpu_hud_4row_dropdown.png', true);
        const pageTitle = await cdp.eval(`(() => {
            window.__fluidSim.setDropdownOpen(false);
            window.__fluidSim.setTool(0, { hoseAir: false, invert: false });
            return document.title;
        })()`);
        report.checks.documentTitle = pageTitle;
        report.checks.shaderHudClicks = {
            openedDropdown: hudOpened.dropdownOpen,
            selectedHoseUiTool: hudHose.uiTool,
            closedAfterSelect: !hudHose.dropdownOpen,
            toggledMediumAir: hudMediumAir.hoseAir,
            dpiScaleX100: hudOpened.dpiScaleX100,
        };
        console.log('Shader HUD clicks:', report.checks.shaderHudClicks, '; title:', pageTitle);

        // 1b2. Discrete Styled GitHub Repo Link Check (#repo-link, Desktop Bottom-Left)
        const repoLink = await cdp.eval(`(() => {
            const el = document.getElementById('repo-link');
            if (!el) return null;
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return {
                href: el.getAttribute('href'),
                target: el.getAttribute('target'),
                rel: el.getAttribute('rel'),
                display: cs.display,
                visibility: cs.visibility,
                rect: { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom), width: Math.round(r.width), height: Math.round(r.height) },
            };
        })()`);
        report.checks.repoLinkDesktop = repoLink;
        console.log('Desktop #repo-link:', repoLink);
        if (!repoLink || repoLink.href !== 'https://github.com/linusmixson/demos/tree/main/web-fluid-sim' ||
            repoLink.target !== '_blank' || !String(repoLink.rel || '').includes('noopener') ||
            repoLink.display === 'none' || repoLink.rect.width < 40 || repoLink.rect.height < 16 ||
            repoLink.rect.left > 40 || repoLink.rect.bottom < 670 || repoLink.rect.top < 320) {
            throw new Error(`Desktop #repo-link check failed: ${JSON.stringify(repoLink)}`);
        }

        // 1c. Swapped Mouse Triggers Check (Left-Drag = 3D Tool, Right-Drag & Shift+Left-Drag = Rotate/Orbit)
        await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 700, y: 380, button: 'none', buttons: 0 });
        await cdp.eval(`window.__fluidSim.waitFrames(2)`);
        const beforeDrag = await cdp.eval(`(() => ({ st: window.__fluidSim.getState(), cursor: document.getElementById('gpu-canvas').style.cursor }))()`);

        // Left-Drag on open canvas (no Shift) -> MUST engage toolDrag, NOT orbitDrag, camera yaw stays fixed
        await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 700, y: 380, button: 'left', buttons: 1, clickCount: 1 });
        await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 780, y: 360, button: 'left', buttons: 1 });
        await cdp.eval(`window.__fluidSim.waitFrames(3)`);
        const duringLeft = await cdp.eval(`(() => ({ st: window.__fluidSim.getState(), cursor: document.getElementById('gpu-canvas').style.cursor }))()`);
        await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 780, y: 360, button: 'left', buttons: 0, clickCount: 1 });

        // Right-Drag on open canvas -> MUST engage orbitDrag, NOT toolDrag, cursor=grabbing, camera yaw/pitch change
        await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 700, y: 380, button: 'right', buttons: 2, clickCount: 1 });
        await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 820, y: 340, button: 'right', buttons: 2 });
        await cdp.eval(`window.__fluidSim.waitFrames(3)`);
        const duringRight = await cdp.eval(`(() => ({ st: window.__fluidSim.getState(), cursor: document.getElementById('gpu-canvas').style.cursor }))()`);
        await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 820, y: 340, button: 'right', buttons: 0, clickCount: 1 });

        // Shift+Left-Drag on open canvas -> MUST also engage orbitDrag (modifiers: 8 = Shift)
        const yawBeforeShift = duringRight.st.camYaw;
        await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 700, y: 380, button: 'left', buttons: 1, modifiers: 8, clickCount: 1 });
        await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 610, y: 405, button: 'left', buttons: 1, modifiers: 8 });
        await cdp.eval(`window.__fluidSim.waitFrames(3)`);
        const duringShift = await cdp.eval(`(() => ({ st: window.__fluidSim.getState(), cursor: document.getElementById('gpu-canvas').style.cursor }))()`);
        await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 610, y: 405, button: 'left', buttons: 0, modifiers: 0, clickCount: 1 });

        // Reset camera/sim cleanly before Viz captures
        await cdp.eval(`(async () => { await window.__fluidSim.setScenario(0); await window.__fluidSim.waitFrames(10); })()`);

        const leftMovedYaw = Math.abs(duringLeft.st.camYaw - beforeDrag.st.camYaw);
        const rightMovedYaw = Math.abs(duringRight.st.camYaw - beforeDrag.st.camYaw);
        const shiftMovedYaw = Math.abs(duringShift.st.camYaw - yawBeforeShift);
        report.checks.mouseActionSwap = {
            idleCursor: beforeDrag.cursor,
            leftToolDrag: duringLeft.st.toolDrag,
            leftOrbitDrag: duringLeft.st.orbitDrag,
            leftYawDelta: Number(leftMovedYaw.toFixed(4)),
            rightOrbitDrag: duringRight.st.orbitDrag,
            rightToolDrag: duringRight.st.toolDrag,
            rightCursor: duringRight.cursor,
            rightYawDelta: Number(rightMovedYaw.toFixed(4)),
            shiftOrbitDrag: duringShift.st.orbitDrag,
            shiftToolDrag: duringShift.st.toolDrag,
            shiftYawDelta: Number(shiftMovedYaw.toFixed(4)),
        };
        console.log('Swapped mouse triggers:', report.checks.mouseActionSwap);
        if (!duringLeft.st.toolDrag || duringLeft.st.orbitDrag || leftMovedYaw > 1e-4) {
            throw new Error(`Left-Drag must trigger 3D tool (not orbit): ${JSON.stringify(report.checks.mouseActionSwap)}`);
        }
        if (!duringRight.st.orbitDrag || duringRight.st.toolDrag || rightMovedYaw < 0.05 || duringRight.cursor !== 'grabbing') {
            throw new Error(`Right-Drag must orbit camera: ${JSON.stringify(report.checks.mouseActionSwap)}`);
        }
        if (!duringShift.st.orbitDrag || duringShift.st.toolDrag || shiftMovedYaw < 0.05) {
            throw new Error(`Shift+Left-Drag must orbit camera: ${JSON.stringify(report.checks.mouseActionSwap)}`);
        }
        if (beforeDrag.cursor !== 'crosshair') {
            throw new Error(`Expected crosshair cursor on idle canvas, got "${beforeDrag.cursor}"`);
        }

        // 2. Viz 1, Viz 2, Viz 3
        for (const [viz, fname] of [
            [1, 'webgpu_dam_viz1.png'],
            [2, 'webgpu_dam_viz2.png'],
            [3, 'webgpu_dam_viz3.png'],
        ]) {
            await cdp.eval(`window.__fluidSim.setViz(${viz}); window.__fluidSim.waitFrames(15);`);
            report.screenshots[`dam_viz${viz}`] = await capturePng(cdp, fname, viz === 2);
            console.log(`Captured ${fname} (viz ${viz})`);
        }
        await cdp.eval(`window.__fluidSim.setViz(0);`);

        // 3. Air Cannon @ 8M
        await cdp.eval(`(async () => { await window.__fluidSim.setScenario(1); await window.__fluidSim.waitFrames(25); })()`);
        const t1 = performance.now();
        await cdp.eval(`window.__fluidSim.waitFrames(50)`);
        const dtAir = (performance.now() - t1) / 50;
        const stAir = await cdp.eval(`window.__fluidSim.getState()`);
        report.benchmarks.air_cannon_8m = {
            numParticles: stAir.numParticles,
            frameMs: Number(dtAir.toFixed(2)),
            fps: Number((1000 / dtAir).toFixed(2)),
            hudFps: stAir.fps,
        };
        report.screenshots.air_cannon = await capturePng(cdp, 'webgpu_air_cannon_8m.png', true);
        console.log('Air Cannon 8M:', report.benchmarks.air_cannon_8m);

        // 4. Pressure Drop @ 8M
        await cdp.eval(`(async () => { await window.__fluidSim.setScenario(2); await window.__fluidSim.waitFrames(25); })()`);
        const t2 = performance.now();
        await cdp.eval(`window.__fluidSim.waitFrames(50)`);
        const dtDrop = (performance.now() - t2) / 50;
        const stDrop = await cdp.eval(`window.__fluidSim.getState()`);
        report.benchmarks.pressure_drop_8m = {
            numParticles: stDrop.numParticles,
            frameMs: Number(dtDrop.toFixed(2)),
            fps: Number((1000 / dtDrop).toFixed(2)),
            hudFps: stDrop.fps,
        };
        report.screenshots.pressure_drop = await capturePng(cdp, 'webgpu_pressure_drop_8m.png', true);
        console.log('Pressure Drop 8M:', report.benchmarks.pressure_drop_8m);

        // 5. Aperture HOSE: WATER POUR -> WATER PUMP -> SUBMERGED AIR BLOW -> AIR SUCK
        const prePourN = await cdp.eval(`(async () => {
            window.__fluidSim.setParticles(8000000);
            await window.__fluidSim.setScenario(0);
            await window.__fluidSim.waitFrames(25);
            const n0 = window.__fluidSim.getState().numParticles;
            window.__fluidSim.setTool(3, { hoseAir: false, invert: false, strength: 1.0, radius: 0.48 });
            window.__fluidSim.setScriptedTool({ nx: 0.62, ny: 0.44, active: true, preview: true });
            await window.__fluidSim.waitFrames(40);
            return n0;
        })()`);
        report.screenshots.hose_water_pour = await capturePng(cdp, 'webgpu_hose_water_pour.png', true);
        const stPour = await cdp.eval(`(async () => {
            window.__fluidSim.setScriptedTool(null);
            await window.__fluidSim.waitFrames(2);
            return window.__fluidSim.getState();
        })()`);
        report.checks.hose_water_pour = {
            effTool: stPour.effTool,
            numParticlesAfterPour: stPour.numParticles,
            emittedDelta: stPour.numParticles - prePourN,
        };
        console.log('Hose WATER POUR:', report.checks.hose_water_pour);

        // Switch to WATER PUMP (invert=true) submerged deeply in left water column
        await cdp.eval(`(async () => {
            window.__fluidSim.setTool(3, { hoseAir: false, invert: true, strength: 1.0, radius: 0.58 });
            window.__fluidSim.setScriptedTool({ nx: 0.36, ny: 0.70, active: true, preview: true });
            await window.__fluidSim.waitFrames(40);
        })()`);
        report.screenshots.hose_water_pump = await capturePng(cdp, 'webgpu_hose_water_pump.png', false);
        const stPump = await cdp.eval(`(async () => {
            window.__fluidSim.setScriptedTool(null);
            await window.__fluidSim.waitFrames(2);
            return window.__fluidSim.getState();
        })()`);
        report.checks.hose_water_pump = {
            effTool: stPump.effTool,
            numParticlesAfterPump: stPump.numParticles,
            drainedDelta: stPour.numParticles - stPump.numParticles,
        };
        console.log('Hose WATER PUMP:', report.checks.hose_water_pump);

        // Submerged AIR BLOWER (bubbling cavity & plume inside water at exact 8M)
        await cdp.eval(`(async () => {
            window.__fluidSim.setParticles(8000000);
            await window.__fluidSim.setScenario(0);
            await window.__fluidSim.waitFrames(25);
            window.__fluidSim.setTool(3, { hoseAir: true, invert: false, strength: 1.0, radius: 0.46 });
            window.__fluidSim.setScriptedTool({ nx: 0.35, ny: 0.66, active: true, preview: true });
            await window.__fluidSim.waitFrames(45);
        })()`);
        const stAirBlow = await cdp.eval(`window.__fluidSim.getState()`);
        report.screenshots.hose_air_underwater = await capturePng(cdp, 'webgpu_hose_air_underwater.png', true);
        report.checks.hose_air_underwater = {
            effTool: stAirBlow.effTool,
            hoseAir: stAirBlow.hoseAir,
            numParticles: stAirBlow.numParticles,
        };
        console.log('Hose AIR BLOW underwater:', report.checks.hose_air_underwater);

        // AIR SUCK (invert=true)
        await cdp.eval(`(async () => {
            window.__fluidSim.setTool(3, { hoseAir: true, invert: true, strength: 1.0, radius: 0.46 });
            window.__fluidSim.setScriptedTool({ nx: 0.64, ny: 0.46, active: true, preview: true });
            await window.__fluidSim.waitFrames(30);
            window.__fluidSim.setScriptedTool(null);
        })()`);
        const stAirSuck = await cdp.eval(`window.__fluidSim.getState()`);
        report.checks.hose_air_suck = { effTool: stAirSuck.effTool, invert: stAirSuck.invert };

        // 6. Dynamic Particle Slider Resampling (8M -> 16M -> 2M -> 8M)
        await cdp.eval(`(async () => {
            window.__fluidSim.setTool(0, { hoseAir: false, invert: false });
            window.__fluidSim.setParticles(16000000);
            await window.__fluidSim.waitFrames(30);
        })()`);
        const t16 = performance.now();
        await cdp.eval(`window.__fluidSim.waitFrames(25)`);
        const dt16 = (performance.now() - t16) / 25;
        const st16 = await cdp.eval(`window.__fluidSim.getState()`);

        await cdp.eval(`(async () => {
            window.__fluidSim.setParticles(2000000);
            await window.__fluidSim.waitFrames(25);
        })()`);
        const t2m = performance.now();
        await cdp.eval(`window.__fluidSim.waitFrames(30)`);
        const dt2m = (performance.now() - t2m) / 30;
        const st2m = await cdp.eval(`window.__fluidSim.getState()`);

        await cdp.eval(`(async () => {
            window.__fluidSim.setParticles(8000000);
            await window.__fluidSim.waitFrames(20);
        })()`);
        const st8mBack = await cdp.eval(`window.__fluidSim.getState()`);

        report.checks.dynamic_resample = {
            at16M: { n: st16.numParticles, frameMs: Number(dt16.toFixed(2)), fps: Number((1000 / dt16).toFixed(2)) },
            at2M: { n: st2m.numParticles, frameMs: Number(dt2m.toFixed(2)), fps: Number((1000 / dt2m).toFixed(2)) },
            backTo8M: { n: st8mBack.numParticles },
        };
        console.log('Dynamic Resample:', report.checks.dynamic_resample);

        const finalState = await cdp.eval(`window.__fluidSim.getState()`);
        report.webgpuErrors = finalState.webgpuErrors || [];
        report.consoleErrors = consoleErrors;
        report.consoleWarnings = consoleWarnings;
        report.pageExceptions = pageExceptions;

        const failures = [];
        if (report.webgpuErrors.length > 0) failures.push(`WebGPU errors: ${JSON.stringify(report.webgpuErrors)}`);
        if (consoleErrors.length > 0) failures.push(`Console errors: ${JSON.stringify(consoleErrors)}`);
        if (pageExceptions.length > 0) failures.push(`Page exceptions: ${JSON.stringify(pageExceptions)}`);
        if (stDam.numParticles < 8000000 || stDam.numParticles > 24000000) failures.push(`Expected 8M..24M calibrated desktop particles, got ${stDam.numParticles}`);
        if (stDam.width !== 1280 || stDam.height !== 720) failures.push(`Expected 1280x720 canvas, got ${stDam.width}x${stDam.height}`);
        if (report.checks.hose_water_pour.emittedDelta <= 0) failures.push(`HOSE WATER POUR did not emit particles (delta=${report.checks.hose_water_pour.emittedDelta})`);
        if (report.checks.hose_water_pump.drainedDelta <= 0) failures.push(`HOSE WATER PUMP did not drain particles (delta=${report.checks.hose_water_pump.drainedDelta})`);
        if (st16.numParticles !== 16000000) failures.push(`Expected 16M after resample, got ${st16.numParticles}`);
        if (st2m.numParticles !== 2000000) failures.push(`Expected 2M after resample, got ${st2m.numParticles}`);
        if (st8mBack.numParticles !== 8000000) failures.push(`Expected 8M after resample back, got ${st8mBack.numParticles}`);
        if (!report.checks.shaderHudClicks.openedDropdown) failures.push('Pure-shader HUD dropdown click did not open menu');
        if (report.checks.shaderHudClicks.selectedHoseUiTool !== 3 || !report.checks.shaderHudClicks.closedAfterSelect) {
            failures.push(`Pure-shader HUD row-3 HOSE click failed: ${JSON.stringify(report.checks.shaderHudClicks)}`);
        }
        if (!report.checks.shaderHudClicks.toggledMediumAir) failures.push('Pure-shader HUD MEDIUM toggle click did not enable hoseAir');

        const reportPath = path.join(OUT_DIR, 'verify_report.json');
        fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
        console.log(`\nSaved verification report to ${reportPath}`);

        if (failures.length > 0) {
            console.error('\nWEBGPU VERIFICATION FAILED:');
            for (const f of failures) console.error('  -', f);
            process.exitCode = 1;
        } else {
            console.log('\nWEBGPU VERIFICATION PASSED (0 console/JS/WebGPU errors, all scenarios/viz/tools/resampling OK).');
        }
    } catch (err) {
        console.error('HARNESS ERROR:', err);
        if (consoleErrors.length) console.error('Console errors:', consoleErrors);
        if (consoleWarnings.length) console.error('Console warnings:', consoleWarnings);
        if (pageExceptions.length) console.error('Page exceptions:', pageExceptions);
        if (chromeStderr.trim()) console.error('Chrome stderr tail:', chromeStderr.slice(-1500));
        process.exitCode = 1;
    } finally {
        cdp?.close();
        try { chrome.kill('SIGKILL'); } catch {}
        server?.close();
        try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    }
    process.exit(process.exitCode || 0);
}

main();
