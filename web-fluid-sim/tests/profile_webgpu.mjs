#!/usr/bin/env node
/**
 * WebGPU 8M-Particle GPU Pass Profiler & OG-Card Hero Capture Harness
 * Zero external dependencies — Node 24 stdlib + real Chrome CDP.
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
const HAS_OG = args.includes('--capture-og');
const OG_DIR = path.resolve(getArg('--og-dir', '/tmp/og_candidates'));
const OUT_JSON = getArg('--out-json', '');
const CHROME_BIN = getArg('--chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.wgsl': 'text/plain; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
};

function startStaticServer(rootDir) {
    return new Promise((resolve, reject) => {
        const server = http.createServer((req, res) => {
            const urlPath = (req.url || '/').split('?')[0];
            const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
            const full = path.resolve(rootDir, rel);
            if (!full.startsWith(rootDir)) { res.writeHead(403); res.end('Forbidden'); return; }
            fs.readFile(full, (err, data) => {
                if (err) { res.writeHead(404); res.end(`Not found: ${rel}`); return; }
                const ext = path.extname(full).toLowerCase();
                res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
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
        } catch {}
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
        const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        if (res.exceptionDetails) {
            throw new Error(`Eval error: ${res.exceptionDetails.exception?.description || res.exceptionDetails.text}`);
        }
        return res.result?.value;
    }
    close() { try { this.ws?.close(); } catch {} }
}

async function runSession({ url, width, height, dpr, query = '?profile=1', scenarios = [0, 1, 2], captureOg = false }) {
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'webgpu-prof-'));
    const debugPort = 9300 + Math.floor(Math.random() * 400);
    const chromeArgs = [
        '--headless=new',
        `--window-size=${width},${height}`,
        `--force-device-scale-factor=${dpr}`,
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
    const errors = [];
    let cdp = null;
    try {
        const targets = await waitForJson(`http://127.0.0.1:${debugPort}/json/list`, 15000);
        const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
        cdp = new CdpClient(pageTarget.webSocketDebuggerUrl);
        await cdp.connect();
        await cdp.send('Runtime.enable');
        await cdp.send('Log.enable');
        await cdp.send('Page.enable');
        await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile: false });

        cdp.on('Runtime.consoleAPICalled', (ev) => {
            if (ev.type === 'error') errors.push((ev.args || []).map((a) => a.value ?? a.description).join(' '));
        });
        cdp.on('Runtime.exceptionThrown', (ev) => {
            errors.push(ev.exceptionDetails?.exception?.description || ev.exceptionDetails?.text);
        });

        await cdp.send('Page.navigate', { url: url + query });
        const tStart = Date.now();
        while (Date.now() - tStart < 30000) {
            const has = await cdp.eval(`Boolean(window.__fluidSim)`);
            if (has) break;
            await new Promise((r) => setTimeout(r, 150));
        }
        const stInit = await cdp.eval(`window.__fluidSim.getState()`);

        const result = {
            viewport: `${width}x${height}@${dpr}x`,
            canvas: `${stInit.width}x${stInit.height}`,
            dpr: stInit.dpr,
            adapterInfo: stInit.adapterInfo,
            gpuFeatures: stInit.gpuFeatures,
            startupTimings: stInit.startupTimings,
            scenarios: {},
            errors,
        };

        if (captureOg) {
            fs.mkdirSync(OG_DIR, { recursive: true });
            await cdp.eval(`(async () => {
                window.__fluidSim.setProfiling(false);
                await window.__fluidSim.setScenario(0);
                window.__fluidSim.setViz(0);
                await window.__fluidSim.waitFrames(65);
            })()`);
            for (const step of [65, 85, 105]) {
                if (step > 65) await cdp.eval(`window.__fluidSim.waitFrames(20)`);
                const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
                const outPath = path.join(OG_DIR, `og_dam_f${step}.png`);
                fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
                console.log(`Captured OG candidate: ${outPath}`);
            }
            // Also capture air_cannon OG candidate
            await cdp.eval(`(async () => {
                await window.__fluidSim.setScenario(1);
                await window.__fluidSim.waitFrames(85);
            })()`);
            const { data: airData } = await cdp.send('Page.captureScreenshot', { format: 'png' });
            const airPath = path.join(OG_DIR, 'og_cannon_f85.png');
            fs.writeFileSync(airPath, Buffer.from(airData, 'base64'));
            console.log(`Captured OG candidate: ${airPath}`);
            return result;
        }

        const names = ['dam_chamber', 'air_cannon', 'pressure_drop'];
        for (const sc of scenarios) {
            await cdp.eval(`(async () => {
                window.__fluidSim.setProfiling(true);
                await window.__fluidSim.setScenario(${sc});
                window.__fluidSim.setViz(0);
                await window.__fluidSim.waitFrames(40);
            })()`);
            const t0 = performance.now();
            await cdp.eval(`window.__fluidSim.waitFrames(80)`);
            const wallMsProf = (performance.now() - t0) / 80;
            const passTimings = await cdp.eval(`window.__fluidSim.getPassTimings()`);

            // Measure steady-state wall FPS with profiling OFF
            await cdp.eval(`(async () => {
                window.__fluidSim.setProfiling(false);
                await window.__fluidSim.waitFrames(15);
            })()`);
            const t1 = performance.now();
            await cdp.eval(`window.__fluidSim.waitFrames(60)`);
            const wallMsNoProf = (performance.now() - t1) / 60;
            const st = await cdp.eval(`window.__fluidSim.getState()`);

            result.scenarios[names[sc]] = {
                numParticles: st.numParticles,
                wallMsProfOn: Number(wallMsProf.toFixed(2)),
                wallMsProfOff: Number(wallMsNoProf.toFixed(2)),
                fpsProfOff: Number((1000 / wallMsNoProf).toFixed(2)),
                passTimings,
            };
        }

        const finalSt = await cdp.eval(`window.__fluidSim.getState()`);
        result.webgpuErrors = finalSt.webgpuErrors || [];
        return result;
    } finally {
        cdp?.close();
        try { chrome.kill('SIGTERM'); } catch {}
        try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    }
}

async function main() {
    const { server, url } = await startStaticServer(WEB_ROOT);
    try {
        console.log('=== [1] Profiling 1280x720 @ 1x DPR (8,000,000 particles) ===');
        const prof1x = await runSession({ url, width: 1280, height: 720, dpr: 1, query: '?profile=1&particles=8000000', scenarios: [0, 1, 2] });
        console.log('GPU Features:', JSON.stringify(prof1x.gpuFeatures));
        console.log('Startup Timings:', JSON.stringify(prof1x.startupTimings));
        for (const [sc, d] of Object.entries(prof1x.scenarios)) {
            console.log(`\n[1x ${sc}] canvas=${prof1x.canvas} wallOff=${d.wallMsProfOff}ms (${d.fpsProfOff} FPS) | GPU total=${d.passTimings?.totalAvgMs}ms (sim=${d.passTimings?.simAvgMs}ms ren=${d.passTimings?.renderAvgMs}ms)`);
            console.log('  Passes (avg ms):', JSON.stringify(d.passTimings?.passesAvgMs || d.passTimings));
        }

        console.log('\n=== [2] Profiling 1280x720 @ 2x Retina DPR (8,000,000 particles) ===');
        const prof2x = await runSession({ url, width: 1280, height: 720, dpr: 2, query: '?profile=1&particles=8000000', scenarios: [0, 1] });
        for (const [sc, d] of Object.entries(prof2x.scenarios)) {
            console.log(`\n[2x ${sc}] canvas=${prof2x.canvas} wallOff=${d.wallMsProfOff}ms (${d.fpsProfOff} FPS) | GPU total=${d.passTimings?.totalAvgMs}ms (sim=${d.passTimings?.simAvgMs}ms ren=${d.passTimings?.renderAvgMs}ms)`);
            console.log('  Passes (avg ms):', JSON.stringify(d.passTimings?.passesAvgMs || d.passTimings));
        }

        if (HAS_OG) {
            console.log('\n=== [3] Capturing 1200x630 OG-Card Hero Candidates ===');
            await runSession({ url, width: 1200, height: 630, dpr: 1, query: '', captureOg: true });
        }

        const out = { prof1x, prof2x };
        if (OUT_JSON) {
            fs.mkdirSync(path.dirname(path.resolve(OUT_JSON)), { recursive: true });
            fs.writeFileSync(OUT_JSON, JSON.stringify(out, null, 2));
            console.log(`\nSaved profile JSON -> ${OUT_JSON}`);
        }
    } finally {
        server.close();
    }
}

main().catch((e) => { console.error(e); process.exit(1); });
