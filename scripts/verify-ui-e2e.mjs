import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Interactive end-to-end UI, console, and responsive badge-clipping verification
 * against the running TalentScreen frontend (http://localhost:5173) and backend (http://127.0.0.1:8080).
 * Pass --capture to refresh screenshots in docs/screenshots/.
 */
const CAPTURE = process.argv.includes('--capture');
const EDGE_PATH = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const FRONTEND = process.env.FRONTEND_URL || 'http://localhost:5173';
const SHOTS = path.resolve(process.cwd(), 'docs', 'screenshots');
const PORT = 9248;
const USER_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'talentscreen-e2e-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const BADGE_SELECTOR = [
  '.badge',
  '.badge-recruiter-upload',
  '.badge-stuffing-high',
  '.badge-stuffing-medium',
  '.badge-quiz-pass',
  '.badge-quiz-low',
  '.skill-chip',
  '.quiz-timer-pill',
].join(',');

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    this.openPromise = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve);
      this.ws.addEventListener('error', reject);
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }
  async connect() { await this.openPromise; }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  close() { this.ws.close(); }
}

async function evalJs(cdp, expression) {
  const res = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (res.exceptionDetails) {
    throw new Error(`JS error: ${JSON.stringify(res.exceptionDetails)}`);
  }
  return res.result?.value;
}

async function shot(cdp, filename) {
  if (!CAPTURE) return;
  await evalJs(cdp, `document.querySelectorAll('.pwa-install-banner').forEach(el => { el.style.display = 'none'; })`);
  await sleep(150);
  const s = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(SHOTS, filename), Buffer.from(s.data, 'base64'));
}

async function assertCleanView(cdp, label) {
  const m = await evalJs(cdp, `(() => {
    const vw = window.innerWidth;
    const docOverflow = document.documentElement.scrollWidth - vw;
    const bodyOverflow = document.body.scrollWidth - vw;
    const clippedBadges = [];
    document.querySelectorAll(${JSON.stringify(BADGE_SELECTOR)}).forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      const parent = el.closest('.candidate-card, .job-card, .card, .modal-content, article') || document.documentElement;
      const pr = parent.getBoundingClientRect();
      if (r.right > Math.min(pr.right, vw) + 1 || r.left < Math.max(pr.left, 0) - 1) {
        clippedBadges.push({ text: el.innerText.trim(), right: Math.round(r.right), parentRight: Math.round(pr.right) });
      }
    });
    return { url: location.pathname + location.search, vw, docOverflow, bodyOverflow, clippedCount: clippedBadges.length, clippedBadges };
  })()`);

  const errs = cdp.events
    .filter((e) =>
      (e.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(e.params.type)) ||
      e.method === 'Runtime.exceptionThrown' ||
      (e.method === 'Log.entryAdded' && ['error', 'warning'].includes(e.params.entry.level))
    )
    .map((e) => e.method === 'Runtime.consoleAPICalled'
      ? `[${e.params.type}] ${e.params.args.map((a) => a.value || a.description || '').join(' ')}`
      : (e.method === 'Runtime.exceptionThrown'
          ? `[exception] ${e.params.exceptionDetails.text}: ${e.params.exceptionDetails.exception?.description || ''}`
          : `[log] ${e.params.entry.text}`)
    );
  cdp.events.length = 0;

  if (m.clippedCount > 0 || errs.length > 0 || m.bodyOverflow > 0) {
    throw new Error(`UI assertion failed on ${label}: ${JSON.stringify({ ...m, errs })}`);
  }
  console.log(`PASS[${label}] url=${m.url} vw=${m.vw} clipped=0 errs=0`);
}

async function interactiveLogin(cdp, email, password, expectedPrefix) {
  await cdp.send('Page.navigate', { url: `${FRONTEND}/login` });
  let inputsReady = false;
  for (let i = 0; i < 25; i++) {
    await sleep(200);
    inputsReady = await evalJs(
      cdp,
      `Boolean(document.querySelector('input[type="email"]') && document.querySelector('input[type="password"]'))`
    );
    if (inputsReady) break;
  }
  if (!inputsReady) {
    throw new Error(`Login inputs did not render on ${await evalJs(cdp, 'location.href')}`);
  }
  await evalJs(cdp, `(() => {
    const emailInput = document.querySelector('input[type="email"]');
    const passInput = document.querySelector('input[type="password"]');
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(emailInput, ${JSON.stringify(email)});
    emailInput.dispatchEvent(new Event('input', { bubbles: true }));
    setter.call(passInput, ${JSON.stringify(password)});
    passInput.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await sleep(250);
  await evalJs(cdp, `document.querySelector('button[type="submit"]')?.click()`);
  for (let i = 0; i < 20; i++) {
    await sleep(300);
    const p = await evalJs(cdp, `location.pathname`);
    if (p.startsWith(expectedPrefix)) return;
  }
  throw new Error(`Login failed for ${email}`);
}

async function main() {
  const edge = spawn(EDGE_PATH, [
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${USER_DATA_DIR}`,
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank',
  ], { stdio: 'ignore' });

  let target;
  for (let i = 0; i < 40; i++) {
    await sleep(250);
    try {
      const list = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json());
      target = list.find((t) => t.type === 'page');
      if (target) break;
    } catch {}
  }
  if (!target) throw new Error('Headless Edge CDP target unavailable');

  const cdp = new CDP(target.webSocketDebuggerUrl);
  await cdp.connect();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');

  // 1. Desktop 1440x900 public jobs & login
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: `${FRONTEND}/jobs` });
  for (let i = 0; i < 20; i++) {
    await sleep(200);
    if (await evalJs(cdp, `Boolean(document.body)`)) break;
  }
  await evalJs(cdp, `localStorage.removeItem('talentscreen_auth'); localStorage.setItem('talentscreen_theme', 'dark'); sessionStorage.setItem('pwa_banner_dismissed', '1');`);
  await cdp.send('Page.reload', { ignoreCache: true });
  for (let i = 0; i < 25; i++) {
    await sleep(250);
    if (await evalJs(cdp, `Boolean(document.querySelector('.jobs-cards-scroll-region') && document.querySelectorAll('.job-card').length >= 6)`)) break;
  }
  await assertCleanView(cdp, 'jobs@1440px');
  const inspectJobsLayout = async (label) => {
    const check = await evalJs(cdp, `(() => {
      const scroller = document.querySelector('.jobs-cards-scroll-region');
      if (!scroller) return { ok: false, reason: 'missing .jobs-cards-scroll-region' };
      const sRect = scroller.getBoundingClientRect();
      const cards = Array.from(document.querySelectorAll('.job-card'));
      const firstRowTop = cards[0]?.getBoundingClientRect().top ?? 0;
      const firstRowCards = cards.filter((c) => Math.abs(c.getBoundingClientRect().top - firstRowTop) < 8);
      const rowOneVisibleWithoutScroll = firstRowCards.length >= 3 && firstRowCards.every((c) => c.getBoundingClientRect().bottom <= sRect.bottom + 2);
      const allCardsFitWithoutScroll = cards.every((c) => c.getBoundingClientRect().bottom <= sRect.bottom + 2);
      const overflows = scroller.scrollHeight > scroller.clientHeight + 2;
      let scrolled = false;
      if (overflows) {
        scroller.scrollTop = 120;
        scrolled = scroller.scrollTop > 0;
        scroller.scrollTop = 0;
      }
      const pageLocked = document.documentElement.scrollHeight <= window.innerHeight && document.documentElement.scrollTop === 0;
      const cardsRatio = Number((scroller.clientHeight / window.innerHeight).toFixed(3));
      return {
        ok: pageLocked && rowOneVisibleWithoutScroll && cardsRatio >= 0.65 && (allCardsFitWithoutScroll || scrolled),
        pageLocked,
        cardsRatio,
        rowOneCount: firstRowCards.length,
        totalCards: cards.length,
        rowOneVisibleWithoutScroll,
        allCardsFitWithoutScroll,
        overflows,
        scrolled,
        scrollerClient: scroller.clientHeight,
        scrollerH: scroller.scrollHeight,
        innerHeight: window.innerHeight,
      };
    })()`);
    if (!check.ok) {
      throw new Error(`Jobs layout assertion failed (${label}): ${JSON.stringify(check)}`);
    }
    console.log(`PASS[${label}] cardsRatio=${check.cardsRatio} row1=${check.rowOneCount}/${check.totalCards} allFit=${check.allCardsFitWithoutScroll} row1Fit=${check.rowOneVisibleWithoutScroll}`);
  };

  await inspectJobsLayout('jobs-cards@1440x900');
  await shot(cdp, '01c_jobs_public.png');

  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await sleep(300);
  await inspectJobsLayout('jobs-cards@1280x720');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await sleep(200);

  await evalJs(cdp, `Array.from(document.querySelectorAll('button')).find(b => /Apply Now/i.test(b.innerText))?.click()`);
  for (let i = 0; i < 15; i++) {
    await sleep(200);
    if ((await evalJs(cdp, `location.pathname`)) === '/login') break;
  }
  await assertCleanView(cdp, 'login@1440px');
  const assertLoginFits = async (label) => {
    const check = await evalJs(cdp, `(() => {
      const footer = document.querySelector('.login-hero-footer');
      const fBottom = footer ? Math.round(footer.getBoundingClientRect().bottom) : 0;
      const docH = document.documentElement.scrollHeight;
      return {
        ok: docH <= window.innerHeight && fBottom <= window.innerHeight,
        docH,
        fBottom,
        innerHeight: window.innerHeight,
      };
    })()`);
    if (!check.ok) {
      throw new Error(`Login viewport-fit assertion failed (${label}): ${JSON.stringify(check)}`);
    }
    console.log(`PASS[${label}] docH=${check.docH}/${check.innerHeight} footerBottom=${check.fBottom}/${check.innerHeight}`);
  };
  await assertLoginFits('login-fit@1440x900');
  await shot(cdp, '01_login_dark.png');

  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await sleep(200);
  await assertLoginFits('login-fit@1280x720');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await sleep(150);

  // 2. Interactive Recruiter login & views
  await interactiveLogin(cdp, 'recruiter@udom.ac.tz', 'Recruiter123!', '/dashboard');
  await sleep(800);
  await evalJs(cdp, `(() => {
    const sel = document.querySelector('#pipeline-job-filter');
    if (sel) {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
      setter.call(sel, '0');
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
  })()`);
  await sleep(800);
  // Verify sticky sidebar & topbar remain pinned when scrolling tall pages (/dashboard grid & /resumes/:id PDF view)
  const dashStickyCheck = await evalJs(cdp, `(() => {
    const se = document.scrollingElement || document.documentElement;
    window.scrollTo({ top: se.scrollHeight, behavior: 'instant' });
    const sb = document.querySelector('.ts-sidebar')?.getBoundingClientRect();
    const tb = document.querySelector('.ts-topbar')?.getBoundingClientRect();
    const sy = Math.round(Math.max(window.scrollY, se.scrollTop));
    window.scrollTo({ top: 0, behavior: 'instant' });
    return {
      scrolled: sy > 80,
      sy,
      seTag: se.tagName,
      dh: document.documentElement.scrollHeight,
      bh: document.body.scrollHeight,
      sbTop: sb ? Math.round(sb.top) : null,
      sbBottom: sb ? Math.round(sb.bottom) : null,
      tbTop: tb ? Math.round(tb.top) : null,
      innerHeight: window.innerHeight,
      ok: Boolean(sy > 80 && sb && tb && Math.round(sb.top) === 0 && Math.round(sb.bottom) >= window.innerHeight - 1 && Math.round(tb.top) === 0),
    };
  })()`);
  if (!dashStickyCheck.ok) {
    throw new Error(`Sticky sidebar/topbar scroll assertion failed on dashboard: ${JSON.stringify(dashStickyCheck)}`);
  }
  console.log(`PASS[sticky-scroll@dashboard] sy=${dashStickyCheck.sy} sbTop=${dashStickyCheck.sbTop} sbBottom=${dashStickyCheck.sbBottom} tbTop=${dashStickyCheck.tbTop}`);
  await assertCleanView(cdp, 'dashboard-grid@1440px');
  await shot(cdp, '02b_recruiter_dashboard_dark.png');

  // Verify Large-Screen Candidate Detail Modal fits without scroll or clipping
  await evalJs(cdp, `document.querySelector('.candidate-card')?.click()`);
  for (let i = 0; i < 15; i++) {
    await sleep(150);
    if (await evalJs(cdp, `Boolean(document.querySelector('.ts-candidate-modal-xl .modal-body'))`)) break;
  }
  await sleep(300);
  const modalFitCheck = await evalJs(cdp, `(() => {
    const dialog = document.querySelector('.ts-candidate-modal-xl .modal-content');
    const body = document.querySelector('.ts-candidate-modal-xl .modal-body');
    if (!dialog || !body) return { ok: false, reason: 'missing .ts-candidate-modal-xl' };
    const r = dialog.getBoundingClientRect();
    const noInnerScroll = body.scrollHeight <= body.clientHeight + 2;
    const fitsViewport = r.top >= 0 && r.bottom <= window.innerHeight && r.right <= window.innerWidth;
    return {
      ok: noInnerScroll && fitsViewport,
      noInnerScroll,
      fitsViewport,
      scrollHeight: body.scrollHeight,
      clientHeight: body.clientHeight,
      bottom: Math.round(r.bottom),
      innerHeight: window.innerHeight,
    };
  })()`);
  if (!modalFitCheck.ok) {
    throw new Error(`Candidate detail modal fit assertion failed: ${JSON.stringify(modalFitCheck)}`);
  }
  console.log(`PASS[candidate-modal-xl@1440x900] bodyH=${modalFitCheck.scrollHeight}/${modalFitCheck.clientHeight} bottom=${modalFitCheck.bottom}/${modalFitCheck.innerHeight}`);
  await assertCleanView(cdp, 'candidate-detail-modal@1440px');
  await shot(cdp, '02c_candidate_detail_modal.png');
  await evalJs(cdp, `document.querySelector('.ts-candidate-modal-xl .resume-toggle-btn')?.click()`);
  await sleep(250);
  const customScrollbarCheck = await evalJs(cdp, `(() => {
    const exp = document.querySelector('.ts-candidate-modal-xl .resume-preview-expanded');
    if (!exp) return { ok: true, skipped: 'no expandable preview rows on top candidate' };
    const sbWidth = exp.offsetWidth - exp.clientWidth - (parseFloat(getComputedStyle(exp).borderLeftWidth) + parseFloat(getComputedStyle(exp).borderRightWidth));
    return {
      ok: sbWidth <= 8,
      sbWidth,
      scrollH: exp.scrollHeight,
      clientH: exp.clientHeight,
    };
  })()`);
  if (!customScrollbarCheck.ok) {
    throw new Error(`Custom scrollbar width assertion failed on resume-preview-expanded: ${JSON.stringify(customScrollbarCheck)}`);
  }
  console.log(`PASS[custom-scrollbar@resume-preview] ${JSON.stringify(customScrollbarCheck)}`);
  await evalJs(cdp, `document.querySelector('.modal .btn-close')?.click()`);
  await sleep(350);

  await evalJs(cdp, `document.querySelector('button[aria-label="Table View"]')?.click()`);
  await sleep(500);
  await assertCleanView(cdp, 'dashboard-table@1440px');
  await shot(cdp, '02d_table_view_dark.png');
  await evalJs(cdp, `document.querySelector('button[aria-label="Card Grid View"]')?.click()`);
  await sleep(500);

  // Review Uploaded Resumes -> Full Resume Reader
  await evalJs(cdp, `Array.from(document.querySelectorAll('button')).find(x => /Review Uploaded Resumes/i.test(x.innerText))?.click()`);
  for (let i = 0; i < 25; i++) {
    await sleep(200);
    if (await evalJs(cdp, `Boolean(Array.from(document.querySelectorAll('.modal button')).find(b => /Open Resume to Review/i.test(b.innerText) && !b.disabled))`)) break;
  }
  await assertCleanView(cdp, 'review-resumes-modal@1440px');
  await shot(cdp, '02f_review_resumes_modal.png');

  await evalJs(cdp, `Array.from(document.querySelectorAll('.modal button')).find(b => /Open Resume to Review/i.test(b.innerText))?.click()`);
  for (let i = 0; i < 25; i++) {
    await sleep(200);
    if (await evalJs(cdp, `location.pathname.startsWith('/resumes/') && Boolean(document.querySelector('.ts-main iframe, .ts-main pre'))`)) break;
  }
  await sleep(400);
  const resumeStickyCheck = await evalJs(cdp, `(() => {
    const se = document.scrollingElement || document.documentElement;
    window.scrollTo({ top: se.scrollHeight, behavior: 'instant' });
    const sb = document.querySelector('.ts-sidebar')?.getBoundingClientRect();
    const tb = document.querySelector('.ts-topbar')?.getBoundingClientRect();
    const sy = Math.round(Math.max(window.scrollY, se.scrollTop));
    window.scrollTo({ top: 0, behavior: 'instant' });
    return {
      scrolled: sy > 50,
      sy,
      sbTop: sb ? Math.round(sb.top) : null,
      sbBottom: sb ? Math.round(sb.bottom) : null,
      tbTop: tb ? Math.round(tb.top) : null,
      innerHeight: window.innerHeight,
      ok: Boolean(sy > 50 && sb && tb && Math.round(sb.top) === 0 && Math.round(sb.bottom) >= window.innerHeight - 1 && Math.round(tb.top) === 0),
    };
  })()`);
  if (!resumeStickyCheck.ok) {
    throw new Error(`Sticky sidebar/topbar scroll assertion failed on /resumes/:id: ${JSON.stringify(resumeStickyCheck)}`);
  }
  console.log(`PASS[sticky-scroll@resume-reader] sy=${resumeStickyCheck.sy} sbTop=${resumeStickyCheck.sbTop} sbBottom=${resumeStickyCheck.sbBottom} tbTop=${resumeStickyCheck.tbTop}`);
  await evalJs(cdp, `Array.from(document.querySelectorAll('button')).find(b => /Full Extracted Text/i.test(b.innerText))?.click()`);
  await sleep(400);
  await assertCleanView(cdp, 'full-resume-reader@1440px');
  await shot(cdp, '02g_full_resume_reader.png');

  // Question Bank & Job Quiz Configurator
  await cdp.send('Page.navigate', { url: `${FRONTEND}/dashboard?tab=quiz-bank` });
  await sleep(1200);
  await assertCleanView(cdp, 'quiz-bank@1440px');
  await shot(cdp, '11_recruiter_question_bank.png');

  await cdp.send('Page.navigate', { url: `${FRONTEND}/dashboard?tab=jobs` });
  await sleep(1000);
  await evalJs(cdp, `document.querySelector('button[title="Configure assessment quiz"]')?.click()`);
  await sleep(700);
  await assertCleanView(cdp, 'job-quiz-configurator@1440px');
  await shot(cdp, '02i_job_quiz_configurator.png');
  await evalJs(cdp, `document.querySelector('.modal .btn-close')?.click()`);

  // Verify compact laptop viewport (1024x700) routes candidate click to dedicated /candidates/:id page instead of clipped popup
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 700, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: `${FRONTEND}/dashboard` });
  for (let i = 0; i < 20; i++) {
    await sleep(200);
    if (await evalJs(cdp, `Boolean(document.querySelector('.candidate-card'))`)) break;
  }
  await evalJs(cdp, `document.querySelector('.candidate-card')?.click()`);
  for (let i = 0; i < 15; i++) {
    await sleep(150);
    if (await evalJs(cdp, `location.pathname.startsWith('/candidates/')`)) break;
  }
  const smallScreenNavCheck = await evalJs(cdp, `({
    path: location.pathname,
    hasModal: Boolean(document.querySelector('.modal.show')),
    ok: location.pathname.startsWith('/candidates/') && !document.querySelector('.modal.show'),
  })`);
  if (!smallScreenNavCheck.ok) {
    throw new Error(`Small-screen candidate dedicated-page assertion failed: ${JSON.stringify(smallScreenNavCheck)}`);
  }
  console.log(`PASS[candidate-dedicated-page@1024x700] path=${smallScreenNavCheck.path} hasModal=${smallScreenNavCheck.hasModal}`);
  await assertCleanView(cdp, 'candidate-profile@1024x700');

  // 3. Tablet (768px) & Mobile (390px) checks
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 768, height: 1024, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: `${FRONTEND}/dashboard` });
  await sleep(1000);
  await evalJs(cdp, `(() => {
    const sel = document.querySelector('#pipeline-job-filter');
    if (sel) {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
      setter.call(sel, '0');
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
  })()`);
  await sleep(600);
  await assertCleanView(cdp, 'dashboard-all-jobs@768px');

  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await cdp.send('Page.navigate', { url: `${FRONTEND}/dashboard` });
  await sleep(1100);
  await assertCleanView(cdp, 'mobile-dashboard@390px');
  await shot(cdp, '05_mobile_recruiter_app.png');

  await evalJs(cdp, `document.querySelector('.candidate-card')?.click()`);
  await sleep(900);
  await assertCleanView(cdp, 'mobile-candidate-profile@390px');
  await shot(cdp, '05c_mobile_candidate_profile.png');

  // 4. Candidate portal (verify zero-scroll popup on large screen + capture screenshot)
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await evalJs(cdp, `localStorage.removeItem('talentscreen_auth')`);
  await interactiveLogin(cdp, 'candidate@udom.ac.tz', 'Candidate123!', '/candidate');
  await sleep(900);
  await assertCleanView(cdp, 'candidate-portal@1440px');
  await shot(cdp, '03_candidate_portal.png');

  await evalJs(cdp, `Array.from(document.querySelectorAll('button')).find(b => /View Details|Details/i.test(b.innerText))?.click() || document.querySelector('.candidate-card')?.click()`);
  for (let i = 0; i < 15; i++) {
    await sleep(150);
    if (await evalJs(cdp, `Boolean(document.querySelector('.ts-candidate-modal-xl .modal-body'))`)) break;
  }
  const portalModalFit = await evalJs(cdp, `(() => {
    const dialog = document.querySelector('.ts-candidate-modal-xl .modal-content');
    const body = document.querySelector('.ts-candidate-modal-xl .modal-body');
    if (!dialog || !body) return { ok: true, skipped: 'no candidate applications found' };
    const r = dialog.getBoundingClientRect();
    return {
      ok: body.scrollHeight <= body.clientHeight + 2 && r.bottom <= window.innerHeight,
      scrollHeight: body.scrollHeight,
      clientHeight: body.clientHeight,
      bottom: Math.round(r.bottom),
      innerHeight: window.innerHeight,
    };
  })()`);
  if (!portalModalFit.ok) {
    throw new Error(`Candidate portal popup fit assertion failed: ${JSON.stringify(portalModalFit)}`);
  }
  console.log(`PASS[candidate-portal-modal@1440x900] ${JSON.stringify(portalModalFit)}`);

  cdp.close();
  edge.kill();
  try { fs.rmSync(USER_DATA_DIR, { recursive: true, force: true }); } catch {}
  console.log('ALL_UI_E2E_CHECKS_PASSED');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
