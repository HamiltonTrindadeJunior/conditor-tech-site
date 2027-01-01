/**
 * Conditor Tecnologia — shared UI & platform utilities.
 *
 * Centralizes theme/color-scheme synchronization, cross-tab preference syncing,
 * gapless Web Audio ambient playback, business-hours detection, accessible
 * modals (Email & PWA Install), boot loader, back-to-top control, and SW setup
 * across index.html and servicos.html.
 */

import { SITE_CONFIG, I18N } from './data.js';

export const THEME_KEY = 'conditor.theme.v1';
export const LANG_KEY = 'conditor.lang.v1';
export const AUDIO_STATE_KEY = 'conditor.audio.v1';

export function readStorage(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function writeStorage(key, value) {
  try { localStorage.setItem(key, value); } catch { /* noop */ }
}

export function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

export function getInitialTheme() {
  const saved = readStorage(THEME_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) return 'light';
  return 'dark';
}

export function getInitialLang() {
  return readStorage(LANG_KEY) === 'en-US' ? 'en-US' : 'pt-BR';
}

export function makeEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

export function runViewTransition(fn) {
  if (!prefersReducedMotion() && typeof document.startViewTransition === 'function') {
    try {
      const t = document.startViewTransition(fn);
      if (t && t.finished) t.finished.catch(() => {});
      return;
    } catch { /* fallback below */ }
  }
  fn();
}

/**
 * Applies theme attribute, keeps <meta name="theme-color"> and
 * <meta name="color-scheme"> aligned with the active palette, and syncs
 * the header toggle button state.
 */
export function applyThemeToDocument(theme, { persist = true, lang = 'pt-BR' } = {}) {
  const safe = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', safe);
  if (persist) writeStorage(THEME_KEY, safe);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', safe === 'light' ? '#F4F5F7' : '#0B0D10');

  // Lock native browser widgets (scrollbars, range inputs, video controls) to the chosen scheme
  const metaScheme = document.querySelector('meta[name="color-scheme"]');
  if (metaScheme) metaScheme.setAttribute('content', safe);

  const btn = document.getElementById('theme-toggle');
  if (btn) {
    const a11y = I18N[lang] && I18N[lang].a11y;
    if (a11y) btn.setAttribute('aria-label', safe === 'light' ? a11y.themeToDark : a11y.themeToLight);
    btn.setAttribute('aria-pressed', String(safe === 'light'));
    const label = btn.querySelector('.toggle-label');
    if (label) label.textContent = safe === 'light' ? 'LIGHT' : 'DARK';
  }
  return safe;
}

/**
 * Keeps theme and language aligned when changed in another open Conditor tab.
 */
export function watchCrossTabPreferences({ onTheme, onLang }) {
  window.addEventListener('storage', (e) => {
    if (e.key === THEME_KEY && (e.newValue === 'dark' || e.newValue === 'light') && typeof onTheme === 'function') {
      onTheme(e.newValue);
    }
    if (e.key === LANG_KEY && (e.newValue === 'pt-BR' || e.newValue === 'en-US') && typeof onLang === 'function') {
      onLang(e.newValue);
    }
  });
}

export async function copyTextWithFallback(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fall through to textarea fallback */ }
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
}

export function showToast(message, type = 'info', lang = 'pt-BR') {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const text = makeEl('span', '', message);
  const close = makeEl('button', 'toast-close', '×');
  close.type = 'button';
  const closeLbl = (I18N[lang] && I18N[lang].a11y && I18N[lang].a11y.toastClose) || 'Fechar';
  close.setAttribute('aria-label', closeLbl);
  close.addEventListener('click', () => toast.remove());

  toast.append(text, close);
  region.appendChild(toast);
  setTimeout(() => { if (toast.parentNode) toast.remove(); }, 5500);
}

/**
 * Evaluates whether Conditor is currently within São Paulo business hours
 * (Mon–Fri, 08:00–18:00, excluding configured SP/national holidays).
 */
export function isWithinBusinessHours() {
  const cfg = SITE_CONFIG.corus.businessHours;
  const holidays = (SITE_CONFIG.schedule && SITE_CONFIG.schedule.holidays) || {};
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: cfg.timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hour12: false,
      weekday: 'short',
    }).formatToParts(new Date());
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

export function initBootLoader(steps, dismissMs = 940) {
  const loader = document.getElementById('boot-loader');
  const fill = document.getElementById('boot-bar-fill');
  const status = document.getElementById('boot-status-text');
  const pct = document.getElementById('boot-pct');
  if (!loader) return;
  if (prefersReducedMotion()) {
    loader.classList.add('is-done');
    return;
  }
  for (const s of steps) {
    setTimeout(() => {
      if (fill) fill.style.width = `${s.p}%`;
      if (status) status.textContent = s.t;
      if (pct) pct.textContent = `${s.p}%`;
    }, s.d);
  }
  setTimeout(() => loader.classList.add('is-done'), dismissMs);
}

/* ---- Gapless Web Audio ambient loop synced across pages via sessionStorage ---- */

function readAudioState() {
  const defaultPct = Math.round(SITE_CONFIG.audio.defaultVolume * 100);
  try {
    const raw = sessionStorage.getItem(AUDIO_STATE_KEY);
    if (!raw) return { enabled: true, volume: defaultPct };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { enabled: true, volume: defaultPct };
    const vol = Number.isFinite(Number(parsed.volume))
      ? Math.max(0, Math.min(100, Math.round(Number(parsed.volume))))
      : defaultPct;
    return { enabled: parsed.enabled !== false, volume: vol };
  } catch {
    return { enabled: true, volume: defaultPct };
  }
}

function saveAudioState(enabled, volumePct) {
  try {
    const vol = Math.max(0, Math.min(100, Math.round(Number(volumePct) || 0)));
    sessionStorage.setItem(AUDIO_STATE_KEY, JSON.stringify({ enabled: Boolean(enabled), volume: vol }));
  } catch { /* noop */ }
}

function applyCircularCrossfade(buffer, crossfadeSec = 0.14) {
  const xf = Math.min(Math.floor(crossfadeSec * buffer.sampleRate), Math.floor(buffer.length / 8));
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const data = buffer.getChannelData(ch);
    const len = data.length;
    const headCopy = new Float32Array(xf);
    for (let i = 0; i < xf; i++) headCopy[i] = data[i];
    // Equal-power seamless blend across the loop splice (tail -> head)
    for (let i = 0; i < xf; i++) {
      const t = i / xf;
      data[i] = headCopy[i] * Math.sin(t * Math.PI * 0.5) + data[len - xf + i] * Math.cos(t * Math.PI * 0.5);
    }
  }
  return buffer;
}

export function initAmbientAudio({ getLang, bootDurationMs = 0 }) {
  const btn = document.getElementById('audio-toggle');
  const wrap = document.getElementById('audio-control');
  const pop = document.getElementById('volume-popover');
  const slider = document.getElementById('volume-slider');
  const pctOut = document.getElementById('volume-pct');

  const noopApi = {
    updateButtonLabel: () => {},
    pauseForVideo: () => false,
    resumeAfterVideo: () => {},
    isPlaying: () => false,
  };
  if (!btn) return noopApi;

  let audioCtx = null;
  let audioGain = null;
  let audioBuffer = null;
  let audioSource = null;
  let audioLoading = null;
  let audioEl = null;
  let playing = false;
  let audioVolume = SITE_CONFIG.audio.defaultVolume;
  let pausedByUser = false;
  let popoverTimer = null;

  const updateButtonLabel = () => {
    const lang = getLang();
    const a11y = I18N[lang] && I18N[lang].a11y;
    btn.classList.toggle('is-playing', playing);
    btn.setAttribute('aria-pressed', String(playing));
    if (a11y) btn.setAttribute('aria-label', playing ? a11y.audioPause : a11y.audioPlay);
  };

  const hidePopover = () => {
    if (popoverTimer) { clearTimeout(popoverTimer); popoverTimer = null; }
    if (!pop) return;
    pop.classList.remove('is-visible', 'is-dimmed');
    pop.setAttribute('aria-hidden', 'true');
  };

  const scheduleFade = (delayMs = 2000) => {
    if (popoverTimer) clearTimeout(popoverTimer);
    if (!playing || pausedByUser) { hidePopover(); return; }
    popoverTimer = setTimeout(() => {
      if (!pop) return;
      if (!playing || pausedByUser) { hidePopover(); return; }
      pop.classList.remove('is-visible');
      pop.classList.add('is-dimmed');
      pop.setAttribute('aria-hidden', 'false');
    }, delayMs);
  };

  const showPopover = (delayMs = 2000) => {
    if (!pop) return;
    if (!playing || pausedByUser) { hidePopover(); return; }
    pop.classList.add('is-visible');
    pop.classList.remove('is-dimmed');
    pop.setAttribute('aria-hidden', 'false');
    scheduleFade(delayMs);
  };

  const setVolume = (pct, persist = false) => {
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    const rounded = Math.round(clamped);
    audioVolume = clamped / 100;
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
    if (audioEl) audioEl.volume = audioVolume;
    if (persist) saveAudioState(!pausedByUser, rounded);
  };

  const ensureGaplessBuffer = async () => {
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
      const decoded = await audioCtx.decodeAudioData(await resp.arrayBuffer());
      // Trim leading/trailing encoder padding before crossfading the loop seam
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
  };

  const startPlayback = async () => {
    if (playing) return true;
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
          playing = true;
          updateButtonLabel();
          return true;
        } catch {
          return false;
        }
      }
    }
    // HTMLAudio fallback when Web Audio API is unavailable
    try {
      if (!audioEl) {
        audioEl = new Audio(SITE_CONFIG.audio.src);
        audioEl.loop = true;
        audioEl.preload = 'auto';
      }
      audioEl.volume = audioVolume;
      await audioEl.play();
      playing = true;
      updateButtonLabel();
      return true;
    } catch {
      playing = false;
      updateButtonLabel();
      return false;
    }
  };

  const pausePlayback = () => {
    if (audioSource) {
      try { audioSource.stop(); } catch { /* noop */ }
      audioSource.disconnect();
      audioSource = null;
    }
    if (audioEl) {
      try { audioEl.pause(); } catch { /* noop */ }
    }
    playing = false;
    updateButtonLabel();
  };

  const saved = readAudioState();
  pausedByUser = !saved.enabled;
  setVolume(saved.volume, false);
  hidePopover();
  updateButtonLabel();

  const bootOffset = document.getElementById('boot-loader') && !prefersReducedMotion() ? bootDurationMs : 0;

  btn.addEventListener('click', async () => {
    if (playing) {
      pausedByUser = true;
      pausePlayback();
      saveAudioState(false, Math.round(audioVolume * 100));
      hidePopover();
    } else {
      pausedByUser = false;
      saveAudioState(true, Math.round(audioVolume * 100));
      const ok = await startPlayback();
      if (ok) showPopover(2000);
      else hidePopover();
    }
  });

  if (slider) {
    const keepVisible = () => {
      if (!playing || pausedByUser) return;
      if (popoverTimer) clearTimeout(popoverTimer);
      if (pop) { pop.classList.add('is-visible'); pop.classList.remove('is-dimmed'); }
    };
    const onAdjust = () => {
      setVolume(slider.value, true);
      if (playing && !pausedByUser) showPopover(2000);
    };
    slider.addEventListener('input', onAdjust);
    slider.addEventListener('change', onAdjust);
    slider.addEventListener('pointerdown', keepVisible);
    slider.addEventListener('focus', keepVisible);
    slider.addEventListener('pointerup', () => { if (playing && !pausedByUser) scheduleFade(2000); });
    slider.addEventListener('blur', () => { if (playing && !pausedByUser) scheduleFade(2000); });
  }

  if (wrap && pop) {
    wrap.addEventListener('pointerenter', () => {
      if (!playing || pausedByUser) return;
      if (popoverTimer) clearTimeout(popoverTimer);
      pop.classList.add('is-visible');
      pop.classList.remove('is-dimmed');
    });
    wrap.addEventListener('pointerleave', () => {
      if (playing && !pausedByUser) scheduleFade(2000);
    });
  }

  const tryAutoStart = (initialDelayMs = 2000) => {
    if (pausedByUser) { pausePlayback(); hidePopover(); return; }
    startPlayback().then((started) => {
      if (started && !pausedByUser) { showPopover(initialDelayMs); return; }
      if (pausedByUser) { hidePopover(); return; }
      const unlock = async (e) => {
        if (pausedByUser || btn.contains(e.target)) { cleanup(); return; }
        const ok = await startPlayback();
        if (ok && !pausedByUser) { showPopover(2000); cleanup(); }
        else if (pausedByUser) cleanup();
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

  // Resync playback and volume when returning via browser back/forward cache
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    const latest = readAudioState();
    pausedByUser = !latest.enabled;
    setVolume(latest.volume, false);
    if (pausedByUser) { pausePlayback(); hidePopover(); }
    else if (playing) showPopover(2000);
    else tryAutoStart(2000);
  });

  return {
    updateButtonLabel,
    isPlaying: () => playing,
    pauseForVideo: () => {
      if (playing && !pausedByUser) {
        pausePlayback();
        hidePopover();
        return true;
      }
      return false;
    },
    resumeAfterVideo: () => {
      if (!pausedByUser) {
        startPlayback().then((ok) => { if (ok && !pausedByUser) showPopover(2000); });
      }
    },
  };
}

/* ---- Accessibility Helpers: Inert Overlays & APG Tablist Keyboard ---- */

const INERT_SELECTORS = '.skip-link, header.site-header, main, footer.site-footer, #mobile-drawer, #back-to-top, #chat-trigger, #chat-panel';

/**
 * Marks page landmarks inert while a modal or navigation drawer is open so
 * keyboard focus and screen readers cannot escape behind the overlay.
 * Leaves #toast-region live so status announcements still speak cleanly.
 */
export function setBackgroundInert(active, keepEls = []) {
  const keep = new Set((Array.isArray(keepEls) ? keepEls : [keepEls]).filter(Boolean));
  document.querySelectorAll(INERT_SELECTORS).forEach((el) => {
    if (keep.has(el)) return;
    el.inert = Boolean(active);
  });
}

/**
 * Adds WAI-ARIA Authoring Practices arrow-key navigation (Left/Right/Home/End)
 * to every [role="tablist"] container inside root.
 */
export function bindTablistKeyboard(root = document) {
  root.querySelectorAll('[role="tablist"]').forEach((list) => {
    if (list.dataset.kbdBound === '1') return;
    list.dataset.kbdBound = '1';
    list.addEventListener('keydown', (e) => {
      const tabs = [...list.querySelectorAll('[role="tab"]:not([disabled])')];
      if (!tabs.length) return;
      const idx = tabs.indexOf(document.activeElement);
      if (idx === -1) return;
      let next = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next === -1) return;
      e.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    });
  });
}

/* ---- Shared Email Composer Modal ---- */

export function initEmailModal({ getLang, syncStaticLabels = false }) {
  const modal = document.getElementById('email-modal-backdrop');
  const closeBtn = document.getElementById('email-modal-close');
  const gmailBtn = document.getElementById('email-opt-gmail');
  const outlookBtn = document.getElementById('email-opt-outlook');
  const mailtoBtn = document.getElementById('email-opt-mailto');
  const copyBtn = document.getElementById('email-opt-copy');
  if (!modal) return { openModal: () => {}, syncLanguage: () => {} };

  let lastTrigger = null;

  const syncLanguage = () => {
    if (!syncStaticLabels) return;
    const lang = getLang();
    const d = I18N[lang] && I18N[lang].emailModal;
    const a11y = I18N[lang] && I18N[lang].a11y;
    if (!d) return;
    const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setText('email-modal-title', d.title);
    setText('email-modal-desc', d.desc);
    setText('email-opt-gmail', d.gmail);
    setText('email-opt-outlook', d.outlook);
    setText('email-opt-mailto', d.defaultApp);
    setText('email-opt-copy', d.copy);
    if (closeBtn && a11y) closeBtn.setAttribute('aria-label', a11y.modalClose);
  };

  const openModal = ({ subject, body = '', triggerEl = null } = {}) => {
    const lang = getLang();
    const email = SITE_CONFIG.channels.email;
    const d = I18N[lang].emailModal;
    const subj = subject || d.defaultSubject;
    const bodyParam = body ? `&body=${encodeURIComponent(body)}` : '';
    if (gmailBtn) gmailBtn.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(subj)}${bodyParam}`;
    if (outlookBtn) outlookBtn.href = `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(email)}&subject=${encodeURIComponent(subj)}${bodyParam}`;
    if (mailtoBtn) mailtoBtn.href = `mailto:${email}?subject=${encodeURIComponent(subj)}${bodyParam}`;
    lastTrigger = triggerEl || document.activeElement;
    syncLanguage();
    modal.hidden = false;
    setBackgroundInert(true, modal);
    if (closeBtn) closeBtn.focus();
  };

  const closeModal = () => {
    if (modal.hidden) return;
    modal.hidden = true;
    setBackgroundInert(false);
    if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
  };

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const lang = getLang();
      const d = I18N[lang].emailModal;
      const ok = await copyTextWithFallback(SITE_CONFIG.channels.email);
      showToast(ok ? d.copiedToast : d.copyFallbackToast, ok ? 'ok' : 'info', lang);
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

  syncLanguage();
  return { openModal, syncLanguage };
}

/* ---- Shared PWA Install Prompt & Fallback Modal ---- */

export function initInstallPwa({ getLang, syncStaticLabels = false }) {
  const btnHeader = document.getElementById('install-app-btn');
  const btnDrawer = document.getElementById('install-app-drawer');
  const modal = document.getElementById('install-modal-backdrop');
  const btnNative = document.getElementById('install-native-btn');
  const btnClose = document.getElementById('install-modal-close');
  let deferredPrompt = null;
  let lastTrigger = null;

  const syncLanguage = () => {
    if (!syncStaticLabels) return;
    const lang = getLang();
    const d = I18N[lang] && I18N[lang].install;
    const a11y = I18N[lang] && I18N[lang].a11y;
    if (!d) return;
    const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setText('install-modal-title', d.title);
    setText('install-modal-desc', d.desc);
    setText('install-ios-title', d.iosTitle);
    setText('install-ios-steps', d.iosSteps);
    setText('install-android-title', d.androidTitle);
    setText('install-android-steps', d.androidSteps);
    setText('install-native-btn', d.btnNative);
    if (btnClose && a11y) btnClose.setAttribute('aria-label', a11y.modalClose);
    if (btnHeader && a11y) btnHeader.setAttribute('aria-label', a11y.installApp);
  };

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (btnNative) btnNative.hidden = false;
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    if (modal && !modal.hidden) {
      modal.hidden = true;
      setBackgroundInert(false);
    }
    const lang = getLang();
    showToast(I18N[lang].install.installedToast, 'ok', lang);
  });

  const openModal = (triggerEl = null) => {
    if (!modal) return;
    if (btnNative) btnNative.hidden = !deferredPrompt;
    lastTrigger = triggerEl || document.activeElement;
    syncLanguage();
    modal.hidden = false;
    setBackgroundInert(true, modal);
    if (btnClose) btnClose.focus();
  };

  const closeModal = () => {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    setBackgroundInert(false);
    const target = (lastTrigger && lastTrigger.offsetParent !== null)
      ? lastTrigger
      : (document.getElementById('menu-open') || btnHeader);
    if (target && typeof target.focus === 'function') target.focus();
  };

  const triggerInstall = async (triggerEl) => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      try { await deferredPrompt.userChoice; } catch { /* noop */ }
      deferredPrompt = null;
      if (btnNative) btnNative.hidden = true;
      return;
    }
    openModal(triggerEl);
  };

  if (btnHeader) btnHeader.addEventListener('click', () => triggerInstall(btnHeader));
  if (btnDrawer) btnDrawer.addEventListener('click', () => triggerInstall(btnDrawer));
  if (btnNative) {
    btnNative.addEventListener('click', async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt = null;
        closeModal();
      } else {
        const lang = getLang();
        showToast(I18N[lang].install.alreadyToast, 'info', lang);
      }
    });
  }
  if (btnClose) btnClose.addEventListener('click', closeModal);
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hidden) closeModal();
  });

  syncLanguage();
  return { syncLanguage };
}

/* ---- Scroll-Aware Floating Back-to-Top Control ---- */

export function initBackToTop({ getLang }) {
  const btn = document.getElementById('back-to-top');
  if (!btn) return { syncLanguage: () => {} };

  const syncLanguage = () => {
    const lang = getLang();
    const label = (I18N[lang] && I18N[lang].a11y && I18N[lang].a11y.backToTop) || 'Voltar ao topo';
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
  };

  let scrolledPast = false;
  const applyVisibility = () => {
    const keepVisible = scrolledPast || document.activeElement === btn;
    btn.classList.toggle('is-visible', keepVisible);
    btn.setAttribute('aria-hidden', String(!keepVisible));
    btn.tabIndex = keepVisible ? 0 : -1;
  };

  const sentinel = document.getElementById('top-sentinel');
  if (sentinel && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      scrolledPast = !entries[0].isIntersecting;
      applyVisibility();
    }, { threshold: 0 });
    io.observe(sentinel);
  } else {
    const onScroll = () => {
      scrolledPast = window.scrollY > 460;
      applyVisibility();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Defer hiding until keyboard focus leaves the button so focus is never lost
  btn.addEventListener('focusout', () => {
    setTimeout(applyVisibility, 0);
  });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    const skip = document.querySelector('.skip-link');
    const brand = document.querySelector('.brand-link');
    if (brand && typeof brand.focus === 'function') brand.focus({ preventScroll: true });
    else if (skip && typeof skip.focus === 'function') skip.focus({ preventScroll: true });
  });

  syncLanguage();
  applyVisibility();
  return { syncLanguage };
}

export function registerServiceWorker() {
  if (!SITE_CONFIG.flags.enablePwa || !('serviceWorker' in navigator)) return;
  if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}
