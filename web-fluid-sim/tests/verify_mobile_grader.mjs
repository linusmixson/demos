#!/usr/bin/env node
/**
 * Live Mobile WebGPU, Pre-Activation 2-Point Affine GPU Calibration,
 * Zero-Upward-Overshoot Thermal Safety Valve, & Portrait/Landscape Verification Suite.
 * Zero external dependencies — Node 24 stdlib + real Chrome CDP.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { detectHardwareProfile, HardwareGrader, snapCalibratedParticles } = await import(
    path.resolve(__dirname, '../js/hardware_grader.js')
);

const args = process.argv.slice(2);
function getArg(flag, fallback) {
    const i = args.indexOf(flag);
    return (i >= 0 && i + 1 < args.length) ? args[i + 1] : fallback;
}
const BASE_URL = getArg('--url', 'https://fluid-sim.linusmixson.net').replace(/\/+$/, '');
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

function runAffineCalibrationMathUnitTests() {
    console.log('=== [0] Affine + Adaptive Probe C Calibration Math Unit Tests ===');
    const phoneLimits = { maxStorageBufferBindingSize: 128 << 20, maxBufferSize: 256 << 20 };
    const desktopLimits = { maxStorageBufferBindingSize: 512 << 20, maxBufferSize: 1024 << 20 };

    // A. Realistic iPhone 15 Pro Max (A17 Pro, budget 12.6ms): msLo(150K)=5.2ms, msHi(750K)=13.6ms -> k=14ms/M, T_fixed=3.1ms
    //    rawN = (12.6 - 3.1)/14 * 1M = 678.6K -> floor-snapped to 650K, projectedMs=12.20ms <= 12.6ms, v1 MG
    const pPhone = detectHardwareProfile({ limits: phoneLimits, searchParams: new URLSearchParams('?mobile=1') });
    const gPhone = new HardwareGrader(pPhone);
    const calA17 = gPhone.solveAndApplyCalibration({ nLo: 150_000, msLo: 5.2, nHi: 750_000, msHi: 13.6, chosenDpr: 1.5, elapsedMs: 310 });
    if (calA17.chosenParticles !== 650_000) throw new Error(`A17 Pro expected 650K, got ${calA17.chosenParticles}`);
    if (calA17.projectedMs > 12.6) throw new Error(`A17 Pro overshot targetBudgetMs: ${calA17.projectedMs}`);
    if (calA17.chosenMgMode !== 'v1') throw new Error(`A17 Pro expected v1 MG, got ${calA17.chosenMgMode}`);
    if (gPhone.allowUpgrade !== false) throw new Error('Post-calibration allowUpgrade must be false');

    // A2. Tight iPhone hitting 750K right at v1 budget (12.5ms): MUST stay on 'v1' (budgetHeadroomMs=0.1 < 3.0)!
    const gTight750 = new HardwareGrader(pPhone);
    const calTight750 = gTight750.solveAndApplyCalibration({ nLo: 150_000, msLo: 4.5, nHi: 750_000, msHi: 12.5, chosenDpr: 1.5, elapsedMs: 280 });
    if (calTight750.chosenParticles !== 750_000 || calTight750.chosenMgMode !== 'v1') {
        throw new Error(`Tight 750K phone must stay on v1 (zero unmeasured w1 promotion!), got ${JSON.stringify(calTight750)}`);
    }

    // A3. Fast mobile GPU with Probe C post-SLC knee (150K=2.0, 750K=4.4 -> Probe C=2.0M=16.9ms -> interpolates 1.5M v1)
    const gPhoneKnee = new HardwareGrader(pPhone);
    const probeCPhone = gPhoneKnee.chooseProbeC({ nLo: 150_000, msLo: 2.0, nHi: 750_000, msHi: 4.4 });
    if (probeCPhone !== 2_000_000) throw new Error(`Fast phone Probe C expected 2.0M, got ${probeCPhone}`);
    const calPhoneKnee = gPhoneKnee.solveAndApplyCalibration({ nLo: 150_000, msLo: 2.0, nHi: 750_000, msHi: 4.4, nProbeC: probeCPhone, msProbeC: 16.9, chosenDpr: 1.5, elapsedMs: 180 });
    if (calPhoneKnee.chosenParticles !== 1_500_000 || calPhoneKnee.chosenMgMode !== 'v1' || calPhoneKnee.projectedMs > 12.6) {
        throw new Error(`Fast phone post-SLC knee expected 1.5M v1 <= 12.6ms, got ${JSON.stringify(calPhoneKnee)}`);
    }

    // A4. Ultra mobile GPU hitting 2.0M with >= 3.0ms spare under 12.6ms budget -> promotes to 'w1'
    const gFastPhone = new HardwareGrader(pPhone);
    const calFastPhone = gFastPhone.solveAndApplyCalibration({ nLo: 150_000, msLo: 1.8, nHi: 750_000, msHi: 2.4, nProbeC: 2_000_000, msProbeC: 4.2, chosenDpr: 1.5, elapsedMs: 90 });
    if (calFastPhone.chosenParticles !== 2_000_000 || calFastPhone.chosenMgMode !== 'w1') {
        throw new Error(`Ultra mobile GPU expected 2.0M + w1, got ${JSON.stringify(calFastPhone)}`);
    }

    // B. Tight/older phone where even Probe A exceeds 1.15 * targetBudgetMs -> Probe B skipped -> floor 150K
    const gSlow = new HardwareGrader(pPhone);
    const calSlow = gSlow.solveAndApplyCalibration({ nLo: 150_000, msLo: 15.0, nHi: 750_000, msHi: null, chosenDpr: 1.25, elapsedMs: 260 });
    if (calSlow.chosenParticles !== 150_000 || calSlow.chosenDpr !== 1.25) {
        throw new Error(`Slow phone expected 150K@1.25x, got ${JSON.stringify(calSlow)}`);
    }

    // C. Integrated-GPU laptop (budget 13.8ms): 2M=7.5ms, 8M=22.5ms -> skips Probe C, rawN=4.52M -> floor 4.5M
    const pDesk = detectHardwareProfile({ limits: desktopLimits, searchParams: new URLSearchParams('') });
    const gLaptop = new HardwareGrader(pDesk);
    if (gLaptop.chooseProbeC({ nLo: 2_000_000, msLo: 7.5, nHi: 8_000_000, msHi: 22.5 }) !== null) {
        throw new Error('Slow laptop should skip Probe C');
    }
    const calLaptop = gLaptop.solveAndApplyCalibration({ nLo: 2_000_000, msLo: 7.5, nHi: 8_000_000, msHi: 22.5, chosenDpr: 2.0, elapsedMs: 380 });
    if (calLaptop.chosenParticles !== 4_500_000) throw new Error(`Slow laptop expected 4.5M, got ${calLaptop.chosenParticles}`);
    if (calLaptop.projectedMs > 13.8) throw new Error(`Slow laptop overshot 13.8ms: ${calLaptop.projectedMs}`);

    // D. M5 Pro / RTX post-SLC knee: 2M=4.88ms, 8M=6.7ms -> Probe C=24M=16.5ms -> interpolates 19M <= 13.8ms!
    const gM5 = new HardwareGrader(pDesk);
    const probeCM5 = gM5.chooseProbeC({ nLo: 2_000_000, msLo: 4.88, nHi: 8_000_000, msHi: 6.7 });
    if (probeCM5 !== 24_000_000) throw new Error(`M5 Pro Probe C expected 24M, got ${probeCM5}`);
    const calM5 = gM5.solveAndApplyCalibration({ nLo: 2_000_000, msLo: 4.88, nHi: 8_000_000, msHi: 6.7, nProbeC: probeCM5, msProbeC: 16.5, chosenDpr: 2.0, elapsedMs: 200 });
    if (calM5.chosenParticles !== 19_000_000 || calM5.projectedMs > 13.8) {
        throw new Error(`M5 Pro post-SLC knee expected 19M <= 13.8ms, got ${JSON.stringify(calM5)}`);
    }

    // D2. Ultra desktop where Probe C (24M) <= 13.8ms -> lands cleanly at 24M cap
    const gUltra = new HardwareGrader(pDesk);
    const calUltra = gUltra.solveAndApplyCalibration({ nLo: 2_000_000, msLo: 3.5, nHi: 8_000_000, msHi: 5.5, nProbeC: 24_000_000, msProbeC: 12.0, chosenDpr: 2.0, elapsedMs: 160 });
    if (calUltra.chosenParticles !== 24_000_000) throw new Error(`Ultra desktop expected 24M, got ${calUltra.chosenParticles}`);

    // E. Floor-snap invariant: never rounds up past rawN
    if (snapCalibratedParticles(599_000, 150_000, 2_000_000) !== 550_000) throw new Error('snapCalibratedParticles rounded up (<1M)');
    if (snapCalibratedParticles(1_240_000, 150_000, 2_000_000) !== 1_000_000) throw new Error('snapCalibratedParticles rounded up (1M..4M)');
    if (snapCalibratedParticles(4_900_000, 500_000, 24_000_000) !== 4_500_000) throw new Error('snapCalibratedParticles rounded up (4M..12M)');
    if (snapCalibratedParticles(19_900_000, 500_000, 24_000_000) !== 19_000_000) throw new Error('snapCalibratedParticles rounded up (>12M)');

    console.log('Unit tests OK:', { a17: calA17.chosenParticles, phoneKnee: calPhoneKnee.chosenParticles, slowPhone: calSlow.chosenParticles, laptop: calLaptop.chosenParticles, m5Knee: calM5.chosenParticles, ultraDesktop: calUltra.chosenParticles });
    return { calA17, calPhoneKnee, calSlow, calLaptop, calM5, calUltra };
}

async function main() {
    const summary = {};
    summary.unitTests = runAffineCalibrationMathUnitTests();

    // 1. Desktop Pre-Activation Calibration & Probe C Verification (1280x720@1x)
    console.log('\n=== [1] Desktop Pre-Activation Calibration & Probe C (1280x720@1x) ===');
    summary.desktop = await withChromePage({ width: 1280, height: 720, dpr: 1, mobile: false, url: `${BASE_URL}/` }, async (cdp) => {
        await cdp.eval(`window.__fluidSim.waitFrames(45)`);
        const tWall = performance.now();
        await cdp.eval(`window.__fluidSim.waitFrames(60)`);
        const wallMs = (performance.now() - tWall) / 60;
        const wallFps = 1000 / wallMs;
        const info = await cdp.eval(`(() => {
            const st = window.__fluidSim.getState();
            const hud = window.__fluidSim.getHudState();
            const grade = window.__fluidSim.getHardwareGrade();
            const dock = document.getElementById('mobile-dock');
            const dockDisplay = dock ? getComputedStyle(dock).display : 'missing';
            return { st, hud, grade, dockDisplay };
        })()`);
        const cal = info.grade.calibration;
        console.log('Desktop calibrated:', {
            deviceClass: info.grade.deviceClass,
            N: info.st.numParticles,
            wallFps: Number(wallFps.toFixed(2)),
            wallMs: Number(wallMs.toFixed(2)),
            calibrated: info.grade.calibrated,
            allowRuntimeUpgrade: info.grade.allowRuntimeUpgrade,
            calibration: cal,
            startupTimings: info.st.startupTimings,
            dockDisplay: info.dockDisplay,
            showHud: info.hud.showHud,
        });
        if (info.grade.deviceClass !== 'desktop') throw new Error(`Expected desktop class, got ${info.grade.deviceClass}`);
        if (!info.grade.calibrated || !cal?.ran) throw new Error(`Expected desktop pre-activation calibration to run, got ${JSON.stringify(cal)}`);
        if (cal.nLo !== 2000000 || cal.nHi !== 8000000) throw new Error(`Expected desktop probes 2M->8M, got ${cal.nLo}->${cal.nHi}`);
        if (!cal.nProbeC || !cal.msProbeC) throw new Error(`Expected fast desktop to execute adaptive Probe C, got ${JSON.stringify(cal)}`);
        if (info.st.numParticles < 16000000 || info.st.numParticles > 24000000) {
            throw new Error(`Expected fast desktop Probe C to land in [16M..24M] (no 8M undershoot!), got ${info.st.numParticles}`);
        }
        if (wallFps < 57.0) throw new Error(`Calibrated desktop ${info.st.numParticles} overshot 60 FPS: wallFps=${wallFps.toFixed(2)}`);
        if (info.grade.allowRuntimeUpgrade !== false) throw new Error('Desktop post-calibration allowRuntimeUpgrade must be false');
        if (info.dockDisplay !== 'none') throw new Error(`Desktop #mobile-dock must be display:none, got ${info.dockDisplay}`);
        if (!info.hud.showHud) throw new Error('Desktop shader HUD should be visible by default');
        const shotDesk = await saveShot(cdp, 'webgpu_desktop_cal_probe_c.png', true);
        return { ...info, wallFps, wallMs, shotDesk };
    });

    // 2. Mobile Portrait iPhone 15 Pro Max (430x932@3x, ?mobile=1&profile=1)
    //    Pre-Activation Calibration + Zero Upward Overshoot + 2-Row Dock + Thermal Safety Valve + Manual Lock
    console.log('\n=== [2] Mobile Portrait iPhone 15 Pro Max (430x932@3x, 96x64x64) Calibration & Thermal Valve ===');
    summary.mobilePortrait = await withChromePage({ width: 430, height: 932, dpr: 3, mobile: true, url: `${BASE_URL}/?mobile=1&profile=1` }, async (cdp) => {
        // Let 65 live frames run WITH auto-grade enabled — verify ZERO upward stepping or drift!
        await cdp.eval(`window.__fluidSim.waitFrames(65)`);
        const initInfo = await cdp.eval(`(() => {
            const st = window.__fluidSim.getState();
            const hud = window.__fluidSim.getHudState();
            const grade = window.__fluidSim.getHardwareGrade();
            const passTimings = window.__fluidSim.getPassTimings();
            const dock = document.getElementById('mobile-dock');
            const badgeText = document.getElementById('mobile-grade-badge')?.textContent?.trim() || '';
            const dockDisplay = dock ? getComputedStyle(dock).display : 'missing';
            const repoEl = document.getElementById('repo-link');
            const rr = repoEl ? repoEl.getBoundingClientRect() : null;
            const repoLink = repoEl ? {
                href: repoEl.getAttribute('href'),
                target: repoEl.getAttribute('target'),
                rel: repoEl.getAttribute('rel'),
                display: getComputedStyle(repoEl).display,
                rect: { left: Math.round(rr.left), top: Math.round(rr.top), right: Math.round(rr.right), bottom: Math.round(rr.bottom), width: Math.round(rr.width), height: Math.round(rr.height) },
            } : null;
            return { st, hud, grade, passTimings, dockDisplay, badgeText, repoLink, scrollW: document.documentElement.scrollWidth };
        })()`);
        const cal = initInfo.grade.calibration;
        console.log('Mobile 15 Pro Max calibrated:', {
            deviceClass: initInfo.grade.deviceClass,
            grid: initInfo.st.grid,
            N: initInfo.st.numParticles,
            maxN: initInfo.st.maxParticles,
            canvas: `${initInfo.st.width}x${initInfo.st.height}`,
            dprCap: initInfo.grade.dprCap,
            mgMode: initInfo.grade.mgMode,
            badgeText: initInfo.badgeText,
            allowRuntimeUpgrade: initInfo.grade.allowRuntimeUpgrade,
            transitions: initInfo.grade.transitions,
            calibration: cal,
            startupTimings: initInfo.st.startupTimings,
            scrollW: initInfo.scrollW,
            gpuPass: initInfo.passTimings ? {
                simAvgMs: initInfo.passTimings.simAvgMs,
                renderAvgMs: initInfo.passTimings.renderAvgMs,
                totalAvgMs: initInfo.passTimings.totalAvgMs,
            } : null,
        });
        if (initInfo.grade.deviceClass !== 'phone') throw new Error(`Expected phone class, got ${initInfo.grade.deviceClass}`);
        if (initInfo.st.grid !== '96x64x64') throw new Error(`Expected 96x64x64 mobile grid, got ${initInfo.st.grid}`);
        if (!initInfo.grade.calibrated || !cal?.ran) throw new Error(`Expected mobile pre-activation calibration to run, got ${JSON.stringify(cal)}`);
        if (cal.nLo !== 150000) throw new Error(`Expected phone Probe A = 150K, got ${cal.nLo}`);
        if (cal.chosenParticles < 150000 || cal.chosenParticles > 2000000) throw new Error(`Calibrated N out of [150K..2.0M]: ${cal.chosenParticles}`);
        if (initInfo.st.numParticles !== cal.chosenParticles) {
            throw new Error(`Particle count drifted after calibration! chosen=${cal.chosenParticles}, live=${initInfo.st.numParticles}`);
        }
        if (initInfo.grade.allowRuntimeUpgrade !== false) throw new Error('Post-calibration allowRuntimeUpgrade must be false');
        if (initInfo.grade.transitions.length !== 0) throw new Error(`Expected 0 runtime transitions during steady playback, got ${JSON.stringify(initInfo.grade.transitions)}`);
        if (!initInfo.badgeText.includes('CAL')) throw new Error(`Expected CAL badge on mobile dock, got "${initInfo.badgeText}"`);
        if (initInfo.grade.dprCap < 1.25) throw new Error(`Expected crisp phone dprCap >= 1.25, got ${initInfo.grade.dprCap}`);
        if (initInfo.hud.showHud !== false) throw new Error('Mobile shader HUD should start collapsed');
        if (initInfo.dockDisplay === 'none') throw new Error('Mobile #mobile-dock should be visible');
        if (initInfo.scrollW > 432) throw new Error(`Horizontal overflow on 430px viewport: scrollW=${initInfo.scrollW}`);
        const rl = initInfo.repoLink;
        console.log('Mobile #repo-link:', rl);
        if (!rl || rl.href !== 'https://github.com/linusmixson/demos/tree/main/web-fluid-sim' ||
            rl.target !== '_blank' || !String(rl.rel || '').includes('noopener') ||
            rl.display === 'none' || rl.rect.width < 40 || rl.rect.height < 16 ||
            rl.rect.top > 50 || rl.rect.right > 431 || rl.rect.right < 380) {
            throw new Error(`Mobile top-right #repo-link check failed: ${JSON.stringify(rl)}`);
        }

        const shotCal = await saveShot(cdp, 'webgpu_mobile_cal_15pm.png', true);

        // Verify 2-row mobile tool dock (STIR -> VORTEX -> BLAST -> HOSE) + HUD open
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

            document.getElementById('mb-tool')?.click(); // -> BLAST
            await window.__fluidSim.waitFrames(2);
            document.getElementById('mb-invert')?.click();
            await window.__fluidSim.waitFrames(2);
            const blast0 = readDock();

            document.getElementById('mb-tool')?.click(); // -> HOSE
            await window.__fluidSim.waitFrames(2);
            const hoseWater = readDock();
            document.getElementById('mb-medium')?.click(); // AIR
            await window.__fluidSim.waitFrames(2);
            document.getElementById('mb-invert')?.click(); // SUCK
            await window.__fluidSim.waitFrames(2);
            const hoseAirSuck = readDock();

            window.__fluidSim.setTool(0, { invert: false, hoseAir: false });
            document.getElementById('mb-hud')?.click();
            await window.__fluidSim.waitFrames(6);
            const hudOpen = window.__fluidSim.getHudState().showHud;
            return { stir, vortex0, vortexInv, blast0, hoseWater, hoseAirSuck, hudOpen };
        })()`);
        if (!toolDockTrace.stir.invDisabled || !toolDockTrace.stir.medDisabled) throw new Error('STIR dock check failed');
        if (toolDockTrace.vortex0.invDisabled || !toolDockTrace.vortexInv.hud.invertLatched) throw new Error('VORTEX dock check failed');
        if (toolDockTrace.blast0.invDisabled || toolDockTrace.blast0.hud.invertLatched) throw new Error('BLAST dock check failed');
        if (!toolDockTrace.hoseAirSuck.hud.hoseAir || !toolDockTrace.hoseAirSuck.hud.invertLatched) throw new Error('HOSE dock check failed');
        if (!toolDockTrace.hudOpen) throw new Error('#mb-hud did not open pure-shader HUD');
        const shotHud = await saveShot(cdp, 'webgpu_mobile_cal_hud.png', true);

        // Thermal Safety Valve test:
        // 1) Sustained slow frames (30ms = 33.3 FPS < 42 FPS) -> steps down ~25%, sets thermalThrottled=true, badge="THRM", keeps DPR>=1.25
        // 2) Drive to 150K floor
        // 3) Feed fast frames (8ms = 125 FPS) -> MUST NEVER step back up (zero upward overshoot!)
        // 4) Manual setParticles(750K) -> locks USER, immune to 45ms slow frames
        const thermalChecks = await cdp.eval(`(async () => {
            document.getElementById('mb-hud')?.click(); // close HUD
            const startN = window.__fluidSim.getState().numParticles;

            // Step 1: single thermal step down (~25%)
            const firstRes = window.__fluidSim.simulateFrameTime(30.0);
            await window.__fluidSim.waitFrames(8);
            const afterFirst = {
                n: window.__fluidSim.getState().numParticles,
                grade: window.__fluidSim.getHardwareGrade(),
                badge: document.getElementById('mobile-grade-badge')?.textContent?.trim() || '',
                transitioned: firstRes.transitioned,
            };

            // Step 2: drive all the way to 150K floor
            for (let i = 0; i < 12; i++) {
                window.__fluidSim.simulateFrameTime(35.0);
                await window.__fluidSim.waitFrames(4);
                if (window.__fluidSim.getState().numParticles <= 150000) break;
            }
            const atFloor = {
                n: window.__fluidSim.getState().numParticles,
                grade: window.__fluidSim.getHardwareGrade(),
                badge: document.getElementById('mobile-grade-badge')?.textContent?.trim() || '',
            };

            // Step 3: ZERO UPWARD OVERSHOOT — blast 8ms (125 FPS) fast frames 6 times -> MUST stay at 150K!
            for (let i = 0; i < 6; i++) {
                window.__fluidSim.simulateFrameTime(8.0);
                await window.__fluidSim.waitFrames(4);
            }
            const afterFast = {
                n: window.__fluidSim.getState().numParticles,
                grade: window.__fluidSim.getHardwareGrade(),
            };

            // Step 4: Manual override lock (USER)
            window.__fluidSim.setParticles(750000);
            await window.__fluidSim.waitFrames(10);
            for (let i = 0; i < 4; i++) {
                window.__fluidSim.simulateFrameTime(45.0);
                await window.__fluidSim.waitFrames(4);
            }
            const afterManual = {
                n: window.__fluidSim.getState().numParticles,
                grade: window.__fluidSim.getHardwareGrade(),
                badge: document.getElementById('mobile-grade-badge')?.textContent?.trim() || '',
            };
            return { startN, afterFirst, atFloor, afterFast, afterManual };
        })()`);
        console.log('Thermal valve & anti-overshoot:', {
            startN: thermalChecks.startN,
            afterFirstN: thermalChecks.afterFirst.n,
            firstBadge: thermalChecks.afterFirst.badge,
            atFloorN: thermalChecks.atFloor.n,
            floorDpr: thermalChecks.atFloor.grade.dprCap,
            afterFastN: thermalChecks.afterFast.n,
            manualN: thermalChecks.afterManual.n,
            manualBadge: thermalChecks.afterManual.badge,
            manualLocked: thermalChecks.afterManual.grade.userLocked,
        });
        if (thermalChecks.startN > 150000) {
            if (!thermalChecks.afterFirst.grade.thermalThrottled || thermalChecks.afterFirst.n >= thermalChecks.startN) {
                throw new Error(`Thermal safety valve failed to step down: ${JSON.stringify(thermalChecks.afterFirst)}`);
            }
            if (!thermalChecks.afterFirst.badge.includes('THRM')) {
                throw new Error(`Expected THRM badge after thermal downgrade, got "${thermalChecks.afterFirst.badge}"`);
            }
        }
        if (thermalChecks.atFloor.n !== 150000) throw new Error(`Expected thermal floor 150K, got ${thermalChecks.atFloor.n}`);
        if (thermalChecks.atFloor.grade.dprCap < 1.25) throw new Error(`Thermal floor crushed DPR: ${thermalChecks.atFloor.grade.dprCap}`);
        if (thermalChecks.afterFast.n !== 150000) {
            throw new Error(`UPWARD OVERSHOOT REGRESSION: stepped up from 150K to ${thermalChecks.afterFast.n} on fast frames!`);
        }
        if (!thermalChecks.afterManual.grade.userLocked || thermalChecks.afterManual.n !== 750000) {
            throw new Error(`Manual USER lock failed: ${JSON.stringify(thermalChecks.afterManual)}`);
        }
        if (!thermalChecks.afterManual.badge.includes('USER')) {
            throw new Error(`Expected USER badge after manual setParticles, got "${thermalChecks.afterManual.badge}"`);
        }

        return { initInfo, shotCal, shotHud, thermalChecks };
    });

    // 3. Skip-Calibration Query Guards (?mobile=1&bench=0 and ?particles=500000)
    console.log('\n=== [3] Skip-Calibration URL Guards (?bench=0, ?particles=N) ===');
    summary.benchOff = await withChromePage({ width: 430, height: 932, dpr: 3, mobile: true, url: `${BASE_URL}/?mobile=1&bench=0` }, async (cdp) => {
        await cdp.eval(`window.__fluidSim.waitFrames(15)`);
        const info = await cdp.eval(`({ st: window.__fluidSim.getState(), grade: window.__fluidSim.getHardwareGrade() })`);
        console.log('?mobile=1&bench=0:', { ran: info.grade.calibration.ran, reason: info.grade.calibration.skippedReason, N: info.st.numParticles });
        if (info.grade.calibration.ran !== false || info.grade.calibration.skippedReason !== 'url_bench_off') {
            throw new Error(`Expected bench=0 to skip calibration, got ${JSON.stringify(info.grade.calibration)}`);
        }
        if (info.st.numParticles !== 350000) throw new Error(`Expected static 350K with bench=0, got ${info.st.numParticles}`);
        return info;
    });
    summary.urlParticles = await withChromePage({ width: 1280, height: 720, dpr: 1, mobile: false, url: `${BASE_URL}/?particles=500000` }, async (cdp) => {
        await cdp.eval(`window.__fluidSim.waitFrames(15)`);
        const info = await cdp.eval(`({ st: window.__fluidSim.getState(), grade: window.__fluidSim.getHardwareGrade() })`);
        console.log('?particles=500000:', { ran: info.grade.calibration.ran, reason: info.grade.calibration.skippedReason, N: info.st.numParticles, userLocked: info.grade.userLocked });
        if (info.grade.calibration.ran !== false || info.grade.calibration.skippedReason !== 'url_particles') {
            throw new Error(`Expected ?particles=N to skip calibration, got ${JSON.stringify(info.grade.calibration)}`);
        }
        if (info.st.numParticles !== 500000 || !info.grade.userLocked) {
            throw new Error(`Expected 500K userLocked, got N=${info.st.numParticles}, locked=${info.grade.userLocked}`);
        }
        return info;
    });

    // 4. Mobile Landscape (932x430@3x, ?mobile=1)
    console.log('\n=== [4] Mobile Landscape iPhone 15 Pro Max (932x430@3x) ===');
    summary.mobileLandscape = await withChromePage({ width: 932, height: 430, dpr: 3, mobile: true, url: `${BASE_URL}/?mobile=1` }, async (cdp) => {
        await cdp.eval(`window.__fluidSim.waitFrames(65)`);
        const shotLand = await saveShot(cdp, 'webgpu_mobile_cal_landscape.png', true);
        const st = await cdp.eval(`window.__fluidSim.getState()`);
        const grade = await cdp.eval(`window.__fluidSim.getHardwareGrade()`);
        console.log('Mobile Landscape calibrated OK:', {
            deviceClass: grade.deviceClass,
            N: st.numParticles,
            canvas: `${st.width}x${st.height}`,
            calibration: grade.calibration,
        });
        if (!grade.calibrated || !grade.calibration.ran) throw new Error('Mobile landscape calibration did not run');
        if (st.numParticles !== grade.calibration.chosenParticles) throw new Error('Landscape N drifted from calibrated count');
        return { shotLand, N: st.numParticles, grade };
    });

    // 5. Wide Landscape Tablet (1024x768@2x, ?mobile=tablet) — verifies HUD_FLAG_MOBILE hides desktop mouse hint pill!
    console.log('\n=== [5] Wide Landscape Tablet (1024x768@2x, ?mobile=tablet) ===');
    summary.tabletLandscape = await withChromePage({ width: 1024, height: 768, dpr: 2, mobile: true, url: `${BASE_URL}/?mobile=tablet` }, async (cdp) => {
        await cdp.eval(`window.__fluidSim.setHudVisible(true); window.__fluidSim.waitFrames(40);`);
        const shotTab = await saveShot(cdp, 'webgpu_tablet_landscape_no_mouse_pill.png', true);
        const st = await cdp.eval(`window.__fluidSim.getState()`);
        const grade = await cdp.eval(`window.__fluidSim.getHardwareGrade()`);
        console.log('Wide Tablet OK:', { deviceClass: grade.deviceClass, isMobileUI: grade.isMobileUI, N: st.numParticles, canvas: `${st.width}x${st.height}` });
        if (grade.deviceClass !== 'tablet' || !grade.isMobileUI) {
            throw new Error(`Expected tablet isMobileUI=true, got ${JSON.stringify(grade)}`);
        }
        return { shotTab, N: st.numParticles, grade };
    });

    fs.writeFileSync(path.join(OUT_DIR, 'mobile_verify_report.json'), JSON.stringify(summary, null, 2));
    console.log('\n=== ALL PRE-ACTIVATION CALIBRATION, ANTI-OVERSHOOT & MOBILE CHECKS PASSED ===');
}

main().catch((e) => { console.error('MOBILE VERIFY FAILED:', e); process.exit(1); });
