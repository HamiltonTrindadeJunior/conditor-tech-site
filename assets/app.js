/**
 * Conditor Tecnologia — Controlador Principal da Interface (v2)
 * ----------------------------------------------------------------------------
 * - Tema Dark-first / Light com View Transitions API e localStorage seguro
 * - Troca instantânea de idioma (pt-BR <-> en-US) preservando estado
 * - Botão de música ambiente em loop (preload none, carrega sob demanda)
 * - Botão de adicionar aplicativo (PWA beforeinstallprompt + guia iOS/Android)
 * - Chat flutuante "Guia rápido" local (sem API externa)
 * - Efeito sutil no mouse (spotlight + retículo) e spotlight nos cards
 * - Efeito de rolagem (Scroll Reveal + parallax no grid + barra de progresso)
 * - Emblema 3D "Arco de Forja" respondendo ao mouse e ao scroll
 * - QR Code local do Instagram na seção temática
 * - Renderização dinâmica de pills, reviews, destaques e relógio local
 */

import { SITE_CONFIG, I18N } from './data.js';
import { renderQRSvgElement } from './qrcode.js';

const THEME_KEY = 'conditor.theme.v1';
const LANG_KEY = 'conditor.lang.v1';

let currentLang = 'pt-BR';
let schedulerApi = null;
let deferredInstallPrompt = null;
let audioEl = null;
let audioPlaying = false;
let chatHistory = [];

function readStorage(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function writeStorage(key, value) {
  try { localStorage.setItem(key, value); } catch { /* noop */ }
}

function lookupKey(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && Object.prototype.hasOwnProperty.call(acc, part) ? acc[part] : undefined), obj);
}

function getInitialTheme() {
  const saved = readStorage(THEME_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) return 'light';
  return 'dark';
}

function getInitialLang() {
  const saved = readStorage(LANG_KEY);
  return saved === 'en-US' ? 'en-US' : 'pt-BR';
}

function showToast(message, type = 'info') {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const text = document.createElement('span');
  text.textContent = message;

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast-close';
  close.setAttribute('aria-label', I18N[currentLang].a11y.toastClose);
  close.textContent = '×';
  close.addEventListener('click', () => toast.remove());

  toast.append(text, close);
  region.appendChild(toast);
  setTimeout(() => { if (toast.parentNode) toast.remove(); }, 5500);
}

function runViewTransition(fn) {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && typeof document.startViewTransition === 'function') {
    try {
      const t = document.startViewTransition(fn);
      if (t && t.finished) t.finished.catch(() => {});
      return;
    } catch { /* fallback */ }
  }
  fn();
}

function applyTheme(theme) {
  const safe = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', safe);
  writeStorage(THEME_KEY, safe);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', safe === 'light' ? '#F4F5F7' : '#0B0D10');
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    const a11y = I18N[currentLang].a11y;
    btn.setAttribute('aria-label', safe === 'light' ? a11y.themeToDark : a11y.themeToLight);
    btn.setAttribute('aria-pressed', String(safe === 'light'));
    const label = btn.querySelector('.toggle-label');
    if (label) label.textContent = safe === 'light' ? 'LIGHT' : 'DARK';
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
}

function applyLanguage(lang) {
  currentLang = lang === 'en-US' ? 'en-US' : 'pt-BR';
  const d = I18N[currentLang];
  document.documentElement.lang = currentLang;
  writeStorage(LANG_KEY, currentLang);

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

  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) {
    langBtn.textContent = currentLang === 'pt-BR' ? 'EN' : 'PT';
    langBtn.setAttribute('aria-label', d.a11y.langSwitch);
  }

  applyTheme(document.documentElement.getAttribute('data-theme') || 'dark');
  updateAudioBtn();
  renderHeroTags();
  renderFrontDeliverablesAndPills();
  renderFounderFacts();
  renderReviews();
  renderInstagramQr();
  updateHeroSchematic(activeSchematic);
  renderChatChips();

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
    document.body.classList.add('no-scroll');
    const first = drawer.querySelector(focusableSel);
    if (first) first.focus();
  }

  function closeDrawer() {
    if (openRaf) { cancelAnimationFrame(openRaf); openRaf = 0; }
    drawer.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    openBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('no-scroll');
    setTimeout(() => {
      if (!drawer.classList.contains('is-open')) {
        drawer.hidden = true;
        backdrop.hidden = true;
      }
    }, 180);
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  openBtn.addEventListener('click', openDrawer);
  closeBtn.addEventListener('click', closeDrawer);
  backdrop.addEventListener('click', closeDrawer);
  drawer.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeDrawer));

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

/* ---- Música Ambiente Gapless (Web Audio API + autoplay 10% + slider sincronizado) ---- */
const AUDIO_STATE_KEY = 'conditor.audio.v1';
let audioCtx = null;
let audioGain = null;
let audioBuffer = null;
let audioSource = null;
let audioLoading = null;
let audioVolume = SITE_CONFIG.audio.defaultVolume; // 0.10 (10% na primeira entrada)
let userExplicitlyPaused = false;
let popoverTimer = null;

function readAudioState() {
  const defaultPct = Math.round(SITE_CONFIG.audio.defaultVolume * 100);
  try {
    const raw = sessionStorage.getItem(AUDIO_STATE_KEY);
    if (!raw) return { enabled: true, volume: defaultPct };
    const parsed = JSON.parse(raw);
    const vol = Number.isFinite(Number(parsed.volume))
      ? Math.max(0, Math.min(100, Math.round(Number(parsed.volume))))
      : defaultPct;
    return { enabled: parsed.enabled !== false, volume: vol };
  } catch {
    return { enabled: true, volume: defaultPct };
  }
}

function saveAudioState(enabled, volumePct = Math.round(audioVolume * 100)) {
  try {
    const vol = Math.max(0, Math.min(100, Math.round(Number(volumePct) || 0)));
    sessionStorage.setItem(AUDIO_STATE_KEY, JSON.stringify({ enabled: Boolean(enabled), volume: vol }));
  } catch { /* noop */ }
}

function updateAudioBtn() {
  const btn = document.getElementById('audio-toggle');
  if (!btn) return;
  btn.classList.toggle('is-playing', audioPlaying);
  btn.setAttribute('aria-pressed', String(audioPlaying));
  btn.setAttribute('aria-label', audioPlaying ? I18N[currentLang].a11y.audioPause : I18N[currentLang].a11y.audioPlay);
}

function hideVolumePopover() {
  if (popoverTimer) { clearTimeout(popoverTimer); popoverTimer = null; }
  const pop = document.getElementById('volume-popover');
  if (!pop) return;
  pop.classList.remove('is-visible', 'is-dimmed');
  pop.setAttribute('aria-hidden', 'true');
}

function showVolumePopover(delayMs = 2000) {
  const pop = document.getElementById('volume-popover');
  if (!pop) return;
  if (!audioPlaying || userExplicitlyPaused) {
    hideVolumePopover();
    return;
  }
  pop.classList.add('is-visible');
  pop.classList.remove('is-dimmed');
  pop.setAttribute('aria-hidden', 'false');
  scheduleVolumeFade(delayMs);
}

function scheduleVolumeFade(delayMs = 2000) {
  if (popoverTimer) clearTimeout(popoverTimer);
  if (!audioPlaying || userExplicitlyPaused) {
    hideVolumePopover();
    return;
  }
  popoverTimer = setTimeout(() => {
    const pop = document.getElementById('volume-popover');
    if (!pop) return;
    if (!audioPlaying || userExplicitlyPaused) {
      hideVolumePopover();
      return;
    }
    pop.classList.remove('is-visible');
    pop.classList.add('is-dimmed');
    pop.setAttribute('aria-hidden', 'false');
  }, delayMs);
}

function setMusicVolume(pct, persist = false) {
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  audioVolume = clamped / 100;
  const rounded = Math.round(clamped);
  const pctOut = document.getElementById('volume-pct');
  const slider = document.getElementById('volume-slider');
  if (pctOut) pctOut.textContent = `${rounded}%`;
  if (slider) {
    if (Number(slider.value) !== rounded) slider.value = String(rounded);
    slider.style.setProperty('--vol-pct', `${rounded}%`);
  }
  if (audioGain && audioCtx) {
    const now = audioCtx.currentTime;
    audioGain.gain.cancelScheduledValues(now);
    audioGain.gain.setTargetAtTime(audioVolume, now, 0.015);
  }
  if (audioEl) {
    audioEl.volume = audioVolume;
  }
  if (persist) saveAudioState(!userExplicitlyPaused, rounded);
}

function applyCircularCrossfade(buffer, crossfadeSec = 0.14) {
  const sr = buffer.sampleRate;
  const xf = Math.min(Math.floor(crossfadeSec * sr), Math.floor(buffer.length / 8));
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const data = buffer.getChannelData(ch);
    const len = data.length;
    const headCopy = new Float32Array(xf);
    for (let i = 0; i < xf; i++) headCopy[i] = data[i];
    // Equal-power seamless blend at loop boundary (tail -> head)
    for (let i = 0; i < xf; i++) {
      const t = i / xf;
      const gHead = Math.sin(t * Math.PI * 0.5);
      const gTail = Math.cos(t * Math.PI * 0.5);
      data[i] = headCopy[i] * gHead + data[len - xf + i] * gTail;
    }
  }
  return buffer;
}

async function ensureGaplessBuffer() {
  if (audioBuffer) return audioBuffer;
  if (audioLoading) return audioLoading;
  audioLoading = (async () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) {
      audioCtx = new AC();
      audioGain = audioCtx.createGain();
      audioGain.gain.value = audioVolume;
      audioGain.connect(audioCtx.destination);
    }
    const resp = await fetch(SITE_CONFIG.audio.src);
    if (!resp.ok) return null;
    const arr = await resp.arrayBuffer();
    const decoded = await audioCtx.decodeAudioData(arr);
    // Trim leading/trailing encoder silence padding before looping
    const d0 = decoded.getChannelData(0);
    let startIdx = 0;
    let endIdx = d0.length - 1;
    while (startIdx < d0.length - 1 && Math.abs(d0[startIdx]) < 0.002) startIdx++;
    while (endIdx > startIdx + 1024 && Math.abs(d0[endIdx]) < 0.002) endIdx--;
    const trimLen = Math.max(1024, endIdx - startIdx + 1);
    const trimmed = audioCtx.createBuffer(decoded.numberOfChannels, trimLen, decoded.sampleRate);
    for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
      trimmed.getChannelData(ch).set(decoded.getChannelData(ch).subarray(startIdx, endIdx + 1));
    }
    audioBuffer = applyCircularCrossfade(trimmed, 0.14);
    return audioBuffer;
  })().catch(() => null).finally(() => { audioLoading = null; });
  return audioLoading;
}

async function startAmbientPlayback() {
  if (audioPlaying) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) {
    const buf = await ensureGaplessBuffer();
    if (buf && audioCtx && audioGain) {
      try {
        if (audioCtx.state === 'suspended') await audioCtx.resume();
        if (audioCtx.state !== 'running') return false;
        if (audioSource) {
          try { audioSource.stop(); } catch { /* noop */ }
          audioSource.disconnect();
        }
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(audioGain);
        audioGain.gain.setValueAtTime(audioVolume, audioCtx.currentTime);
        src.start(0);
        audioSource = src;
        audioPlaying = true;
        updateAudioBtn();
        return true;
      } catch {
        return false;
      }
    }
  }
  // Fallback HTMLAudio caso Web Audio não esteja disponível
  try {
    if (!audioEl) {
      audioEl = new Audio(SITE_CONFIG.audio.src);
      audioEl.loop = true;
      audioEl.preload = 'auto';
    }
    audioEl.volume = audioVolume;
    await audioEl.play();
    audioPlaying = true;
    updateAudioBtn();
    return true;
  } catch {
    audioPlaying = false;
    updateAudioBtn();
    return false;
  }
}

function pauseAmbientPlayback() {
  if (audioSource) {
    try { audioSource.stop(); } catch { /* noop */ }
    audioSource.disconnect();
    audioSource = null;
  }
  if (audioEl) {
    try { audioEl.pause(); } catch { /* noop */ }
  }
  audioPlaying = false;
  updateAudioBtn();
}

function initAudioToggle() {
  const btn = document.getElementById('audio-toggle');
  const wrap = document.getElementById('audio-control');
  const pop = document.getElementById('volume-popover');
  const slider = document.getElementById('volume-slider');
  if (!btn) return;

  const saved = readAudioState();
  userExplicitlyPaused = !saved.enabled;
  setMusicVolume(saved.volume, false);
  hideVolumePopover();

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bootOffset = document.getElementById('boot-loader') && !reducedMotion ? 940 : 0;

  btn.addEventListener('click', async () => {
    if (audioPlaying) {
      userExplicitlyPaused = true;
      pauseAmbientPlayback();
      saveAudioState(false);
      hideVolumePopover();
    } else {
      userExplicitlyPaused = false;
      saveAudioState(true);
      const ok = await startAmbientPlayback();
      if (ok) showVolumePopover(2000);
      else hideVolumePopover();
    }
  });

  if (slider) {
    const onSliderAdjust = () => {
      setMusicVolume(slider.value, true);
      if (audioPlaying && !userExplicitlyPaused) showVolumePopover(2000);
    };
    slider.addEventListener('input', onSliderAdjust);
    slider.addEventListener('change', onSliderAdjust);
    slider.addEventListener('pointerdown', () => {
      if (!audioPlaying || userExplicitlyPaused) return;
      if (popoverTimer) clearTimeout(popoverTimer);
      if (pop) { pop.classList.add('is-visible'); pop.classList.remove('is-dimmed'); }
    });
    slider.addEventListener('pointerup', () => {
      if (audioPlaying && !userExplicitlyPaused) scheduleVolumeFade(2000);
    });
    slider.addEventListener('focus', () => {
      if (!audioPlaying || userExplicitlyPaused) return;
      if (popoverTimer) clearTimeout(popoverTimer);
      if (pop) { pop.classList.add('is-visible'); pop.classList.remove('is-dimmed'); }
    });
    slider.addEventListener('blur', () => {
      if (audioPlaying && !userExplicitlyPaused) scheduleVolumeFade(2000);
    });
  }

  if (wrap && pop) {
    wrap.addEventListener('pointerenter', () => {
      if (!audioPlaying || userExplicitlyPaused) return;
      if (popoverTimer) clearTimeout(popoverTimer);
      pop.classList.add('is-visible');
      pop.classList.remove('is-dimmed');
    });
    wrap.addEventListener('pointerleave', () => {
      if (audioPlaying && !userExplicitlyPaused) scheduleVolumeFade(2000);
    });
  }

  const tryAutoStart = (initialDelayMs = 2000) => {
    if (userExplicitlyPaused) {
      pauseAmbientPlayback();
      hideVolumePopover();
      return;
    }
    startAmbientPlayback().then((started) => {
      if (started && !userExplicitlyPaused) {
        showVolumePopover(initialDelayMs);
        return;
      }
      if (userExplicitlyPaused) { hideVolumePopover(); return; }
      const unlock = async (e) => {
        if (userExplicitlyPaused) { cleanup(); return; }
        if (btn.contains(e.target)) { cleanup(); return; }
        const ok = await startAmbientPlayback();
        if (ok && !userExplicitlyPaused) {
          showVolumePopover(2000);
          cleanup();
        } else if (userExplicitlyPaused) {
          cleanup();
        }
      };
      const cleanup = () => {
        document.removeEventListener('pointerdown', unlock, true);
        document.removeEventListener('keydown', unlock, true);
        document.removeEventListener('touchstart', unlock, true);
      };
      document.addEventListener('pointerdown', unlock, true);
      document.addEventListener('keydown', unlock, true);
      document.addEventListener('touchstart', unlock, true);
    });
  };

  tryAutoStart(bootOffset + 2000);

  // Sincroniza estado ao voltar pelo histórico (bfcache)
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    const latest = readAudioState();
    userExplicitlyPaused = !latest.enabled;
    setMusicVolume(latest.volume, false);
    if (userExplicitlyPaused) {
      pauseAmbientPlayback();
      hideVolumePopover();
    } else if (audioPlaying) {
      showVolumePopover(2000);
    } else {
      tryAutoStart(2000);
    }
  });
}

/* ---- Botão Instalar App (PWA) ---- */
function initInstallPwa() {
  const btnHeader = document.getElementById('install-app-btn');
  const btnDrawer = document.getElementById('install-app-drawer');
  const modal = document.getElementById('install-modal-backdrop');
  const btnNative = document.getElementById('install-native-btn');
  const btnClose = document.getElementById('install-modal-close');

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (btnNative) btnNative.hidden = false;
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    if (modal) modal.hidden = true;
    showToast(I18N[currentLang].install.installedToast, 'ok');
  });

  function openModal() {
    if (!modal) return;
    if (btnNative) btnNative.hidden = !deferredInstallPrompt;
    modal.hidden = false;
    if (btnClose) btnClose.focus();
  }

  function closeModal() {
    if (modal) modal.hidden = true;
  }

  async function triggerInstall() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      try { await deferredInstallPrompt.userChoice; } catch { /* noop */ }
      deferredInstallPrompt = null;
      if (btnNative) btnNative.hidden = true;
      return;
    }
    openModal();
  }

  if (btnHeader) btnHeader.addEventListener('click', triggerInstall);
  if (btnDrawer) btnDrawer.addEventListener('click', triggerInstall);
  if (btnNative) btnNative.addEventListener('click', async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt = null;
      closeModal();
    } else {
      showToast(I18N[currentLang].install.alreadyToast, 'info');
    }
  });
  if (btnClose) btnClose.addEventListener('click', closeModal);
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hidden) closeModal();
  });
}

/* ---- Chat Flutuante: Guia Rápido ---- */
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

/* ---- Corus: Guia Rápido & Triagem Contextutal (100% Front-end) ---- */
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

function isWithinBusinessHours() {
  const cfg = SITE_CONFIG.corus.businessHours;
  const holidays = (SITE_CONFIG.schedule && SITE_CONFIG.schedule.holidays) || {};
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: cfg.timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hour12: false,
      weekday: 'short',
    }).formatToParts(now);
    const get = (t) => (parts.find((p) => p.type === t) || {}).value || '';
    const dateKey = `${get('year')}-${get('month')}-${get('day')}`;
    if (holidays[dateKey]) return false;
    const wkMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const dow = wkMap[get('weekday')];
    const hour = Number(get('hour')) % 24;
    return cfg.openDays.includes(dow) && hour >= cfg.startHour && hour < cfg.endHour;
  } catch {
    return true;
  }
}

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

function makeEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (typeof text === 'string') el.textContent = text;
  return el;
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

  // Efeito de rolagem (barra de progresso + header + parallax + tilt 3D + sweep de seção)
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
  if (!out) return;
  const update = () => {
    try {
      out.textContent = new Intl.DateTimeFormat('pt-BR', {
        timeZone: SITE_CONFIG.schedule.timeZone,
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date());
    } catch { /* noop */ }
  };
  update();
  setInterval(update, 30000);
}

let openEmailModalFn = null;

function initEmailModal() {
  const modal = document.getElementById('email-modal-backdrop');
  const closeBtn = document.getElementById('email-modal-close');
  const gmailBtn = document.getElementById('email-opt-gmail');
  const outlookBtn = document.getElementById('email-opt-outlook');
  const mailtoBtn = document.getElementById('email-opt-mailto');
  const copyBtn = document.getElementById('email-opt-copy');
  if (!modal) return;

  let lastTrigger = null;

  const openModal = ({ subject, body = '', triggerEl = null } = {}) => {
    const email = SITE_CONFIG.channels.email;
    const d = I18N[currentLang].emailModal;
    const subj = subject || d.defaultSubject;
    const bodyParam = body ? `&body=${encodeURIComponent(body)}` : '';
    if (gmailBtn) gmailBtn.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(subj)}${bodyParam}`;
    if (outlookBtn) outlookBtn.href = `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(email)}&subject=${encodeURIComponent(subj)}${bodyParam}`;
    if (mailtoBtn) mailtoBtn.href = `mailto:${email}?subject=${encodeURIComponent(subj)}${bodyParam}`;
    lastTrigger = triggerEl || document.activeElement;
    modal.hidden = false;
    if (closeBtn) closeBtn.focus();
  };
  openEmailModalFn = openModal;

  const closeModal = () => {
    if (modal.hidden) return;
    modal.hidden = true;
    if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
  };

  const copyFallback = (text) => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  };

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const email = SITE_CONFIG.channels.email;
      const d = I18N[currentLang].emailModal;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(email);
          showToast(d.copiedToast, 'ok');
          return;
        }
        throw new Error('clipboard unavailable');
      } catch {
        if (copyFallback(email)) showToast(d.copiedToast, 'ok');
        else showToast(d.copyFallbackToast, 'info');
      }
    });
  }

  if (gmailBtn) gmailBtn.addEventListener('click', () => setTimeout(closeModal, 60));
  if (outlookBtn) outlookBtn.addEventListener('click', () => setTimeout(closeModal, 60));
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  document.querySelectorAll('a[data-email-trigger]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      openModal({ triggerEl: link });
    });
  });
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

function registerServiceWorker() {
  if (!SITE_CONFIG.flags.enablePwa || !('serviceWorker' in navigator)) return;
  if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}

function initBootLoader() {
  const loader = document.getElementById('boot-loader');
  const fill = document.getElementById('boot-bar-fill');
  const status = document.getElementById('boot-status-text');
  const pct = document.getElementById('boot-pct');
  if (!loader) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    loader.classList.add('is-done');
    return;
  }
  const steps = [
    { p: 36, t: 'INIT // CONDITOR.CORE', d: 80 },
    { p: 72, t: 'MOD // WEB · HW · DIGITAL', d: 340 },
    { p: 100, t: 'SYS // READY', d: 680 },
  ];
  for (const s of steps) {
    setTimeout(() => {
      if (fill) fill.style.width = `${s.p}%`;
      if (status) status.textContent = s.t;
      if (pct) pct.textContent = `${s.p}%`;
    }, s.d);
  }
  setTimeout(() => loader.classList.add('is-done'), 940);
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
    if (audioPlaying && !userExplicitlyPaused) {
      pausedByVideo = true;
      pauseAmbientPlayback();
      hideVolumePopover();
    }
  });

  const resumeIfNeeded = () => {
    setFilmStatus(false);
    if (pausedByVideo && !userExplicitlyPaused) {
      pausedByVideo = false;
      startAmbientPlayback().then((ok) => {
        if (ok && !userExplicitlyPaused) showVolumePopover(2000);
      });
    } else {
      pausedByVideo = false;
    }
  };

  video.addEventListener('pause', resumeIfNeeded);
  video.addEventListener('ended', resumeIfNeeded);
}

document.addEventListener('DOMContentLoaded', () => {
  initBootLoader();
  currentLang = getInitialLang();
  applyTheme(getInitialTheme());
  applyLanguage(currentLang);

  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) themeBtn.addEventListener('click', () => {
    runViewTransition(() => applyTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light'));
  });
  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) langBtn.addEventListener('click', () => {
    runViewTransition(() => applyLanguage(currentLang === 'pt-BR' ? 'en-US' : 'pt-BR'));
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
  initMobileDrawer();
  initAudioToggle();
  initBrandFilm();
  initInstallPwa();
  initEmailModal();
  initQuickChat();
  initMouseAnd3DEffects();
  bindSpotlightCards();
  bindRevealElements();
  initStudioClock();
  initLazyScheduler();
  registerServiceWorker();
});
