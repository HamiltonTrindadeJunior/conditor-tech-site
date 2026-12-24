/**
 * Conditor Tecnologia — Controlador da Página de Portfólio (servicos.html)
 * ----------------------------------------------------------------------------
 * Reaproveita tema, idioma, música 10% gapless com slider auto-fade,
 * modal PWA, guia rápido flutuante e efeitos de cursor; adiciona giroscópio
 * 3D interativo, cards com tilt 3D, marquee vinculado ao scroll e filtro.
 */

import { SITE_CONFIG } from './data.js';

const THEME_KEY = 'conditor.theme.v1';
const LANG_KEY = 'conditor.lang.v1';

const PF_I18N = {
  'pt-BR': {
    title: 'Serviços & Portfólio — Conditor Tecnologia',
    navHome: 'Início',
    navServices: 'Serviços',
    navSchedule: 'Agendar',
    eyebrow: 'PORTFÓLIO DE SERVIÇOS · EM CONSTRUÇÃO',
    heroTitle: 'Portfólio técnico em montagem.',
    heroLead: 'Esta área reunirá os projetos concluídos pela Conditor em Sites, Landing Pages, Sistemas, Apps, Bots, Hardware & Overclock e Digital. Os primeiros cases estão sendo preparados para publicação.',
    badge: 'EM CONSTRUÇÃO · AGUARDANDO CASES',
    ctaPrimary: 'Solicitar seu projeto',
    ctaBack: 'Voltar para a home',
    filterAll: 'Todos os slots',
    filterWeb: 'Sites, Sistemas & Apps',
    filterHw: 'Hardware & Overclock',
    filterDig: 'Digital / Social Media',
    sectionEyebrow: 'VITRINE DE PROJETOS // PIPELINE',
    sectionTitle: 'Em construção — aguarde os primeiros lançamentos.',
    sectionLead: 'Cada slot abaixo receberá documentação visual, contexto técnico e resultados verificáveis assim que o projeto for liberado para exibição pública.',
    stamp: 'EM CONSTRUÇÃO',
    awaiting: 'AGUARDANDO PUBLICAÇÃO',
    ctaBannerEyebrow: 'PRÓXIMO CASE',
    ctaBannerTitle: 'Quer que o seu projeto inaugure este portfólio?',
    ctaBannerLead: 'Enquanto preparamos os registros visuais, nossa agenda está aberta para novos sites, landing pages, sistemas, apps, hardware e presença digital.',
    ctaBannerBtn: 'Agendar conversa técnica',
    ctaBannerWa: 'WhatsApp',
    slots: [
      { id: 'slot-01', cat: 'web', idx: 'CASE 01', tag: 'SITE & LANDING PAGE', title: 'Site Institucional / Landing Page', desc: 'Arquitetura responsiva, alta velocidade e foco direto em conversão.' },
      { id: 'slot-02', cat: 'web', idx: 'CASE 02', tag: 'SISTEMA WEB & APP', title: 'Sistema Web / Aplicativo Sob Medida', desc: 'Painéis, automações e aplicativos projetados para uso real diário.' },
      { id: 'slot-03', cat: 'web', idx: 'CASE 03', tag: 'BOT & AUTOMAÇÃO', title: 'Bot & Integração de API', desc: 'Fluxos automatizados e integrações enxutas para ganhar tempo.' },
      { id: 'slot-04', cat: 'hw', idx: 'CASE 04', tag: 'MONTAGEM CUSTOM', title: 'Montagem Stealth & Airflow', desc: 'Organização de cabos, curvas térmicas silenciosas e visual limpo.' },
      { id: 'slot-05', cat: 'hw', idx: 'CASE 05', tag: 'OVERCLOCK & TUNING', title: 'Overclock & Estabilidade Térmica', desc: 'Ajuste fino de CPU, GPU e memória validado sob carga contínua.' },
      { id: 'slot-06', cat: 'dig', idx: 'CASE 06', tag: 'DIGITAL / SOCIAL', title: 'Identidade & Presença Digital', desc: 'Sistema gráfico consistente, templates e direção visual técnica.' },
    ],
    footerTagline: 'Sites, landing pages, sistemas, aplicativos, Hardware & Overclock e soluções digitais sob medida. Portfólio em atualização contínua.',
    footerStatus: 'STATUS // RECEBENDO NOVOS PROJETOS',
    footerNavTitle: 'NAVEGAÇÃO',
    footerFronts: 'Frentes',
    footerMethod: 'Método',
    footerReviews: 'Avaliações',
    footerChannelsTitle: 'CANAIS & ATENDIMENTO',
    footerEmail: 'E-mail',
    footerHours: 'Seg a Sáb (exceto feriados) · Remoto BR/Exterior & SP/Litoral',
    proverb: '“Consagre ao Senhor tudo o que você faz, e os seus planos serão bem-sucedidos.” — Provérbios 16:3',
    holiday: 'Feliz Natal e um próspero Ano Novo.',
    builtBy: 'Site criado pela própria Conditor Soluções Tecnológicas.',
    copyright: '© {year} Conditor Soluções Tecnológicas. Todos os direitos reservados.',
  },
  'en-US': {
    title: 'Services & Portfolio — Conditor Tecnologia',
    navHome: 'Home',
    navServices: 'Services',
    navSchedule: 'Schedule',
    eyebrow: 'SERVICE PORTFOLIO · UNDER CONSTRUCTION',
    heroTitle: 'Technical portfolio under construction.',
    heroLead: 'This space will showcase completed Conditor projects across Websites, Landing Pages, Systems, Apps, Bots, Hardware & Overclocking and Digital. Our first case studies are being prepared.',
    badge: 'UNDER CONSTRUCTION · COMING SOON',
    ctaPrimary: 'Start your project',
    ctaBack: 'Back to home',
    filterAll: 'All slots',
    filterWeb: 'Websites, Systems & Apps',
    filterHw: 'Hardware & Overclock',
    filterDig: 'Digital / Social Media',
    sectionEyebrow: 'PROJECT SHOWCASE // PIPELINE',
    sectionTitle: 'Under construction — first launches coming soon.',
    sectionLead: 'Each slot below will feature visual documentation, technical scope and verified outcomes once approved for public release.',
    stamp: 'UNDER CONSTRUCTION',
    awaiting: 'AWAITING RELEASE',
    ctaBannerEyebrow: 'NEXT CASE',
    ctaBannerTitle: 'Want your project to open this portfolio?',
    ctaBannerLead: 'While visual case studies are being assembled, our schedule is open for new websites, landing pages, systems, apps, hardware and digital work.',
    ctaBannerBtn: 'Schedule technical call',
    ctaBannerWa: 'WhatsApp',
    slots: [
      { id: 'slot-01', cat: 'web', idx: 'CASE 01', tag: 'SITE & LANDING PAGE', title: 'Brand Website / Landing Page', desc: 'Responsive architecture, instant load speed and clear conversion focus.' },
      { id: 'slot-02', cat: 'web', idx: 'CASE 02', tag: 'WEB SYSTEM & APP', title: 'Custom Web System / App', desc: 'Dashboards, workflows and applications engineered for daily reliability.' },
      { id: 'slot-03', cat: 'web', idx: 'CASE 03', tag: 'BOT & AUTOMATION', title: 'Bot & API Integration', desc: 'Automated pipelines and lean integrations built to save real time.' },
      { id: 'slot-04', cat: 'hw', idx: 'CASE 04', tag: 'CUSTOM BUILD', title: 'Stealth Build & Airflow', desc: 'Clean cable routing, quiet thermal curves and restrained aesthetics.' },
      { id: 'slot-05', cat: 'hw', idx: 'CASE 05', tag: 'OVERCLOCK & TUNING', title: 'Overclock & Thermal Stability', desc: 'CPU, GPU and memory tuning validated under sustained load.' },
      { id: 'slot-06', cat: 'dig', idx: 'CASE 06', tag: 'DIGITAL / SOCIAL', title: 'Identity & Digital Presence', desc: 'Consistent graphic systems, reusable templates and technical direction.' },
    ],
    footerTagline: 'Custom websites, landing pages, systems, apps, Hardware & Overclocking and digital solutions. Portfolio continuously updated.',
    footerStatus: 'STATUS // ACCEPTING NEW PROJECTS',
    footerNavTitle: 'NAVIGATION',
    footerFronts: 'Divisions',
    footerMethod: 'Method',
    footerReviews: 'Reviews',
    footerChannelsTitle: 'CHANNELS & HOURS',
    footerEmail: 'Email',
    footerHours: 'Mon–Sat (excl. holidays) · Remote Worldwide & SP/Coast',
    proverb: '“Commit to the Lord whatever you do, and he will establish your plans.” — Proverbs 16:3',
    holiday: 'Merry Christmas and a Happy New Year.',
    builtBy: 'Website built in-house by Conditor Soluções Tecnológicas.',
    copyright: '© {year} Conditor Soluções Tecnológicas. All rights reserved.',
  },
};

let lang = 'pt-BR';
try {
  const s = localStorage.getItem(LANG_KEY);
  if (s === 'en-US') lang = 'en-US';
} catch { /* noop */ }

function initTheme() {
  let theme = 'dark';
  try {
    const s = localStorage.getItem(THEME_KEY);
    if (s === 'light' || s === 'dark') theme = s;
    else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) theme = 'light';
  } catch { /* noop */ }
  const apply = (t) => {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem(THEME_KEY, t); } catch { /* noop */ }
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', String(t === 'light'));
      const lbl = btn.querySelector('.toggle-label');
      if (lbl) lbl.textContent = t === 'light' ? 'LIGHT' : 'DARK';
    }
  };
  apply(theme);
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.addEventListener('click', () => apply(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light'));
}

function renderSlots() {
  const grid = document.getElementById('pf-grid');
  if (!grid) return;
  const d = PF_I18N[lang];
  grid.replaceChildren();
  for (const s of d.slots) {
    const card = document.createElement('article');
    card.className = 'pf-card spotlight-card';
    card.dataset.cat = s.cat;
    card.setAttribute('data-reveal', '');

    const media = document.createElement('div');
    media.className = 'pf-card-media';
    const scan = document.createElement('div');
    scan.className = 'pf-card-scan';
    scan.setAttribute('aria-hidden', 'true');
    const badge = document.createElement('div');
    badge.className = 'pf-blueprint-badge';
    const stamp = document.createElement('span');
    stamp.className = 'pf-stamp';
    stamp.textContent = d.stamp;
    const slotId = document.createElement('span');
    slotId.className = 'pf-slot-id';
    slotId.textContent = `${s.idx} // ${s.tag}`;
    badge.append(stamp, slotId);
    media.append(scan, badge);

    const body = document.createElement('div');
    body.className = 'pf-card-body';
    const top = document.createElement('div');
    top.className = 'pf-card-top';
    top.textContent = `${s.idx} · ${s.tag}`;
    const h3 = document.createElement('h3');
    h3.className = 'pf-card-title';
    h3.textContent = s.title;
    const desc = document.createElement('p');
    desc.className = 'pf-card-desc';
    desc.textContent = s.desc;
    const foot = document.createElement('div');
    foot.className = 'pf-card-foot';
    const lbl = document.createElement('span');
    lbl.textContent = d.awaiting;
    const bar = document.createElement('div');
    bar.className = 'pf-progress-mini';
    bar.setAttribute('aria-hidden', 'true');
    bar.appendChild(document.createElement('span'));
    foot.append(lbl, bar);

    body.append(top, h3, desc, foot);
    card.append(media, body);
    grid.appendChild(card);
  }
  bindCardTilt();
  bindReveal();
}

function applyLang(nextLang) {
  lang = nextLang === 'en-US' ? 'en-US' : 'pt-BR';
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* noop */ }
  const d = PF_I18N[lang];
  document.documentElement.lang = lang;
  document.title = d.title;
  document.querySelectorAll('[data-pf]').forEach((el) => {
    const val = d[el.dataset.pf];
    if (typeof val === 'string') el.textContent = val.replace('{year}', String(new Date().getFullYear()));
  });
  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) {
    langBtn.textContent = lang === 'pt-BR' ? 'EN' : 'PT';
    langBtn.setAttribute('aria-label', lang === 'pt-BR' ? 'EN — Alternar idioma para inglês' : 'PT — Switch language to Portuguese');
  }
  renderSlots();
}

function initFilters() {
  const tabs = document.querySelectorAll('[data-pf-filter]');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const f = tab.dataset.pfFilter;
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('#pf-grid .pf-card').forEach((card) => {
        card.hidden = f !== 'all' && card.dataset.cat !== f;
      });
    });
  });
}

function bindCardTilt() {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  if (reduce || !fine) return;
  document.querySelectorAll('#pf-grid .pf-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `rotateX(${-py * 7}deg) rotateY(${px * 9}deg) translateZ(6px)`;
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = 'rotateX(0deg) rotateY(0deg) translateZ(0)';
    });
  });
}

let revObs = null;
function bindReveal() {
  const els = document.querySelectorAll('[data-reveal]');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  document.documentElement.classList.add('js-reveal');
  if (!revObs) {
    revObs = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); revObs.unobserve(e.target); }
      }
    }, { rootMargin: '0px 0px -40px 0px', threshold: 0.08 });
  }
  els.forEach((el) => {
    if (el.getBoundingClientRect().top < window.innerHeight * 1.05) el.classList.add('is-visible');
    else revObs.observe(el);
  });
}

function init3DAndScroll() {
  const gyro = document.getElementById('pf-gyro-box');
  const marquee = document.getElementById('pf-marquee-track');
  const bar = document.getElementById('scroll-progress');
  const glow = document.getElementById('cursor-glow');
  const dot = document.getElementById('cursor-dot');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  let rx = 14;
  let ry = -20;
  let sy = 0;

  if (!reduce && fine) {
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let cx = mx;
    let cy = my;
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
      ry = (mx / window.innerWidth - 0.5) * 44;
      rx = -(my / window.innerHeight - 0.5) * 32;
      if (gyro) gyro.style.transform = `rotateX(${rx + sy * 0.04}deg) rotateY(${ry + sy * 0.08}deg)`;
      if (dot) dot.classList.toggle('is-hover', Boolean(e.target && e.target.closest && e.target.closest('a, button')));
    }, { passive: true });
    const tick = () => {
      cx += (mx - cx) * 0.22;
      cy += (my - cy) * 0.22;
      if (dot) {
        const h = dot.classList.contains('is-hover') ? 19 : 12;
        dot.style.transform = `translate3d(${cx - h}px, ${cy - h}px, 0)`;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  window.addEventListener('scroll', () => {
    sy = window.scrollY;
    const h = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = `scaleX(${h > 0 ? Math.min(1, Math.max(0, sy / h)) : 0})`;
    if (!reduce) {
      if (gyro) gyro.style.transform = `rotateX(${rx + sy * 0.04}deg) rotateY(${ry + sy * 0.08}deg)`;
      if (marquee) marquee.style.transform = `translate3d(${-(sy * 0.35) % 420}px, 0, 0)`;
    }
  }, { passive: true });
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
    { p: 32, t: 'INIT // PORTFOLIO', d: 90 },
    { p: 74, t: 'LOAD // 3D BLUEPRINTS', d: 280 },
    { p: 100, t: 'STATUS // READY', d: 520 },
  ];
  for (const s of steps) {
    setTimeout(() => {
      if (fill) fill.style.width = `${s.p}%`;
      if (status) status.textContent = s.t;
      if (pct) pct.textContent = `${s.p}%`;
    }, s.d);
  }
  setTimeout(() => loader.classList.add('is-done'), 720);
}

// Reaproveita áudio gapless sincronizado (volume e ligado/desligado) com a home
const AUDIO_STATE_KEY = 'conditor.audio.v1';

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

function saveAudioState(enabled, volumePct) {
  try {
    const vol = Math.max(0, Math.min(100, Math.round(Number(volumePct) || 0)));
    sessionStorage.setItem(AUDIO_STATE_KEY, JSON.stringify({ enabled: Boolean(enabled), volume: vol }));
  } catch { /* noop */ }
}

function initPageAudio() {
  const btn = document.getElementById('audio-toggle');
  const wrap = document.getElementById('audio-control');
  const pop = document.getElementById('volume-popover');
  const slider = document.getElementById('volume-slider');
  const pctOut = document.getElementById('volume-pct');
  if (!btn) return;
  let audioCtx = null;
  let gain = null;
  let src = null;
  let buf = null;
  let playing = false;
  let vol = SITE_CONFIG.audio.defaultVolume;
  let pausedByUser = false;
  let timer = null;

  const setVol = (v, persist = false) => {
    const c = Math.max(0, Math.min(100, Number(v) || 0));
    const rounded = Math.round(c);
    vol = c / 100;
    if (pctOut) pctOut.textContent = `${rounded}%`;
    if (slider) {
      if (Number(slider.value) !== rounded) slider.value = String(rounded);
      slider.style.setProperty('--vol-pct', `${rounded}%`);
    }
    if (gain && audioCtx) {
      const now = audioCtx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(vol, now, 0.015);
    }
    if (persist) saveAudioState(!pausedByUser, rounded);
  };
  const hidePop = () => {
    if (timer) { clearTimeout(timer); timer = null; }
    if (!pop) return;
    pop.classList.remove('is-visible', 'is-dimmed');
    pop.setAttribute('aria-hidden', 'true');
  };
  const scheduleFade = (delayMs = 2000) => {
    if (timer) clearTimeout(timer);
    if (!playing || pausedByUser) { hidePop(); return; }
    timer = setTimeout(() => {
      if (!pop) return;
      if (!playing || pausedByUser) { hidePop(); return; }
      pop.classList.remove('is-visible');
      pop.classList.add('is-dimmed');
      pop.setAttribute('aria-hidden', 'false');
    }, delayMs);
  };
  const showPop = (delayMs = 2000) => {
    if (!pop) return;
    if (!playing || pausedByUser) { hidePop(); return; }
    pop.classList.add('is-visible');
    pop.classList.remove('is-dimmed');
    pop.setAttribute('aria-hidden', 'false');
    scheduleFade(delayMs);
  };
  const updateBtn = () => {
    btn.classList.toggle('is-playing', playing);
    btn.setAttribute('aria-pressed', String(playing));
  };
  const start = async () => {
    if (playing) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      if (!audioCtx) {
        audioCtx = new AC();
        gain = audioCtx.createGain();
        gain.gain.value = vol;
        gain.connect(audioCtx.destination);
      }
      if (!buf) {
        const r = await fetch(SITE_CONFIG.audio.src);
        const decoded = await audioCtx.decodeAudioData(await r.arrayBuffer());
        buf = decoded;
      }
      if (audioCtx.state === 'suspended') await audioCtx.resume();
      if (audioCtx.state !== 'running') return false;
      src = audioCtx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(gain);
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      src.start(0);
      playing = true;
      updateBtn();
      return true;
    } catch { return false; }
  };
  const stop = () => {
    if (src) { try { src.stop(); } catch { /* noop */ } src.disconnect(); src = null; }
    playing = false;
    updateBtn();
  };

  const saved = readAudioState();
  pausedByUser = !saved.enabled;
  setVol(saved.volume, false);
  hidePop();

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bootOffset = document.getElementById('boot-loader') && !reducedMotion ? 720 : 0;

  btn.addEventListener('click', async () => {
    if (playing) {
      pausedByUser = true;
      stop();
      saveAudioState(false, Math.round(vol * 100));
      hidePop();
    } else {
      pausedByUser = false;
      saveAudioState(true, Math.round(vol * 100));
      const ok = await start();
      if (ok) showPop(2000);
      else hidePop();
    }
  });
  if (slider) {
    const onAdjust = () => {
      setVol(slider.value, true);
      if (playing && !pausedByUser) showPop(2000);
    };
    slider.addEventListener('input', onAdjust);
    slider.addEventListener('change', onAdjust);
    slider.addEventListener('pointerdown', () => {
      if (!playing || pausedByUser) return;
      if (timer) clearTimeout(timer);
      if (pop) { pop.classList.add('is-visible'); pop.classList.remove('is-dimmed'); }
    });
    slider.addEventListener('pointerup', () => { if (playing && !pausedByUser) scheduleFade(2000); });
    slider.addEventListener('focus', () => {
      if (!playing || pausedByUser) return;
      if (timer) clearTimeout(timer);
      if (pop) { pop.classList.add('is-visible'); pop.classList.remove('is-dimmed'); }
    });
    slider.addEventListener('blur', () => { if (playing && !pausedByUser) scheduleFade(2000); });
  }
  if (wrap && pop) {
    wrap.addEventListener('pointerenter', () => {
      if (!playing || pausedByUser) return;
      if (timer) clearTimeout(timer);
      pop.classList.add('is-visible');
      pop.classList.remove('is-dimmed');
    });
    wrap.addEventListener('pointerleave', () => { if (playing && !pausedByUser) scheduleFade(2000); });
  }

  const tryAutoStart = (initialDelayMs = 2000) => {
    if (pausedByUser) { stop(); hidePop(); return; }
    start().then((ok) => {
      if (ok && !pausedByUser) { showPop(initialDelayMs); return; }
      if (pausedByUser) { hidePop(); return; }
      const unlock = async (e) => {
        if (pausedByUser || btn.contains(e.target)) { cleanup(); return; }
        const started = await start();
        if (started && !pausedByUser) { showPop(2000); cleanup(); }
        else if (pausedByUser) cleanup();
      };
      const cleanup = () => {
        document.removeEventListener('pointerdown', unlock, true);
        document.removeEventListener('keydown', unlock, true);
      };
      document.addEventListener('pointerdown', unlock, true);
      document.addEventListener('keydown', unlock, true);
    });
  };

  tryAutoStart(bootOffset + 2000);

  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    const latest = readAudioState();
    pausedByUser = !latest.enabled;
    setVol(latest.volume, false);
    if (pausedByUser) { stop(); hidePop(); }
    else if (playing) showPop(2000);
    else tryAutoStart(2000);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initBootLoader();
  initTheme();
  applyLang(lang);
  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) langBtn.addEventListener('click', () => applyLang(lang === 'pt-BR' ? 'en-US' : 'pt-BR'));
  initFilters();
  init3DAndScroll();
  initPageAudio();
});
