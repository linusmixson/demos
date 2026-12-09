#!/usr/bin/env node
/**
 * Live Mobile WebGPU, Portrait/Landscape Framing, & Closed-Loop Hardware Auto-Grader Suite
 * Zero external dependencies — Node 24 stdlib + real Chrome CDP.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
function getArg(flag, fallback) {
    const i = args.indexOf(flag);
    return (i >= 0 && i + 1 < args.length) ? args[i + 1] : fallback;
}
const BASE_URL = getArg('--url', 'https://fluid-sim.demos.linusmixson.net').replace(/\/+$/, '');
const OUT_DIR = path.resolve(getArg('--out-dir', '/tmp/webgpu_mobile_verify'));
const ARTIFACT_DIR = getArg('--artifact-dir', '');
const CHROME_BIN = getArg('--chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');

fs.mkdirSync(OUT_DIR, { recursive: true });
if (ARTIFACT_DIR) fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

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

async function withChromePage({ width, height, dpr, mobile, url }, fn) {
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'webgpu-mob-'));
    const debugPort = 9500 + Math.floor(Math.random() * 350);
    const chrome = spawn(CHROME_BIN, [
        '--headless=new',
        `--window-size=${width},${height}`,
        `--force-device-scale-factor=${dpr}`,
        '--enable-unsafe-webgpu',
        '--use-angle=metal',
        '--disable-gpu-sandbox',
        '--no-first-run',
        '--no-default-browser-check',
        '--mute-audio',
        `--remote-debugging-port=${debugPort}`,
        `--user-data-dir=${userDataDir}`,
        'about:blank',
    ], { stdio: 'ignore' });

    const consoleErrors = [];
    const pageExceptions = [];
    let cdp = null;
    try {
        const targets = await waitForJson(`http://127.0.0.1:${debugPort}/json/list`, 15000);
        const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
        cdp = new CdpClient(pageTarget.webSocketDebuggerUrl);
        await cdp.connect();
        await cdp.send('Runtime.enable');
        await cdp.send('Log.enable');
        await cdp.send('Page.enable');
        await cdp.send('Emulation.setDeviceMetricsOverride', {
            width,
            height,
            deviceScaleFactor: dpr,
            mobile,
        });
        if (mobile) {
            await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
        }
        cdp.on('Runtime.consoleAPICalled', (ev) => {
            if (ev.type === 'error') consoleErrors.push((ev.args || []).map((a) => a.value ?? a.description).join(' '));
        });
        cdp.on('Runtime.exceptionThrown', (ev) => {
            pageExceptions.push(ev.exceptionDetails?.exception?.description || ev.exceptionDetails?.text);
        });
        cdp.on('Log.entryAdded', (ev) => {
            if (ev.entry?.level === 'error') consoleErrors.push(`[Log:${ev.entry.source}] ${ev.entry.text}`);
        });

        await cdp.send('Page.navigate', { url });
        const t0 = Date.now();
        while (Date.now() - t0 < 30000) {
            const ok = await cdp.eval(`Boolean(window.__fluidSim)`);
            if (ok) break;
            if (pageExceptions.length) throw new Error(`Startup exception: ${pageExceptions.join(' | ')}`);
            await new Promise((r) => setTimeout(r, 150));
        }
        const ok = await cdp.eval(`Boolean(window.__fluidSim)`);
        if (!ok) throw new Error(`Timed out waiting for __fluidSim on ${url}`);

        const res = await fn(cdp);
        const st = await cdp.eval(`window.__fluidSim.getState()`);
        const webgpuErrors = st.webgpuErrors || [];
        if (consoleErrors.length || pageExceptions.length || webgpuErrors.length) {
            throw new Error(`Runtime errors on ${url}: console=${JSON.stringify(consoleErrors)} exc=${JSON.stringify(pageExceptions)} gpu=${JSON.stringify(webgpuErrors)}`);
        }
        return res;
    } finally {
        cdp?.close();
        try { chrome.kill('SIGTERM'); } catch {}
        try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    }
}

async function saveShot(cdp, name, copyArtifact = false) {
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(data, 'base64');
    const outPath = path.join(OUT_DIR, name);
    fs.writeFileSync(outPath, buf);
    if (copyArtifact && ARTIFACT_DIR) {
        fs.writeFileSync(path.join(ARTIFACT_DIR, name), buf);
    }
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    return { outPath, width: w, height: h, bytes: buf.length };
}

async function main() {
    const summary = {};

    // 1. Desktop Unchanged Check (1280x720@1x)
    console.log('=== [1] Desktop Unchanged Verification (1280x720@1x) ===');
    summary.desktop = await withChromePage({ width: 1280, height: 720, dpr: 1, mobile: false, url: `${BASE_URL}/` }, async (cdp) => {
        await cdp.eval(`window.__fluidSim.waitFrames(45)`);
        const info = await cdp.eval(`(() => {
            const st = window.__fluidSim.getState();
            const hud = window.__fluidSim.getHudState();
            const grade = window.__fluidSim.getHardwareGrade();
            const dock = document.getElementById('mobile-dock');
            const dockDisplay = dock ? getComputedStyle(dock).display : 'missing';
            return { st, hud, grade, dockDisplay };
        })()`);
        if (info.grade.deviceClass !== 'desktop') throw new Error(`Expected desktop class, got ${info.grade.deviceClass}`);
        if (info.st.numParticles !== 8000000) throw new Error(`Expected 8M desktop default, got ${info.st.numParticles}`);
        if (info.dockDisplay !== 'none') throw new Error(`Desktop #mobile-dock must be display:none, got ${info.dockDisplay}`);
        if (!info.hud.showHud) throw new Error('Desktop shader HUD should be visible by default');
        console.log('Desktop OK:', { deviceClass: info.grade.deviceClass, N: info.st.numParticles, dockDisplay: info.dockDisplay, showHud: info.hud.showHud });
        return info;
    });

    // 2. Mobile Portrait iPhone 15 Pro Max (430x932@3x, ?mobile=1&profile=1) + 96x64x64 GPU Profile + 2-Row Dock + Closed-Loop Grader
    console.log('\n=== [2] Mobile Portrait iPhone 15 Pro Max (430x932@3x, 96x64x64) & Auto-Grader ===');
    summary.mobilePortrait = await withChromePage({ width: 430, height: 932, dpr: 3, mobile: true, url: `${BASE_URL}/?mobile=1&profile=1` }, async (cdp) => {
        await cdp.eval(`window.__fluidSim.setAutoGrade(false); window.__fluidSim.waitFrames(65);`);
        const initInfo = await cdp.eval(`(() => {
            const st = window.__fluidSim.getState();
            const hud = window.__fluidSim.getHudState();
            const grade = window.__fluidSim.getHardwareGrade();
            const passTimings = window.__fluidSim.getPassTimings();
            const dock = document.getElementById('mobile-dock');
            const dockRect = dock ? dock.getBoundingClientRect() : null;
            const dockDisplay = dock ? getComputedStyle(dock).display : 'missing';
            return { st, hud, grade, passTimings, dockDisplay, dockRect, scrollW: document.documentElement.scrollWidth };
        })()`);
        console.log('Mobile 15 Pro Max init:', {
            deviceClass: initInfo.grade.deviceClass,
            grid: initInfo.st.grid || `${initInfo.grade.gridX}x${initInfo.grade.gridY}x${initInfo.grade.gridZ}`,
            N: initInfo.st.numParticles,
            maxN: initInfo.st.maxParticles,
            canvas: `${initInfo.st.width}x${initInfo.st.height}`,
            dprCap: initInfo.grade.dprCap,
            mobileFast: initInfo.grade.mobileFast,
            mgMode: initInfo.grade.mgMode,
            showHud: initInfo.hud.showHud,
            dockDisplay: initInfo.dockDisplay,
            scrollW: initInfo.scrollW,
            gpu350k: initInfo.passTimings ? {
                simAvgMs: initInfo.passTimings.simAvgMs,
                renderAvgMs: initInfo.passTimings.renderAvgMs,
                totalAvgMs: initInfo.passTimings.totalAvgMs,
                compositeMs: initInfo.passTimings.passes?.fluid_composite?.avgMs,
                g2pMs: initInfo.passTimings.passes?.g2p_raster?.avgMs,
                mgMs: initInfo.passTimings.passes?.mg_wcycle?.avgMs,
            } : null,
        });
        if (initInfo.grade.deviceClass !== 'phone') throw new Error(`Expected phone class, got ${initInfo.grade.deviceClass}`);
        if (initInfo.st.numParticles !== 350000) throw new Error(`Expected 350K phone start on 96x64x64, got ${initInfo.st.numParticles}`);
        if (initInfo.st.maxParticles > 2000000) throw new Error(`Expected phone cap <= 2M, got ${initInfo.st.maxParticles}`);
        if (initInfo.grade.dprCap < 1.25) throw new Error(`Expected crisp phone dprCap >= 1.25, got ${initInfo.grade.dprCap}`);
        if (initInfo.hud.showHud !== false) throw new Error('Mobile shader HUD should start collapsed');
        if (initInfo.dockDisplay === 'none') throw new Error('Mobile #mobile-dock should be visible');
        if (initInfo.scrollW > 432) throw new Error(`Horizontal overflow on 430px viewport: scrollW=${initInfo.scrollW}`);

        const shotClean = await saveShot(cdp, 'webgpu_mobile_15pm_350k_aa.png', true);

        // Verify 2-row mobile tool dock: STIR -> VORTEX -> BLAST -> HOSE disabled/enabled & context labels
        const toolDockTrace = await cdp.eval(`(async () => {
            const readDock = () => ({
                tool: document.getElementById('mb-tool')?.textContent?.trim(),
                invText: document.getElementById('mb-invert')?.textContent?.trim(),
                invDisabled: Boolean(document.getElementById('mb-invert')?.disabled),
                medText: document.getElementById('mb-medium')?.textContent?.trim(),
                medDisabled: Boolean(document.getElementById('mb-medium')?.disabled),
                hud: window.__fluidSim.getHudState(),
            });
            const stir = readDock();
            document.getElementById('mb-tool')?.click(); // -> VORTEX
            await window.__fluidSim.waitFrames(2);
            const vortex0 = readDock();
            document.getElementById('mb-invert')?.click(); // CW -> CCW
            await window.__fluidSim.waitFrames(2);
            const vortexInv = readDock();

            document.getElementById('mb-tool')?.click(); // -> BLAST (still inverted: SUCTION)
            await window.__fluidSim.waitFrames(2);
            const blastInv = readDock();
            document.getElementById('mb-invert')?.click(); // SUCTION -> BLAST
            await window.__fluidSim.waitFrames(2);
            const blast0 = readDock();

            document.getElementById('mb-tool')?.click(); // -> HOSE (WATER / POUR)
            await window.__fluidSim.waitFrames(2);
            const hoseWater = readDock();
            document.getElementById('mb-medium')?.click(); // WATER -> AIR (BLOW)
            await window.__fluidSim.waitFrames(2);
            const hoseAirBlow = readDock();
            document.getElementById('mb-invert')?.click(); // BLOW -> SUCK
            await window.__fluidSim.waitFrames(3);
            const hoseAirSuck = readDock();
            return { stir, vortex0, vortexInv, blastInv, blast0, hoseWater, hoseAirBlow, hoseAirSuck };
        })()`);
        console.log('2-Row Mobile Dock Tool Trace:', {
            stir: `${toolDockTrace.stir.tool} | inv=${toolDockTrace.stir.invText}(dis=${toolDockTrace.stir.invDisabled}) | med=${toolDockTrace.stir.medText}(dis=${toolDockTrace.stir.medDisabled})`,
            vortex: `${toolDockTrace.vortex0.tool} | inv=${toolDockTrace.vortex0.invText}->${toolDockTrace.vortexInv.invText} | medDis=${toolDockTrace.vortex0.medDisabled}`,
            blast: `${toolDockTrace.blast0.tool} | inv=${toolDockTrace.blastInv.invText}->${toolDockTrace.blast0.invText} | medDis=${toolDockTrace.blast0.medDisabled}`,
            hose: `${toolDockTrace.hoseWater.tool} | ${toolDockTrace.hoseWater.medText}/${toolDockTrace.hoseWater.invText} -> ${toolDockTrace.hoseAirBlow.medText}/${toolDockTrace.hoseAirBlow.invText} -> ${toolDockTrace.hoseAirSuck.medText}/${toolDockTrace.hoseAirSuck.invText}`,
        });
        if (!toolDockTrace.stir.invDisabled || !toolDockTrace.stir.medDisabled) {
            throw new Error(`Expected STIR inv & med disabled, got ${JSON.stringify(toolDockTrace.stir)}`);
        }
        if (toolDockTrace.vortex0.invDisabled || !toolDockTrace.vortex0.medDisabled || !toolDockTrace.vortexInv.hud.invertLatched) {
            throw new Error(`VORTEX dock check failed: ${JSON.stringify(toolDockTrace.vortexInv)}`);
        }
        if (toolDockTrace.blast0.invDisabled || !toolDockTrace.blast0.medDisabled || toolDockTrace.blast0.hud.invertLatched) {
            throw new Error(`BLAST dock check failed: ${JSON.stringify(toolDockTrace.blast0)}`);
        }
        if (toolDockTrace.hoseWater.invDisabled || toolDockTrace.hoseWater.medDisabled ||
            !toolDockTrace.hoseAirSuck.hud.hoseAir || !toolDockTrace.hoseAirSuck.hud.invertLatched) {
            throw new Error(`HOSE dock check failed: ${JSON.stringify(toolDockTrace.hoseAirSuck)}`);
        }
        const shotHoseDock = await saveShot(cdp, 'webgpu_mobile_2row_dock_hose.png', true);
        // Reset tool back to STIR before HUD open check
        await cdp.eval(`window.__fluidSim.setTool(0, { invert: false, hoseAir: false }); window.__fluidSim.waitFrames(3);`);

        // Tap HUD button on mobile dock -> opens scaled pure-shader HUD
        await cdp.eval(`(async () => {
            document.getElementById('mb-hud')?.click();
            await window.__fluidSim.waitFrames(8);
        })()`);
        const hudOpened = await cdp.eval(`window.__fluidSim.getHudState()`);
        if (!hudOpened.showHud) throw new Error('Tapping #mb-hud did not open pure-shader HUD');
        const shotHud = await saveShot(cdp, 'webgpu_mobile_portrait_hud.png', true);

        // Toggle 1-finger touch mode (TOOL <-> ORBIT) and scenario via mobile dock
        const dockActions = await cdp.eval(`(async () => {
            document.getElementById('mb-hud')?.click(); // close HUD
            const beforeMode = document.getElementById('mb-touch')?.textContent?.trim();
            document.getElementById('mb-touch')?.click();
            const afterMode = document.getElementById('mb-touch')?.textContent?.trim();
            document.getElementById('mb-scene')?.click();
            await window.__fluidSim.waitFrames(15);
            const scAfter = window.__fluidSim.getState().scenarioId;
            await window.__fluidSim.setScenario(0);
            await window.__fluidSim.waitFrames(15);
            return { beforeMode, afterMode, scAfter };
        })()`);
        console.log('Mobile dock actions:', dockActions);
        if (dockActions.beforeMode === dockActions.afterMode) throw new Error('Touch mode toggle did not change');
        if (dockActions.scAfter !== 1) throw new Error(`Expected scenario 1 after #mb-scene tap, got ${dockActions.scAfter}`);

        // Closed-loop active hardware grader test: Downgrade -> 150K (keeping DPR >= 1.25!) -> Upgrade -> Oscillation Lock -> Manual Lock
        const graderChecks = await cdp.eval(`(async () => {
            window.__fluidSim.setAutoGrade(true);
            const startGrade = window.__fluidSim.getHardwareGrade();
            // 1. Force slow frames (40 ms -> 25 FPS) to drive downgrade down to floor (150K)
            const downTrace = [];
            for (let step = 0; step < 10; step++) {
                window.__fluidSim.simulateFrameTime(40.0);
                await window.__fluidSim.waitFrames(6);
                const g = window.__fluidSim.getHardwareGrade();
                const n = window.__fluidSim.getState().numParticles;
                downTrace.push({ tier: g.tierIdx, n, dprCap: g.dprCap, mgMode: g.mgMode, locked: g.oscillationLocked });
            }
            const atBottom = { grade: window.__fluidSim.getHardwareGrade(), n: window.__fluidSim.getState().numParticles };
            return { startGrade, downTrace, atBottom };
        })()`);
        console.log('Grader downgrade trace:', JSON.stringify(graderChecks.atBottom));
        if (graderChecks.atBottom.n !== 150000) {
            throw new Error(`Expected downgrade to 150,000 floor, got ${graderChecks.atBottom.n} (trace=${JSON.stringify(graderChecks.downTrace)})`);
        }
        if (graderChecks.atBottom.grade.dprCap < 1.25) {
            throw new Error(`Phone floor must keep crisp dprCap >= 1.25 on 3x OLED, got ${graderChecks.atBottom.grade.dprCap}`);
        }

        // Open HUD at 150K and screenshot to confirm smooth 150K water on 96x64x64 + crisp "150K" shader readout!
        await cdp.eval(`(async () => {
            window.__fluidSim.setHudVisible(true);
            await window.__fluidSim.waitFrames(10);
        })()`);
        const shot150k = await saveShot(cdp, 'webgpu_mobile_150k_downgraded.png', true);

        const upAndLock = await cdp.eval(`(async () => {
            window.__fluidSim.setHudVisible(false);
            // 2. Simulate fast frames (12 ms -> 83 FPS) to trigger upgrade
            for (let step = 0; step < 6; step++) {
                window.__fluidSim.simulateFrameTime(12.0);
                await window.__fluidSim.waitFrames(6);
            }
            const afterUp = { grade: window.__fluidSim.getHardwareGrade(), n: window.__fluidSim.getState().numParticles };

            // 3. Reverse again with slow frames (40 ms) to trigger oscillation lock
            for (let step = 0; step < 6; step++) {
                window.__fluidSim.simulateFrameTime(40.0);
                await window.__fluidSim.waitFrames(6);
            }
            const afterOsc = { grade: window.__fluidSim.getHardwareGrade(), n: window.__fluidSim.getState().numParticles };

            // 4. Manual override lock: user sets particles to 1.0M -> grader must lock userLocked=true and never override
            window.__fluidSim.setParticles(1000000);
            await window.__fluidSim.waitFrames(45);
            const gpu1M = window.__fluidSim.getPassTimings();
            for (let step = 0; step < 4; step++) {
                window.__fluidSim.simulateFrameTime(45.0);
                await window.__fluidSim.waitFrames(6);
            }
            const afterManual = { grade: window.__fluidSim.getHardwareGrade(), n: window.__fluidSim.getState().numParticles, gpu1M };
            return { afterUp, afterOsc, afterManual };
        })()`);
        console.log('Grader upgrade/osc/manual:', {
            upN: upAndLock.afterUp.n,
            upTier: upAndLock.afterUp.grade.tierIdx,
            oscLocked: upAndLock.afterOsc.grade.oscillationLocked,
            oscReversals: upAndLock.afterOsc.grade.reversals,
            manualUserLocked: upAndLock.afterManual.grade.userLocked,
            manualN: upAndLock.afterManual.n,
        });
        if (upAndLock.afterUp.n <= 150000) throw new Error(`Expected upgrade above 150K, got ${upAndLock.afterUp.n}`);
        if (!upAndLock.afterOsc.grade.oscillationLocked) throw new Error(`Expected oscillationLocked=true after reversals, got ${JSON.stringify(upAndLock.afterOsc.grade)}`);
        if (!upAndLock.afterManual.grade.userLocked || upAndLock.afterManual.n !== 1000000) {
            throw new Error(`Expected userLocked=true and N=1000000, got ${JSON.stringify(upAndLock.afterManual)}`);
        }

        return { shotClean, shotHud, shot150k, dockActions, graderChecks: graderChecks.atBottom, upAndLock };
    });

    // 3. Mobile Landscape (932x430@3x, ?mobile=1)
    console.log('\n=== [3] Mobile Landscape iPhone 15 Pro Max (932x430@3x) ===');
    summary.mobileLandscape = await withChromePage({ width: 932, height: 430, dpr: 3, mobile: true, url: `${BASE_URL}/?mobile=1` }, async (cdp) => {
        await cdp.eval(`window.__fluidSim.waitFrames(65)`);
        const shotLand = await saveShot(cdp, 'webgpu_mobile_landscape.png', true);
        const st = await cdp.eval(`window.__fluidSim.getState()`);
        const grade = await cdp.eval(`window.__fluidSim.getHardwareGrade()`);
        console.log('Mobile Landscape OK:', { deviceClass: grade.deviceClass, N: st.numParticles, canvas: `${st.width}x${st.height}` });
        return { shotLand, N: st.numParticles, grade };
    });

    fs.writeFileSync(path.join(OUT_DIR, 'mobile_verify_report.json'), JSON.stringify(summary, null, 2));
    console.log('\n=== ALL MOBILE & CLOSED-LOOP HARDWARE GRADER CHECKS PASSED ===');
}

main().catch((e) => { console.error('MOBILE VERIFY FAILED:', e); process.exit(1); });
