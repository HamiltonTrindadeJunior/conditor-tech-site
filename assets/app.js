/**
 * Conditor Tecnologia — main landing page controller.
 *
 * Handles theme switching (dark-first with View Transitions fallback), instant
 * pt-BR / en-US toggling, gapless Web Audio ambient playback synced across pages,
 * PWA install modal, the Corus quick-guide drawer, cursor glow / 3D emblem tilt,
 * scroll-linked reveals and active nav spy, and the local Instagram QR widget.
 */

import { SITE_CONFIG, I18N } from './data.js';
import { renderQRSvgElement } from './qrcode.js';
import {
  LANG_KEY,
  writeStorage,
  getInitialTheme,
  getInitialLang,
  makeEl,
  runViewTransition,
  applyThemeToDocument,
  watchCrossTabPreferences,
  showToast as showSharedToast,
  isWithinBusinessHours,
  initBootLoader,
  initAmbientAudio,
  initEmailModal,
  initInstallPwa,
  initBackToTop,
  registerServiceWorker,
  setBackgroundInert,
  bindTablistKeyboard,
} from './shared.js';

let currentLang = 'pt-BR';
let schedulerApi = null;
let openEmailModalFn = null;
let audioApi = { updateButtonLabel: () => {}, pauseForVideo: () => false, resumeAfterVideo: () => {}, isPlaying: () => false };
let backToTopApi = { syncLanguage: () => {} };

function lookupKey(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && Object.prototype.hasOwnProperty.call(acc, part) ? acc[part] : undefined), obj);
}

function showToast(message, type = 'info') {
  showSharedToast(message, type, currentLang);
}

function applyTheme(theme, persist = true) {
  applyThemeToDocument(theme, { persist, lang: currentLang });
}

function updateOperationalStatus() {
  const isOpen = isWithinBusinessHours();
  const d = I18N[currentLang];
  const bpStatus = document.getElementById('bp-live-status');
  if (bpStatus && d && d.hero) {
    bpStatus.classList.toggle('is-online', isOpen);
    bpStatus.classList.toggle('is-standby', !isOpen);
    bpStatus.textContent = isOpen ? d.hero.blueprintStatusOnline : d.hero.blueprintStatusAfterHours;
  }
  const chPill = document.getElementById('channels-live-status');
  const chText = document.getElementById('channels-live-text');
  if (chPill && chText && d && d.channels) {
    chPill.classList.toggle('is-online', isOpen);
    chPill.classList.toggle('is-standby', !isOpen);
    chText.textContent = isOpen ? d.channels.statusOnline : d.channels.statusAfterHours;
  }
}

function renderHeroTags() {
  const strip = document.getElementById('hero-tag-strip');
  if (!strip) return;
  strip.replaceChildren();
  for (const tag of I18N[currentLang].hero.highlightTags) {
    const span = document.createElement('span');
    span.className = 'hero-tag';
    span.textContent = tag;
    strip.appendChild(span);
  }
}

function renderFrontDeliverablesAndPills() {
  const d = I18N[currentLang];
  for (const front of SITE_CONFIG.fronts) {
    const ul = document.querySelector(`[data-deliverables="${front.id}"]`);
    if (ul) {
      ul.replaceChildren();
      for (const item of d.fronts.items[front.id].deliverables) {
        const li = document.createElement('li');
        li.textContent = item;
        ul.appendChild(li);
      }
    }
    const pillsWrap = document.querySelector(`[data-pills="${front.id}"]`);
    if (pillsWrap) {
      pillsWrap.replaceChildren();
      for (const pill of d.fronts.items[front.id].pills) {
        const sp = document.createElement('span');
        sp.className = 'front-pill';
        sp.textContent = pill;
        pillsWrap.appendChild(sp);
      }
    }
  }
}

function renderFounderFacts() {
  const grid = document.getElementById('founder-facts');
  if (!grid) return;
  grid.replaceChildren();
  for (const f of I18N[currentLang].founder.facts) {
    const cell = document.createElement('div');
    cell.className = 'fact-cell';
    const k = document.createElement('span');
    k.className = 'meta-k';
    k.textContent = f.k;
    const v = document.createElement('span');
    v.className = 'meta-v';
    v.textContent = f.v;
    cell.append(k, v);
    grid.appendChild(cell);
  }
}

function renderReviews() {
  const grid = document.getElementById('reviews-grid');
  if (!grid || !SITE_CONFIG.flags.showReviews) return;
  const d = I18N[currentLang].reviews;
  const NS = 'http://www.w3.org/2000/svg';
  grid.replaceChildren();
  for (const rev of SITE_CONFIG.reviews) {
    const copy = d.items[rev.id];
    if (!copy) continue;
    const card = document.createElement('article');
    card.className = 'review-card spotlight-card';
    card.setAttribute('data-reveal', '');

    const top = document.createElement('div');
    top.style.display = 'grid';
    top.style.gap = '0.9rem';

    const stars = document.createElement('div');
    stars.className = 'review-stars';
    stars.setAttribute('aria-label', `${rev.rating} / 5`);
    for (let i = 0; i < rev.rating; i++) {
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('width', '14');
      svg.setAttribute('height', '14');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('fill', 'currentColor');
      svg.setAttribute('aria-hidden', 'true');
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5-4.8-4.6 6.6-.9L12 2.5z');
      svg.appendChild(p);
      stars.appendChild(svg);
    }

    const q = document.createElement('p');
    q.className = 'review-quote';
    q.textContent = copy.quote;
    top.append(stars, q);

    const author = document.createElement('div');
    author.className = 'review-author';
    const av = document.createElement('span');
    av.className = 'review-avatar';
    av.setAttribute('aria-hidden', 'true');
    av.textContent = rev.initials;
    const info = document.createElement('div');
    const name = document.createElement('div');
    name.className = 'review-name';
    name.textContent = copy.name;
    const meta = document.createElement('div');
    meta.className = 'review-meta';
    meta.textContent = `${copy.role} · ${rev.city}`;
    info.append(name, meta);
    author.append(av, info);

    card.append(top, author);
    grid.appendChild(card);
  }
  bindRevealElements();
  bindSpotlightCards();
}

function renderInstagramQr() {
  const box = document.getElementById('ig-qr-box');
  if (!box) return;
  const svg = renderQRSvgElement(SITE_CONFIG.channels.instagramUrl, {
    label: I18N[currentLang].a11y.igQrLabel,
    sizePx: 220,
  });
  box.replaceChildren(svg);
}

let activeSchematic = 'software';

function updateHeroSchematic(frontId) {
  activeSchematic = frontId;
  const d = I18N[currentLang].hero;
  const map = {
    software: { title: d.schematicSoftwareTitle, sub: d.schematicSoftwareSub, s1: d.schematicSoftwareSpec1, s2: d.schematicSoftwareSpec2, idx: '01 / 03' },
    hardware: { title: d.schematicHardwareTitle, sub: d.schematicHardwareSub, s1: d.schematicHardwareSpec1, s2: d.schematicHardwareSpec2, idx: '02 / 03' },
    digital: { title: d.schematicDigitalTitle, sub: d.schematicDigitalSub, s1: d.schematicDigitalSpec1, s2: d.schematicDigitalSpec2, idx: '03 / 03' },
  };
  const info = map[frontId] || map.software;
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('sch-readout-title', info.title);
  set('sch-readout-sub', info.sub);
  set('sch-readout-s1', info.s1);
  set('sch-readout-s2', info.s2);
  set('sch-readout-idx', info.idx);

  document.querySelectorAll('[data-schematic-tab]').forEach((tab) => {
    const isAct = tab.dataset.schematicTab === frontId;
    tab.setAttribute('aria-selected', String(isAct));
    tab.classList.toggle('is-active', isAct);
  });
  document.querySelectorAll('[data-schematic-node]').forEach((node) => {
    node.classList.toggle('is-active', node.dataset.schematicNode === frontId);
  });
  document.querySelectorAll('[data-schematic-trace]').forEach((trace) => {
    trace.classList.toggle('is-active', trace.dataset.schematicTrace === frontId);
  });
}

function applyLanguage(lang, persist = true) {
  currentLang = lang === 'en-US' ? 'en-US' : 'pt-BR';
  const d = I18N[currentLang];
  document.documentElement.lang = currentLang;
  if (persist) writeStorage(LANG_KEY, currentLang);

  document.title = d.meta.title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', d.meta.description);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', d.meta.title);
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', d.meta.description);
  const ogLocale = document.querySelector('meta[property="og:locale"]');
  if (ogLocale) ogLocale.setAttribute('content', d.meta.ogLocale);

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const val = lookupKey(d, el.dataset.i18n);
    if (typeof val === 'string') el.textContent = val.replace('{year}', String(new Date().getFullYear()));
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const val = lookupKey(d, el.dataset.i18nPlaceholder);
    if (typeof val === 'string') el.setAttribute('placeholder', val);
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const val = lookupKey(d, el.dataset.i18nAria);
    if (typeof val === 'string') el.setAttribute('aria-label', val);
  });
  document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
    const val = lookupKey(d, el.dataset.i18nAlt);
    if (typeof val === 'string') el.setAttribute('alt', val);
  });

  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) {
    langBtn.textContent = currentLang === 'pt-BR' ? 'EN' : 'PT';
    langBtn.setAttribute('aria-label', d.a11y.langSwitch);
  }

  applyTheme(document.documentElement.getAttribute('data-theme') || 'dark', false);
  updateOperationalStatus();
  audioApi.updateButtonLabel();
  backToTopApi.syncLanguage();
  renderHeroTags();
  renderFrontDeliverablesAndPills();
  renderFounderFacts();
  renderReviews();
  renderInstagramQr();
  updateHeroSchematic(activeSchematic);
  renderChatChips();
  if (corusState.open) renderCorusBody();

  if (schedulerApi) schedulerApi.refreshLanguage();
}

function initFrontFilters() {
  const tabs = document.querySelectorAll('[data-filter-front]');
  const rows = document.querySelectorAll('[data-front-row]');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const f = tab.dataset.filterFront;
      tabs.forEach((t) => {
        const active = t === tab;
        t.setAttribute('aria-selected', String(active));
        t.classList.toggle('is-active', active);
      });
      rows.forEach((row) => {
        row.hidden = f !== 'all' && row.dataset.frontRow !== f;
      });
    });
  });
}

function initMobileDrawer() {
  const openBtn = document.getElementById('menu-open');
  const closeBtn = document.getElementById('menu-close');
  const drawer = document.getElementById('mobile-drawer');
  const backdrop = document.getElementById('drawer-backdrop');
  if (!openBtn || !closeBtn || !drawer || !backdrop) return;

  let lastFocus = null;
  let openRaf = 0;
  const focusableSel = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function openDrawer() {
    if (openRaf) cancelAnimationFrame(openRaf);
    lastFocus = document.activeElement;
    drawer.hidden = false;
    backdrop.hidden = false;
    openRaf = requestAnimationFrame(() => {
      openRaf = 0;
      if (drawer.hidden) return;
      drawer.classList.add('is-open');
      backdrop.classList.add('is-open');
    });
    openBtn.setAttribute('aria-expanded', 'true');
    setBackgroundInert(true, [drawer, backdrop]);
    const first = drawer.querySelector(focusableSel);
    if (first) first.focus();
  }

  function closeDrawer({ restoreFocus = true } = {}) {
    if (openRaf) { cancelAnimationFrame(openRaf); openRaf = 0; }
    drawer.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    openBtn.setAttribute('aria-expanded', 'false');
    setBackgroundInert(false);
    setTimeout(() => {
      if (!drawer.classList.contains('is-open')) {
        drawer.hidden = true;
        backdrop.hidden = true;
      }
    }, 180);
    if (restoreFocus && lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  openBtn.addEventListener('click', openDrawer);
  closeBtn.addEventListener('click', () => closeDrawer());
  backdrop.addEventListener('click', () => closeDrawer());
  drawer.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => closeDrawer()));
  const drawerInstallBtn = document.getElementById('install-app-drawer');
  if (drawerInstallBtn) {
    drawerInstallBtn.addEventListener('click', () => closeDrawer({ restoreFocus: false }));
  }

  document.addEventListener('keydown', (e) => {
    if (drawer.hidden) return;
    if (e.key === 'Escape') { closeDrawer(); return; }
    if (e.key === 'Tab') {
      const items = [...drawer.querySelectorAll(focusableSel)];
      if (!items.length) return;
      if (e.shiftKey && document.activeElement === items[0]) { e.preventDefault(); items[items.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === items[items.length - 1]) { e.preventDefault(); items[0].focus(); }
    }
  });
}

/* ---- Corus quick-guide drawer (100% client-side triage) ---- */
function matchChatIntent(text) {
  const t = text.toLowerCase();
  if (/site|landing|página|pagina|web|seo|portf/.test(t)) return 'sites';
  if (/app|aplicativo|sistema|painel|bot|autom|api|jogo|game/.test(t)) return 'apps';
  if (/hardware|pc|overclock|undervolt|montag|t[eé]rm|gabinete|cep/.test(t)) return 'hardware';
  if (/social|digital|insta|marca|identidade|design|conte[uú]do/.test(t)) return 'digital';
  if (/pre[cç]o|valor|quanto|or[cç]amento|custa|price|cost|quote/.test(t)) return 'pricing';
  if (/s[aá]bado|domingo|fim de semana|feriado|agenda|hor[aá]rio|saturday|sunday|weekend|holiday|schedule|hours/.test(t)) return 'agenda';
  return 'fallback';
}

const corusState = {
  open: false,
  preloaded: false,
  view: 'welcome', // 'welcome' | 'triage' | 'filmFaq' | 'summary' | 'answer'
  avatar: 'idle',
  front: null,     // 'software' | 'hardware' | 'digital'
  detailIdx: 0,
  city: '',
  note: '',
  customSummary: '',
  lastUserMsg: '',
  lastIntent: 'fallback',
  thinkingTimer: null,
};

function preloadCorusStates() {
  if (corusState.preloaded) return;
  corusState.preloaded = true;
  const avatars = SITE_CONFIG.corus.avatars;
  Object.keys(avatars).forEach((k) => {
    if (k === 'idle') return;
    const img = new Image();
    img.decoding = 'async';
    img.src = avatars[k];
  });
}

function setCorusVisual(state) {
  corusState.avatar = state;
  const avatars = SITE_CONFIG.corus.avatars;
  const panelImg = document.getElementById('corus-panel-img');
  const badge = document.getElementById('corus-status-badge');
  if (panelImg && avatars[state]) {
    if (panelImg.getAttribute('src') !== avatars[state]) panelImg.src = avatars[state];
  }
  if (badge) {
    const d = I18N[currentLang].chat;
    if (state === 'thinking') badge.textContent = d.statusThinking;
    else if (state === 'success') badge.textContent = d.statusReady;
    else if (state === 'standby') badge.textContent = d.statusStandby;
    else badge.textContent = d.statusOnline;
  }
}

function buildCorusSummaryText() {
  const d = I18N[currentLang].chat;
  const front = corusState.front || 'software';
  const opts = d.triageOptions[front] || [];
  const detail = opts[corusState.detailIdx] || opts[0] || '';
  const cityLine = front === 'hardware' && corusState.city.trim()
    ? (currentLang === 'en-US' ? `\nCity/Area: ${corusState.city.trim()}` : `\nCidade/Bairro: ${corusState.city.trim()}`)
    : '';
  const noteLine = corusState.note.trim()
    ? (currentLang === 'en-US' ? `\nContext: ${corusState.note.trim()}` : `\nContexto: ${corusState.note.trim()}`)
    : '';
  return d.summaryTemplate
    .replace('{front}', d.frontLabels[front] || front)
    .replace('{detail}', detail)
    .replace('{cityLine}', cityLine)
    .replace('{noteLine}', noteLine);
}

function renderCorusBody() {
  const body = document.getElementById('chat-body');
  if (!body) return;
  const d = I18N[currentLang].chat;
  const isOpen = isWithinBusinessHours();
  body.replaceChildren();

  if (corusState.view === 'thinking') {
    setCorusVisual('thinking');
    const row = makeEl('div', 'corus-typing');
    const dots = makeEl('span', 'corus-typing-dots');
    dots.setAttribute('aria-hidden', 'true');
    dots.append(makeEl('span'), makeEl('span'), makeEl('span'));
    row.append(dots, makeEl('span', '', d.statusThinking));
    body.appendChild(row);
    return;
  }

  if (corusState.view === 'welcome') {
    setCorusVisual(isOpen ? 'wave' : 'standby');
    if (!isOpen) body.appendChild(makeEl('div', 'corus-standby-banner', d.standbyNotice));
    body.appendChild(makeEl('div', 'chat-msg chat-msg--bot', d.welcome));
    body.appendChild(makeEl('div', 'corus-route-label', d.routeLabel));
    const grid = makeEl('div', 'corus-route-grid');
    for (const r of d.routes) {
      const btn = makeEl('button', 'corus-route-btn');
      btn.type = 'button';
      btn.dataset.corusRoute = r.id;
      const info = makeEl('span');
      info.append(makeEl('span', 'corus-route-title', r.label), makeEl('span', 'corus-route-meta', r.meta));
      btn.append(info, makeEl('span', 'corus-route-arrow', '→'));
      btn.addEventListener('click', () => {
        if (r.id === 'filmFaq') runCorusTransition('filmFaq');
        else {
          corusState.front = r.id;
          corusState.detailIdx = 0;
          corusState.customSummary = '';
          runCorusTransition('triage');
        }
      });
      grid.appendChild(btn);
    }
    body.appendChild(grid);
    return;
  }

  if (corusState.view === 'filmFaq') {
    setCorusVisual(isOpen ? 'idle' : 'standby');
    const nav = makeEl('div', 'corus-nav-row');
    const back = makeEl('button', 'corus-link-btn', d.back);
    back.type = 'button';
    back.addEventListener('click', () => runCorusTransition('welcome', 0));
    nav.appendChild(back);
    body.appendChild(nav);
    body.appendChild(makeEl('div', 'chat-msg chat-msg--bot', d.filmFaqIntro));
    const acts = makeEl('div', 'corus-summary-actions');
    const filmBtn = makeEl('a', 'btn btn-primary btn-sm', d.openFilm);
    filmBtn.href = '#filme';
    filmBtn.addEventListener('click', () => closeCorusPanel());
    const faqBtn = makeEl('a', 'btn btn-ghost btn-sm', d.openFaq);
    faqBtn.href = '#faq';
    faqBtn.addEventListener('click', () => closeCorusPanel());
    acts.append(filmBtn, faqBtn);
    body.appendChild(acts);
    return;
  }

  if (corusState.view === 'triage') {
    setCorusVisual(isOpen ? 'idle' : 'standby');
    const front = corusState.front || 'software';
    const nav = makeEl('div', 'corus-nav-row');
    const back = makeEl('button', 'corus-link-btn', d.back);
    back.type = 'button';
    back.addEventListener('click', () => runCorusTransition('welcome', 0));
    nav.appendChild(back);
    body.appendChild(nav);

    body.appendChild(makeEl('div', 'chat-msg chat-msg--bot', d.triageTitle[front]));
    const box = makeEl('div', 'corus-triage-box');
    const optsWrap = makeEl('div', 'corus-option-grid');
    (d.triageOptions[front] || []).forEach((label, idx) => {
      const ob = makeEl('button', 'corus-option-btn' + (idx === corusState.detailIdx ? ' is-selected' : ''), label);
      ob.type = 'button';
      ob.addEventListener('click', () => {
        corusState.detailIdx = idx;
        corusState.customSummary = '';
        optsWrap.querySelectorAll('.corus-option-btn').forEach((n, i) => n.classList.toggle('is-selected', i === idx));
      });
      optsWrap.appendChild(ob);
    });
    box.appendChild(optsWrap);

    if (front === 'hardware') {
      const cf = makeEl('div', 'corus-field');
      const cl = makeEl('label', '', d.cityLabel);
      cl.htmlFor = 'corus-city-input';
      const ci = makeEl('input', 'input');
      ci.type = 'text';
      ci.id = 'corus-city-input';
      ci.placeholder = d.cityPlaceholder;
      ci.value = corusState.city;
      ci.addEventListener('input', () => { corusState.city = ci.value; corusState.customSummary = ''; });
      cf.append(cl, ci);
      box.appendChild(cf);
    }

    const nf = makeEl('div', 'corus-field');
    const nl = makeEl('label', '', d.noteLabel);
    nl.htmlFor = 'corus-note-input';
    const ni = makeEl('input', 'input');
    ni.type = 'text';
    ni.id = 'corus-note-input';
    ni.placeholder = d.notePlaceholder;
    ni.value = corusState.note;
    ni.addEventListener('input', () => { corusState.note = ni.value; corusState.customSummary = ''; });
    nf.append(nl, ni);
    box.appendChild(nf);

    const genBtn = makeEl('button', 'btn btn-primary btn-sm', d.buildSummaryBtn);
    genBtn.type = 'button';
    genBtn.addEventListener('click', () => {
      corusState.customSummary = '';
      runCorusTransition('summary', 520);
    });
    box.appendChild(genBtn);
    body.appendChild(box);
    return;
  }

  if (corusState.view === 'summary') {
    setCorusVisual('success');
    const nav = makeEl('div', 'corus-nav-row');
    const back = makeEl('button', 'corus-link-btn', d.back);
    back.type = 'button';
    back.addEventListener('click', () => runCorusTransition('triage', 0));
    const restart = makeEl('button', 'corus-link-btn', d.restart);
    restart.type = 'button';
    restart.addEventListener('click', () => {
      corusState.front = null;
      corusState.city = '';
      corusState.note = '';
      corusState.customSummary = '';
      runCorusTransition('welcome', 0);
    });
    nav.append(back, restart);
    body.appendChild(nav);

    const box = makeEl('div', 'corus-summary-box');
    const lbl = makeEl('label', 'corus-route-label', d.summaryTitle);
    lbl.htmlFor = 'corus-summary-ta';
    const ta = makeEl('textarea', 'corus-summary-textarea');
    ta.id = 'corus-summary-ta';
    ta.value = corusState.customSummary || buildCorusSummaryText();

    const waBtn = makeEl('a', 'btn btn-primary btn-sm', d.sendWa);
    waBtn.target = '_blank';
    waBtn.rel = 'noopener noreferrer';
    const syncWaHref = () => {
      waBtn.href = `${SITE_CONFIG.channels.whatsappBaseUrl}?text=${encodeURIComponent(ta.value.trim())}`;
    };
    syncWaHref();
    ta.addEventListener('input', () => {
      corusState.customSummary = ta.value;
      syncWaHref();
    });

    const copyBtn = makeEl('button', 'btn btn-ghost btn-sm', d.copySummary);
    copyBtn.type = 'button';
    copyBtn.addEventListener('click', () => {
      navigator.clipboard?.writeText(ta.value).then(() => showToast(d.copiedToast, 'ok')).catch(() => showToast(d.copiedToast, 'ok'));
    });

    const schedBtn = makeEl('button', 'btn btn-ghost btn-sm', d.goSchedule);
    schedBtn.type = 'button';
    schedBtn.addEventListener('click', async () => {
      const f = corusState.front || 'software';
      closeCorusPanel();
      const api = await ensureSchedulerLoaded();
      if (api && api.selectFront) api.selectFront(f);
      document.getElementById('agendamento')?.scrollIntoView({ behavior: 'smooth' });
    });

    const acts = makeEl('div', 'corus-summary-actions');
    acts.append(waBtn, copyBtn);
    box.append(lbl, makeEl('span', 'corus-notice', d.summaryHint), ta, acts, schedBtn, makeEl('span', 'corus-notice', d.waNotice));
    body.appendChild(box);
    return;
  }

  if (corusState.view === 'answer') {
    setCorusVisual(isOpen ? 'idle' : 'standby');
    const nav = makeEl('div', 'corus-nav-row');
    const back = makeEl('button', 'corus-link-btn', d.back);
    back.type = 'button';
    back.addEventListener('click', () => runCorusTransition('welcome', 0));
    nav.appendChild(back);
    body.appendChild(nav);
    if (corusState.lastUserMsg) body.appendChild(makeEl('div', 'chat-msg chat-msg--user', corusState.lastUserMsg));
    const bot = makeEl('div', 'chat-msg chat-msg--bot');
    bot.appendChild(makeEl('span', '', d.answers[corusState.lastIntent] || d.answers.fallback));
    const acts = makeEl('div', 'chat-msg-actions');
    const links = [
      { label: d.actionSchedule, href: '#agendamento', ext: false },
      { label: d.actionWhatsApp, href: SITE_CONFIG.channels.whatsappBaseUrl, ext: true },
      { label: d.actionInstagram, href: SITE_CONFIG.channels.instagramUrl, ext: true },
    ];
    for (const l of links) {
      const a = makeEl('a', 'chat-action-link', l.label);
      a.href = l.href;
      if (l.ext) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      else a.addEventListener('click', () => closeCorusPanel());
      acts.appendChild(a);
    }
    bot.appendChild(acts);
    body.appendChild(bot);
  }
}

function runCorusTransition(nextView, delayMs = 460) {
  if (corusState.thinkingTimer) { clearTimeout(corusState.thinkingTimer); corusState.thinkingTimer = null; }
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (delayMs <= 0 || reduce) {
    corusState.view = nextView;
    renderCorusBody();
    return;
  }
  corusState.view = 'thinking';
  renderCorusBody();
  corusState.thinkingTimer = setTimeout(() => {
    corusState.thinkingTimer = null;
    corusState.view = nextView;
    renderCorusBody();
  }, delayMs);
}

function renderChatChips() {
  const chipsWrap = document.getElementById('chat-chips');
  if (chipsWrap) {
    chipsWrap.replaceChildren();
    for (const chip of I18N[currentLang].chat.chips) {
      const b = makeEl('button', 'chat-chip', chip.label);
      b.type = 'button';
      b.addEventListener('click', () => {
        corusState.lastUserMsg = chip.label;
        corusState.lastIntent = chip.id;
        runCorusTransition('answer', 440);
      });
      chipsWrap.appendChild(b);
    }
  }
  if (corusState.open) renderCorusBody();
}

let closeCorusPanel = () => {};

function initQuickChat() {
  const trigger = document.getElementById('chat-trigger');
  const panel = document.getElementById('chat-panel');
  const closeBtn = document.getElementById('chat-close');
  const form = document.getElementById('chat-form');
  const input = document.getElementById('chat-input');
  if (!trigger || !panel || !closeBtn || !form || !input) return;

  function openChat() {
    preloadCorusStates();
    corusState.open = true;
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    if (corusState.view === 'welcome') renderCorusBody();
    else renderCorusBody();
    closeBtn.focus();
  }
  function closeChat() {
    if (corusState.thinkingTimer) { clearTimeout(corusState.thinkingTimer); corusState.thinkingTimer = null; }
    corusState.open = false;
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus();
  }
  closeCorusPanel = closeChat;

  trigger.addEventListener('click', () => (panel.hidden ? openChat() : closeChat()));
  closeBtn.addEventListener('click', closeChat);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = input.value.trim();
    if (!val) return;
    input.value = '';
    corusState.lastUserMsg = val;
    corusState.lastIntent = matchChatIntent(val);
    runCorusTransition('answer', 480);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) closeChat();
  });
}

/* ---- Mouse FX, Emblema 3D e Parallax de Scroll ---- */
function initMouseAnd3DEffects() {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  const glow = document.getElementById('cursor-glow');
  const dot = document.getElementById('cursor-dot');
  const cube = document.getElementById('emblem-3d-cube');
  const heroBg = document.querySelector('.hero-grid-bg');
  const igShell = document.getElementById('ig-qr-shell');

  let mx = window.innerWidth / 2;
  let my = window.innerHeight / 2;
  let rx = 12;
  let ry = -18;
  let scrollTilt = 0;

  if (!reduce && fine) {
    let curX = mx;
    let curY = my;
    let active = false;

    window.addEventListener('pointermove', (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (!active) {
        active = true;
        if (glow) glow.style.opacity = '1';
        if (dot) dot.style.opacity = '1';
      }
      if (glow) glow.style.transform = `translate3d(${mx - 210}px, ${my - 210}px, 0)`;

      const nx = (mx / window.innerWidth - 0.5) * 2;
      const ny = (my / window.innerHeight - 0.5) * 2;
      ry = nx * 26;
      rx = -ny * 20;
      if (cube) cube.style.transform = `rotateX(${rx + scrollTilt}deg) rotateY(${ry + scrollTilt * 0.65}deg)`;

      const target = e.target;
      const interactive = target && target.closest && target.closest('a, button, summary, input, textarea, [role="button"], .front-radio');
      if (dot) dot.classList.toggle('is-hover', Boolean(interactive));
    }, { passive: true });

    document.addEventListener('pointerleave', () => {
      active = false;
      if (glow) glow.style.opacity = '0';
      if (dot) dot.style.opacity = '0';
    });

    const tickDot = () => {
      curX += (mx - curX) * 0.22;
      curY += (my - curY) * 0.22;
      if (dot) {
        const half = dot.classList.contains('is-hover') ? 19 : 12;
        dot.style.transform = `translate3d(${curX - half}px, ${curY - half}px, 0)`;
      }
      requestAnimationFrame(tickDot);
    };
    requestAnimationFrame(tickDot);

    if (igShell) {
      igShell.addEventListener('pointermove', (e) => {
        const r = igShell.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        igShell.style.transform = `rotateX(${-py * 10}deg) rotateY(${px * 12}deg)`;
      });
      igShell.addEventListener('pointerleave', () => {
        igShell.style.transform = 'rotateX(0deg) rotateY(0deg)';
      });
    }
  }

  // Scroll-linked progress bar, sticky header state, subtle parallax, and 3D drift
  const bar = document.getElementById('scroll-progress');
  const header = document.getElementById('site-header');
  const filmFrame = document.getElementById('film-frame');
  const igShowcase = document.querySelector('.ig-qr-showcase');
  let ticking = false;
  const onScroll = () => {
    const sy = window.scrollY;
    const vh = window.innerHeight || 800;
    const h = document.documentElement.scrollHeight - vh;
    if (bar) bar.style.transform = `scaleX(${h > 0 ? Math.min(1, Math.max(0, sy / h)) : 0})`;
    if (header) header.classList.toggle('is-scrolled', sy > 12);
    if (!reduce) {
      scrollTilt = Math.min(35, sy * 0.045);
      if (cube) cube.style.transform = `rotateX(${rx + scrollTilt}deg) rotateY(${ry + scrollTilt * 0.65}deg)`;
      if (heroBg) heroBg.style.transform = `translate3d(0, ${Math.min(110, sy * 0.16)}px, 0) scale(${1 + Math.min(0.06, sy * 0.00008)})`;
      if (filmFrame) {
        const r = filmFrame.getBoundingClientRect();
        const prog = Math.max(-1, Math.min(1, (r.top + r.height * 0.5 - vh * 0.5) / vh));
        filmFrame.style.transform = `translate3d(0, ${prog * 22}px, 0) rotate(${prog * 1.1}deg)`;
      }
      if (igShowcase) {
        const r = igShowcase.getBoundingClientRect();
        const prog = Math.max(-1, Math.min(1, (r.top + r.height * 0.5 - vh * 0.5) / vh));
        igShowcase.style.transform = `translate3d(0, ${prog * -18}px, 0)`;
      }
    }
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  // Destaque ativo na barra superior conforme a seção visível
  const navLinks = [...document.querySelectorAll('.desktop-nav a[href^="#"]')];
  if (navLinks.length && 'IntersectionObserver' in window) {
    const linkMap = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting && linkMap.has(e.target.id)) {
          navLinks.forEach((a) => a.classList.remove('is-current'));
          linkMap.get(e.target.id).classList.add('is-current');
        }
      }
    }, { rootMargin: '-38% 0px -52% 0px', threshold: 0 });
    linkMap.forEach((_, id) => {
      const sec = document.getElementById(id);
      if (sec) spy.observe(sec);
    });
  }
}

function bindSpotlightCards() {
  document.querySelectorAll('.spotlight-card').forEach((card) => {
    if (card.dataset.spotBound) return;
    card.dataset.spotBound = '1';
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, { passive: true });
  });
}

let revealObserver = null;
let sectionSweepObserver = null;
function bindRevealElements() {
  const els = document.querySelectorAll('[data-reveal]');
  const secs = document.querySelectorAll('main .section');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-visible'));
    secs.forEach((s) => s.classList.add('is-inview'));
    return;
  }
  document.documentElement.classList.add('js-reveal');
  if (!revealObserver) {
    revealObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      }
    }, { rootMargin: '0px 0px -48px 0px', threshold: 0.08 });
  }
  els.forEach((el) => {
    const parent = el.parentElement;
    if (parent && (parent.matches('.reviews-grid, .fronts-ledger, .method-grid'))) {
      const idx = [...parent.children].indexOf(el);
      if (idx > 0) el.style.setProperty('--reveal-delay', `${Math.min(idx * 90, 360)}ms`);
    }
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 1.02) el.classList.add('is-visible');
    else revealObserver.observe(el);
  });
  if (!sectionSweepObserver) {
    sectionSweepObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-inview');
          sectionSweepObserver.unobserve(entry.target);
        }
      }
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.04 });
  }
  secs.forEach((s) => {
    if (s.getBoundingClientRect().top < window.innerHeight * 0.96) s.classList.add('is-inview');
    else sectionSweepObserver.observe(s);
  });
}

function initStudioClock() {
  const out = document.getElementById('studio-clock');
  const update = () => {
    if (out) {
      try {
        out.textContent = new Intl.DateTimeFormat('pt-BR', {
          timeZone: SITE_CONFIG.schedule.timeZone,
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date());
      } catch { /* noop */ }
    }
    updateOperationalStatus();
  };
  update();
  setInterval(update, 30000);
}

async function ensureSchedulerLoaded() {
  if (schedulerApi) return schedulerApi;
  const mod = await import('./scheduler.js');
  schedulerApi = mod.initScheduler({ getLang: () => currentLang, showToast, openEmailModal: openEmailModalFn });
  return schedulerApi;
}

function initLazyScheduler() {
  const section = document.getElementById('agendamento');
  if (!section) return;
  let preFront = null;
  try {
    preFront = sessionStorage.getItem('conditor.preselectFront.v1');
    if (preFront) sessionStorage.removeItem('conditor.preselectFront.v1');
  } catch { /* noop */ }
  if (preFront) {
    ensureSchedulerLoaded().then((api) => { if (api && api.selectFront) api.selectFront(preFront); });
  }
  if (window.location.hash === '#agendamento' && !preFront) { ensureSchedulerLoaded(); return; }
  let loaded = false;
  const load = () => { if (!loaded) { loaded = true; ensureSchedulerLoaded(); } };
  if ('requestIdleCallback' in window) window.requestIdleCallback(load, { timeout: 900 });
  else setTimeout(load, 250);
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { load(); io.disconnect(); }
    }, { rootMargin: '320px 0px' });
    io.observe(section);
  }
  document.querySelectorAll('[data-select-front]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const api = await ensureSchedulerLoaded();
      if (api) api.selectFront(btn.dataset.selectFront);
    });
  });
  document.querySelectorAll('a[href="#agendamento"]').forEach((a) => {
    a.addEventListener('click', load);
  });
}

function initBrandFilm() {
  const video = document.getElementById('conditor-film');
  const frame = document.getElementById('film-frame');
  const statusText = document.getElementById('film-status-text');
  if (!video) return;

  let pausedByVideo = false;

  const setFilmStatus = (playing) => {
    if (frame) frame.classList.toggle('is-playing', playing);
    if (statusText) {
      statusText.setAttribute('data-i18n', playing ? 'film.statusPlaying' : 'film.statusReady');
      const d = I18N[currentLang] && I18N[currentLang].film;
      if (d) statusText.textContent = playing ? d.statusPlaying : d.statusReady;
    }
  };

  video.addEventListener('play', () => {
    setFilmStatus(true);
    if (!pausedByVideo && audioApi.pauseForVideo()) pausedByVideo = true;
  });

  const resumeIfNeeded = () => {
    setFilmStatus(false);
    if (pausedByVideo) {
      pausedByVideo = false;
      audioApi.resumeAfterVideo();
    }
  };

  video.addEventListener('pause', resumeIfNeeded);
  video.addEventListener('ended', resumeIfNeeded);
}

document.addEventListener('DOMContentLoaded', () => {
  initBootLoader([
    { p: 36, t: 'INIT // CONDITOR.CORE', d: 80 },
    { p: 72, t: 'MOD // WEB · HW · DIGITAL', d: 340 },
    { p: 100, t: 'SYS // READY', d: 680 },
  ], 940);

  currentLang = getInitialLang();
  applyTheme(getInitialTheme(), false);
  applyLanguage(currentLang, false);

  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) themeBtn.addEventListener('click', () => {
    runViewTransition(() => applyTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light', true));
  });
  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) langBtn.addEventListener('click', () => {
    runViewTransition(() => applyLanguage(currentLang === 'pt-BR' ? 'en-US' : 'pt-BR', true));
  });

  watchCrossTabPreferences({
    onTheme: (nextTheme) => applyTheme(nextTheme, false),
    onLang: (nextLang) => applyLanguage(nextLang, false),
  });

  document.querySelectorAll('[data-schematic-tab]').forEach((tab) => {
    tab.addEventListener('click', () => updateHeroSchematic(tab.dataset.schematicTab));
  });
  document.querySelectorAll('[data-schematic-node]').forEach((node) => {
    node.addEventListener('click', () => updateHeroSchematic(node.dataset.schematicNode));
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); updateHeroSchematic(node.dataset.schematicNode); }
    });
  });

  initFrontFilters();
  bindTablistKeyboard(document);
  initMobileDrawer();
  audioApi = initAmbientAudio({ getLang: () => currentLang, bootDurationMs: 940 });
  initBrandFilm();
  initInstallPwa({ getLang: () => currentLang });
  const emailApi = initEmailModal({ getLang: () => currentLang });
  openEmailModalFn = emailApi.openModal;
  backToTopApi = initBackToTop({ getLang: () => currentLang });
  initQuickChat();
  initMouseAnd3DEffects();
  bindSpotlightCards();
  bindRevealElements();
  initStudioClock();
  initLazyScheduler();
  registerServiceWorker();
});
