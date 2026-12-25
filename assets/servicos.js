/**
 * Conditor Tecnologia — portfolio page controller (servicos.html).
 *
 * Mirrors the home page theme, language, synced gapless audio player, PWA install
 * flow, email composer, and Corus triage drawer (routing back to index.html),
 * while driving the 3D gyroscope emblem, scroll-linked marquee, and case filters.
 */

import { SITE_CONFIG, I18N } from './data.js';

const THEME_KEY = 'conditor.theme.v1';
const LANG_KEY = 'conditor.lang.v1';

const PF_I18N = {
  'pt-BR': {
    title: 'Portfólio — Conditor Tecnologia',
    navHome: 'Início',
    navServices: 'Portfólio',
    navSchedule: 'Agendar',
    navApp: 'App',
    eyebrow: 'PORTFÓLIO CONDITOR · ATIVO & EM EXPANSÃO',
    heroTitle: 'Projetos entregues e portfólio em expansão.',
    heroLead: 'Conheça os projetos já publicados pela Conditor em Sites, Landing Pages, Sistemas, Apps, Addons, Bots, Hardware & Overclock e Digital — com os cases da Magic Bakery e do Corgi Store no ar e novas entregas entrando continuamente.',
    badge: 'PORTFÓLIO ATIVO · 2 CASES NO AR · NOVOS EM BREVE',
    ctaPrimary: 'Solicitar seu projeto',
    ctaBack: 'Voltar para a home',
    filterAll: 'Todos os projetos',
    filterWeb: 'Sites, Sistemas & Apps',
    filterHw: 'Hardware & Overclock',
    filterDig: 'Digital / Social Media',
    sectionEyebrow: 'VITRINE DE PROJETOS // CASES',
    sectionTitle: 'Cases publicados — novos projetos em preparação.',
    sectionLead: 'Veja os vídeos da Magic Bakery e do Corgi Store abaixo e acompanhe os próximos slots que entram no portfólio à medida que novas entregas são liberadas.',
    featBadge: 'CASE 01 · PUBLICADO',
    featTag: 'SITE & CARDÁPIO INTERATIVO',
    featTitle: 'Magic Bakery — Site Artesanal & Pedidos',
    featDesc: 'Projeto web completo desenvolvido pela Conditor para a confeitaria artesanal Magic Bakery (por Nicole Müller, Curitiba e RMC). Experiência mobile-first com temas claro e escuro, alternância de idioma PT/EN, música ambiente integrada, guia rápido e fluxo interativo de cardápio e carrinho para pedidos.',
    featPill1: 'Sites & Landing Pages',
    featPill2: 'Dark / Light',
    featPill3: 'PT / EN',
    featPill4: 'Guia Rápido',
    featPill5: 'Pedidos & Carrinho',
    featPill6: 'Mobile-First',
    featCta: 'Solicitar projeto semelhante',
    featFrameLabel: 'ARQ // CASE-01 · MAGIC-BAKERY',
    featStatusReady: 'PRONTO',
    featStatusPlaying: 'REPRODUZINDO',
    featVideoAria: 'Vídeo de demonstração da construção do site da confeitaria artesanal Magic Bakery, desenvolvido pela Conditor Tecnologia, em formato vertical com áudio.',
    corgiBadge: 'CASE 02 · PUBLICADO',
    corgiTag: 'ADDON OPEN SOURCE · BLENDER',
    corgiTitle: 'Corgi Store — Addon para Blender',
    corgiDesc: 'Addon open source para Blender 4.2 que prepara conteúdo personalizado de The Sims 4 e gera arquivos prontos pro Sims 4 Studio, criado pela Conditor.',
    corgiPill1: 'Blender 4.2',
    corgiPill2: 'Open Source',
    corgiPill3: 'Python',
    corgiPill4: 'The Sims 4',
    corgiPill5: 'Sims 4 Studio',
    corgiPill6: 'Workflow',
    corgiCta: 'Solicitar projeto semelhante',
    corgiFrameLabel: 'ARQ // CASE-02 · CORGI-STORE',
    corgiVideoAria: 'Vídeo de demonstração do Corgi Store, addon open source para Blender 4.2 criado pela Conditor Tecnologia para conteúdo personalizado de The Sims 4, em formato vertical com áudio.',
    stamp: 'PRÓXIMO CASE',
    awaiting: 'EM PREPARAÇÃO',
    ctaBannerEyebrow: 'PRÓXIMO CASE',
    ctaBannerTitle: 'Quer que o seu projeto seja o próximo case do portfólio?',
    ctaBannerLead: 'Nosso portfólio já está no ar e em atualização contínua. Agenda aberta para novos sites, landing pages, sistemas, apps, hardware e presença digital.',
    ctaBannerBtn: 'Agendar conversa técnica',
    ctaBannerWa: 'WhatsApp',
    slots: [
      { id: 'slot-03', cat: 'web', idx: 'CASE 03', tag: 'BOT & AUTOMAÇÃO', title: 'Bot & Integração de API', desc: 'Fluxos automatizados e integrações enxutas para ganhar tempo.' },
      { id: 'slot-04', cat: 'hw', idx: 'CASE 04', tag: 'MONTAGEM CUSTOM', title: 'Montagem Stealth & Airflow', desc: 'Organização de cabos, curvas térmicas silenciosas e visual limpo.' },
      { id: 'slot-05', cat: 'hw', idx: 'CASE 05', tag: 'OVERCLOCK & TUNING', title: 'Overclock & Estabilidade Térmica', desc: 'Ajuste fino de CPU, GPU e memória validado sob carga contínua.' },
      { id: 'slot-06', cat: 'dig', idx: 'CASE 06', tag: 'DIGITAL / SOCIAL', title: 'Identidade & Presença Digital', desc: 'Sistema gráfico consistente, templates e direção visual técnica.' },
      { id: 'slot-07', cat: 'dig', idx: 'CASE 07', tag: 'CRIADORES & MARCAS', title: 'Direção Visual & Templates para Criadores', desc: 'Kits reutilizáveis para redes, thumbnails e padronização de perfil.' },
    ],
    footerTagline: 'Portfólio ativo e em atualização contínua. Recebendo novos projetos.',
    footerNavTitle: 'NAVEGAÇÃO',
    footerChannelsTitle: 'CANAIS',
    footerEmail: 'E-mail',
    corusTrigger: 'Guia rápido',
    corusSend: 'Enviar',
    chatInputAria: 'Pergunta',
    skipToContent: 'Pular para o conteúdo principal',
    proverb: '“Consagre ao Senhor tudo o que você faz, e os seus planos serão bem-sucedidos.” — Provérbios 16:3',
    holiday: 'Feliz Natal e um próspero Ano Novo.',
    builtBy: 'Site criado pela própria Conditor Soluções Tecnológicas.',
    copyright: '© {year} Conditor Soluções Tecnológicas. Todos os direitos reservados.',
  },
  'en-US': {
    title: 'Portfolio — Conditor Tecnologia',
    navHome: 'Home',
    navServices: 'Portfolio',
    navSchedule: 'Schedule',
    navApp: 'App',
    eyebrow: 'CONDITOR PORTFOLIO · LIVE & GROWING',
    heroTitle: 'Delivered projects and a growing portfolio.',
    heroLead: 'Explore Conditor deliveries across Websites, Landing Pages, Systems, Apps, Add-ons, Bots, Hardware & Overclocking and Digital — featuring Magic Bakery and Corgi Store live, with new work added continuously.',
    badge: 'LIVE PORTFOLIO · 2 CASES PUBLISHED · MORE COMING',
    ctaPrimary: 'Start your project',
    ctaBack: 'Back to home',
    filterAll: 'All projects',
    filterWeb: 'Websites, Systems & Apps',
    filterHw: 'Hardware & Overclock',
    filterDig: 'Digital / Social Media',
    sectionEyebrow: 'PROJECT SHOWCASE // CASES',
    sectionTitle: 'Published cases — new projects on the way.',
    sectionLead: 'Watch the Magic Bakery and Corgi Store showcase videos below and follow upcoming slots as new deliveries are published.',
    featBadge: 'CASE 01 · PUBLISHED',
    featTag: 'WEBSITE & ORDER FLOW',
    featTitle: 'Magic Bakery — Artisan Bakery Website',
    featDesc: 'End-to-end web project built by Conditor for artisan bakery Magic Bakery (by Nicole Müller, Curitiba & metro). Mobile-first experience with light/dark themes, PT/EN language switcher, ambient music, quick-guide widget and interactive catalog & cart ordering flow.',
    featPill1: 'Websites & Landing Pages',
    featPill2: 'Dark / Light',
    featPill3: 'PT / EN',
    featPill4: 'Quick Guide',
    featPill5: 'Catalog & Cart',
    featPill6: 'Mobile-First',
    featCta: 'Request similar project',
    featFrameLabel: 'ARCH // CASE-01 · MAGIC-BAKERY',
    featStatusReady: 'READY',
    featStatusPlaying: 'PLAYING',
    featVideoAria: 'Vertical showcase video with audio presenting the Magic Bakery artisan bakery website built by Conditor Tecnologia.',
    corgiBadge: 'CASE 02 · PUBLISHED',
    corgiTag: 'OPEN-SOURCE ADD-ON · BLENDER',
    corgiTitle: 'Corgi Store — Blender Add-on',
    corgiDesc: 'Open-source Blender 4.2 add-on that prepares custom content for The Sims 4 and generates Sims 4 Studio-ready files, created by Conditor.',
    corgiPill1: 'Blender 4.2',
    corgiPill2: 'Open Source',
    corgiPill3: 'Python',
    corgiPill4: 'The Sims 4',
    corgiPill5: 'Sims 4 Studio',
    corgiPill6: 'Workflow',
    corgiCta: 'Request similar project',
    corgiFrameLabel: 'ARCH // CASE-02 · CORGI-STORE',
    corgiVideoAria: 'Vertical showcase video with audio presenting Corgi Store, an open-source Blender 4.2 add-on for The Sims 4 custom content created by Conditor Tecnologia.',
    stamp: 'UPCOMING CASE',
    awaiting: 'IN PREPARATION',
    ctaBannerEyebrow: 'NEXT CASE',
    ctaBannerTitle: 'Want your project to be the next case in our portfolio?',
    ctaBannerLead: 'Our portfolio is live and continuously updated. Our schedule is open for new websites, landing pages, systems, apps, hardware and digital work.',
    ctaBannerBtn: 'Schedule technical call',
    ctaBannerWa: 'WhatsApp',
    slots: [
      { id: 'slot-03', cat: 'web', idx: 'CASE 03', tag: 'BOT & AUTOMATION', title: 'Bot & API Integration', desc: 'Automated pipelines and lean integrations built to save real time.' },
      { id: 'slot-04', cat: 'hw', idx: 'CASE 04', tag: 'CUSTOM BUILD', title: 'Stealth Build & Airflow', desc: 'Clean cable routing, quiet thermal curves and restrained aesthetics.' },
      { id: 'slot-05', cat: 'hw', idx: 'CASE 05', tag: 'OVERCLOCK & TUNING', title: 'Overclock & Thermal Stability', desc: 'CPU, GPU and memory tuning validated under sustained load.' },
      { id: 'slot-06', cat: 'dig', idx: 'CASE 06', tag: 'DIGITAL / SOCIAL', title: 'Identity & Digital Presence', desc: 'Consistent graphic systems, reusable templates and technical direction.' },
      { id: 'slot-07', cat: 'dig', idx: 'CASE 07', tag: 'CREATORS & BRANDS', title: 'Visual Direction & Creator Templates', desc: 'Reusable kits for social feeds, thumbnails and profile consistency.' },
    ],
    footerTagline: 'Active portfolio continuously updated. Accepting new projects.',
    footerNavTitle: 'NAVIGATION',
    footerChannelsTitle: 'CHANNELS',
    footerEmail: 'Email',
    corusTrigger: 'Quick guide',
    corusSend: 'Send',
    chatInputAria: 'Question',
    skipToContent: 'Skip to main content',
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
  document.querySelectorAll('[data-pf-aria]').forEach((el) => {
    const val = d[el.dataset.pfAria];
    if (typeof val === 'string') el.setAttribute('aria-label', val);
  });
  [
    ['pf-magic-video', 'pf-video-status'],
    ['pf-corgi-video', 'pf-corgi-video-status'],
  ].forEach(([vidId, stId]) => {
    const vid = document.getElementById(vidId);
    const statusEl = document.getElementById(stId);
    if (vid && statusEl) {
      const isPlaying = !vid.paused && !vid.ended;
      statusEl.setAttribute('data-pf', isPlaying ? 'featStatusPlaying' : 'featStatusReady');
      statusEl.textContent = isPlaying ? d.featStatusPlaying : d.featStatusReady;
    }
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
  const featuredCases = document.querySelectorAll('.pf-featured-case');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const f = tab.dataset.pfFilter;
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      featuredCases.forEach((featured) => {
        const shouldHide = f !== 'all' && featured.dataset.cat !== f;
        featured.hidden = shouldHide;
        const vid = featured.querySelector('video');
        if (shouldHide && vid && !vid.paused) {
          try { vid.pause(); } catch { /* noop */ }
        }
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
let secSweepObs = null;
function bindReveal() {
  const els = document.querySelectorAll('[data-reveal]');
  const secs = document.querySelectorAll('main .section');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-visible'));
    secs.forEach((s) => s.classList.add('is-inview'));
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
    const parent = el.parentElement;
    if (parent && parent.id === 'pf-grid') {
      const idx = [...parent.children].indexOf(el);
      if (idx > 0) el.style.setProperty('--reveal-delay', `${Math.min((idx % 3) * 85, 255)}ms`);
    }
    if (el.getBoundingClientRect().top < window.innerHeight * 1.05) el.classList.add('is-visible');
    else revObs.observe(el);
  });
  if (!secSweepObs) {
    secSweepObs = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('is-inview'); secSweepObs.unobserve(e.target); }
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.04 });
  }
  secs.forEach((s) => {
    if (s.getBoundingClientRect().top < window.innerHeight * 0.96) s.classList.add('is-inview');
    else secSweepObs.observe(s);
  });
}

function init3DAndScroll() {
  const gyro = document.getElementById('pf-gyro-box');
  const gyroStage = document.querySelector('.pf-gyro-stage');
  const heroBg = document.querySelector('.hero-grid-bg');
  const videoFrames = document.querySelectorAll('.pf-video-frame');
  const header = document.querySelector('.site-header');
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

  let ticking = false;
  const onScroll = () => {
    sy = window.scrollY;
    const vh = window.innerHeight || 800;
    const h = document.documentElement.scrollHeight - vh;
    const pct = h > 0 ? Math.min(1, Math.max(0, sy / h)) : 0;
    if (bar) bar.style.transform = `scaleX(${pct})`;
    if (header) header.classList.toggle('is-scrolled', sy > 12);
    if (!reduce) {
      if (gyro) gyro.style.transform = `rotateX(${rx + sy * 0.04}deg) rotateY(${ry + sy * 0.08}deg)`;
      if (gyroStage) gyroStage.style.transform = `translate3d(0, ${Math.min(48, sy * 0.08)}px, 0)`;
      if (heroBg) heroBg.style.transform = `translate3d(0, ${Math.min(100, sy * 0.16)}px, 0) scale(${1 + Math.min(0.05, sy * 0.00008)})`;
      if (marquee) {
        const maxShift = Math.max(0, marquee.scrollWidth - window.innerWidth + 120);
        marquee.style.transform = `translate3d(${-pct * Math.min(maxShift, 520)}px, 0, 0)`;
      }
      videoFrames.forEach((vf) => {
        const r = vf.getBoundingClientRect();
        const prog = Math.max(-1, Math.min(1, (r.top + r.height * 0.5 - vh * 0.5) / vh));
        vf.style.transform = `translate3d(0, ${prog * 22}px, 0) rotate(${prog * -1.0}deg)`;
      });
    }
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();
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

// Keep ambient audio playback and volume in sync with index.html via sessionStorage
const AUDIO_STATE_KEY = 'conditor.audio.v1';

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
  const sr = buffer.sampleRate;
  const xf = Math.min(Math.floor(crossfadeSec * sr), Math.floor(buffer.length / 8));
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const data = buffer.getChannelData(ch);
    const len = data.length;
    const headCopy = new Float32Array(xf);
    for (let i = 0; i < xf; i++) headCopy[i] = data[i];
    for (let i = 0; i < xf; i++) {
      const t = i / xf;
      data[i] = headCopy[i] * Math.sin(t * Math.PI * 0.5) + data[len - xf + i] * Math.cos(t * Math.PI * 0.5);
    }
  }
  return buffer;
}

let audioHooks = { pauseForVideo: () => false, resumeAfterVideo: () => {} };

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
        if (!r.ok) return null;
        const decoded = await audioCtx.decodeAudioData(await r.arrayBuffer());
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
        buf = applyCircularCrossfade(trimmed, 0.14);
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

  audioHooks = {
    pauseForVideo: () => {
      if (playing && !pausedByUser) {
        stop();
        hidePop();
        return true;
      }
      return false;
    },
    resumeAfterVideo: () => {
      if (!pausedByUser) {
        start().then((ok) => { if (ok && !pausedByUser) showPop(2000); });
      }
    },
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

function initFeaturedCase() {
  ['feat-request-btn', 'corgi-request-btn'].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.addEventListener('click', () => {
        try { sessionStorage.setItem('conditor.preselectFront.v1', 'software'); } catch { /* noop */ }
      });
    }
  });

  const entries = [
    ['pf-magic-video', 'pf-video-frame', 'pf-video-status'],
    ['pf-corgi-video', 'pf-corgi-video-frame', 'pf-corgi-video-status'],
  ]
    .map(([vidId, frameId, stId]) => ({
      video: document.getElementById(vidId),
      frame: document.getElementById(frameId),
      statusEl: document.getElementById(stId),
    }))
    .filter((e) => e.video);

  if (!entries.length) return;
  let pausedByAnyVideo = false;

  entries.forEach(({ video, frame, statusEl }) => {
    const setStatus = (playing) => {
      if (frame) frame.classList.toggle('is-playing', playing);
      if (statusEl) {
        statusEl.setAttribute('data-pf', playing ? 'featStatusPlaying' : 'featStatusReady');
        statusEl.textContent = playing ? PF_I18N[lang].featStatusPlaying : PF_I18N[lang].featStatusReady;
      }
    };
    video.addEventListener('play', () => {
      // Pause sibling case video so audio tracks never collide
      entries.forEach((other) => {
        if (other.video !== video && !other.video.paused) {
          try { other.video.pause(); } catch { /* noop */ }
        }
      });
      setStatus(true);
      if (!pausedByAnyVideo && audioHooks.pauseForVideo()) pausedByAnyVideo = true;
    });
    const onStop = () => {
      setStatus(false);
      const anyPlaying = entries.some((e) => !e.video.paused && !e.video.ended);
      if (!anyPlaying && pausedByAnyVideo) {
        pausedByAnyVideo = false;
        audioHooks.resumeAfterVideo();
      }
    };
    video.addEventListener('pause', onStop);
    video.addEventListener('ended', onStop);
  });
}

/* ---- Corus quick-guide drawer on the portfolio page (routes back to index.html) ---- */
function showToast(msg, kind = 'ok') {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const t = document.createElement('div');
  t.className = `toast toast--${kind}`;
  const span = document.createElement('span');
  span.textContent = msg;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast-close';
  close.textContent = '×';
  close.setAttribute('aria-label', 'Fechar aviso');
  close.addEventListener('click', () => t.remove());
  t.append(span, close);
  region.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

const corusState = {
  open: false,
  preloaded: false,
  view: 'welcome',
  front: null,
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
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: cfg.timeZone,
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', hour12: false, weekday: 'short',
    }).formatToParts(new Date());
    const get = (t) => (parts.find((p) => p.type === t) || {}).value || '';
    if (holidays[`${get('year')}-${get('month')}-${get('day')}`]) return false;
    const dow = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[get('weekday')];
    const hour = Number(get('hour')) % 24;
    return cfg.openDays.includes(dow) && hour >= cfg.startHour && hour < cfg.endHour;
  } catch { return true; }
}

function makeEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (typeof text === 'string') el.textContent = text;
  return el;
}

function setCorusVisual(state) {
  const avatars = SITE_CONFIG.corus.avatars;
  const img = document.getElementById('corus-panel-img');
  const badge = document.getElementById('corus-status-badge');
  if (img && avatars[state] && img.getAttribute('src') !== avatars[state]) img.src = avatars[state];
  if (badge) {
    const d = I18N[lang].chat;
    badge.textContent = state === 'thinking' ? d.statusThinking
      : state === 'success' ? d.statusReady
        : state === 'standby' ? d.statusStandby : d.statusOnline;
  }
}

function matchIntent(raw) {
  const t = raw.toLowerCase();
  if (/site|landing|p[aá]gina|web|seo|website/.test(t)) return 'sites';
  if (/app|sistema|bot|jogo|game|api|autom|mobile/.test(t)) return 'apps';
  if (/pc|hardware|overclock|oc|temp|airflow|montagem|upgrade/.test(t)) return 'hardware';
  if (/social|insta|design|digital|identidade|template/.test(t)) return 'digital';
  if (/pre[cç]o|valor|quanto|or[cç]amento|custa|price|cost|quote/.test(t)) return 'pricing';
  if (/s[aá]bado|domingo|fim de semana|feriado|agenda|hor[aá]rio|saturday|sunday|weekend|holiday|schedule|hours/.test(t)) return 'agenda';
  return 'fallback';
}

function buildSummary() {
  const d = I18N[lang].chat;
  const front = corusState.front || 'software';
  const opts = d.triageOptions[front] || [];
  const detail = opts[corusState.detailIdx] || opts[0] || '';
  const cityLine = front === 'hardware' && corusState.city.trim()
    ? (lang === 'en-US' ? `\nCity/Area: ${corusState.city.trim()}` : `\nCidade/Bairro: ${corusState.city.trim()}`) : '';
  const noteLine = corusState.note.trim()
    ? (lang === 'en-US' ? `\nContext: ${corusState.note.trim()}` : `\nContexto: ${corusState.note.trim()}`) : '';
  return d.summaryTemplate
    .replace('{front}', d.frontLabels[front] || front)
    .replace('{detail}', detail)
    .replace('{cityLine}', cityLine)
    .replace('{noteLine}', noteLine);
}

let closeCorus = () => {};

function renderCorusBody() {
  const body = document.getElementById('chat-body');
  if (!body) return;
  const d = I18N[lang].chat;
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
        else { corusState.front = r.id; corusState.detailIdx = 0; corusState.customSummary = ''; runCorusTransition('triage'); }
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
    filmBtn.href = './index.html#filme';
    const faqBtn = makeEl('a', 'btn btn-ghost btn-sm', d.openFaq);
    faqBtn.href = './index.html#faq';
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
        corusState.detailIdx = idx; corusState.customSummary = '';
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
      ci.type = 'text'; ci.id = 'corus-city-input'; ci.placeholder = d.cityPlaceholder; ci.value = corusState.city;
      ci.addEventListener('input', () => { corusState.city = ci.value; corusState.customSummary = ''; });
      cf.append(cl, ci);
      box.appendChild(cf);
    }
    const nf = makeEl('div', 'corus-field');
    const nl = makeEl('label', '', d.noteLabel);
    nl.htmlFor = 'corus-note-input';
    const ni = makeEl('input', 'input');
    ni.type = 'text'; ni.id = 'corus-note-input'; ni.placeholder = d.notePlaceholder; ni.value = corusState.note;
    ni.addEventListener('input', () => { corusState.note = ni.value; corusState.customSummary = ''; });
    nf.append(nl, ni);
    box.appendChild(nf);
    const genBtn = makeEl('button', 'btn btn-primary btn-sm', d.buildSummaryBtn);
    genBtn.type = 'button';
    genBtn.addEventListener('click', () => { corusState.customSummary = ''; runCorusTransition('summary', 520); });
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
    restart.addEventListener('click', () => { corusState.front = null; corusState.city = ''; corusState.note = ''; corusState.customSummary = ''; runCorusTransition('welcome', 0); });
    nav.append(back, restart);
    body.appendChild(nav);
    const box = makeEl('div', 'corus-summary-box');
    const lbl = makeEl('label', 'corus-route-label', d.summaryTitle);
    lbl.htmlFor = 'corus-summary-ta';
    const ta = makeEl('textarea', 'corus-summary-textarea');
    ta.id = 'corus-summary-ta';
    ta.value = corusState.customSummary || buildSummary();
    const waBtn = makeEl('a', 'btn btn-primary btn-sm', d.sendWa);
    waBtn.target = '_blank'; waBtn.rel = 'noopener noreferrer';
    const syncWa = () => { waBtn.href = `${SITE_CONFIG.channels.whatsappBaseUrl}?text=${encodeURIComponent(ta.value.trim())}`; };
    syncWa();
    ta.addEventListener('input', () => { corusState.customSummary = ta.value; syncWa(); });
    const copyBtn = makeEl('button', 'btn btn-ghost btn-sm', d.copySummary);
    copyBtn.type = 'button';
    copyBtn.addEventListener('click', () => navigator.clipboard?.writeText(ta.value).then(() => showToast(d.copiedToast, 'ok')).catch(() => showToast(d.copiedToast, 'ok')));
    const schedBtn = makeEl('a', 'btn btn-ghost btn-sm', d.goSchedule);
    schedBtn.href = './index.html#agendamento';
    schedBtn.addEventListener('click', () => {
      try { sessionStorage.setItem('conditor.preselectFront.v1', corusState.front || 'software'); } catch { /* noop */ }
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
      { label: d.actionSchedule, href: './index.html#agendamento', ext: false },
      { label: d.actionWhatsApp, href: SITE_CONFIG.channels.whatsappBaseUrl, ext: true },
      { label: d.actionInstagram, href: SITE_CONFIG.channels.instagramUrl, ext: true },
    ];
    for (const l of links) {
      const a = makeEl('a', 'chat-action-link', l.label);
      a.href = l.href;
      if (l.ext) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      acts.appendChild(a);
    }
    bot.appendChild(acts);
    body.appendChild(bot);
  }
}

function runCorusTransition(nextView, delayMs = 460) {
  if (corusState.thinkingTimer) { clearTimeout(corusState.thinkingTimer); corusState.thinkingTimer = null; }
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (delayMs <= 0 || reduce) { corusState.view = nextView; renderCorusBody(); return; }
  corusState.view = 'thinking';
  renderCorusBody();
  corusState.thinkingTimer = setTimeout(() => { corusState.thinkingTimer = null; corusState.view = nextView; renderCorusBody(); }, delayMs);
}

function renderCorusChips() {
  const chipsWrap = document.getElementById('chat-chips');
  if (chipsWrap) {
    chipsWrap.replaceChildren();
    for (const chip of I18N[lang].chat.chips) {
      const b = makeEl('button', 'chat-chip', chip.label);
      b.type = 'button';
      b.addEventListener('click', () => { corusState.lastUserMsg = chip.label; corusState.lastIntent = chip.id; runCorusTransition('answer', 440); });
      chipsWrap.appendChild(b);
    }
  }
  const input = document.getElementById('chat-input');
  if (input) input.placeholder = I18N[lang].chat.placeholder;
  if (corusState.open) renderCorusBody();
}

function initCorus() {
  const trigger = document.getElementById('chat-trigger');
  const panel = document.getElementById('chat-panel');
  const closeBtn = document.getElementById('chat-close');
  const form = document.getElementById('chat-form');
  const input = document.getElementById('chat-input');
  if (!trigger || !panel || !closeBtn || !form || !input) return;

  const openChat = () => {
    if (!corusState.preloaded) {
      corusState.preloaded = true;
      Object.keys(SITE_CONFIG.corus.avatars).forEach((k) => {
        if (k === 'idle') return;
        const img = new Image(); img.decoding = 'async'; img.src = SITE_CONFIG.corus.avatars[k];
      });
    }
    corusState.open = true;
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    renderCorusBody();
    closeBtn.focus();
  };
  const closeChat = () => {
    if (corusState.thinkingTimer) { clearTimeout(corusState.thinkingTimer); corusState.thinkingTimer = null; }
    corusState.open = false;
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus();
  };
  closeCorus = closeChat;
  trigger.addEventListener('click', () => (panel.hidden ? openChat() : closeChat()));
  closeBtn.addEventListener('click', closeChat);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = input.value.trim();
    if (!val) return;
    input.value = '';
    corusState.lastUserMsg = val;
    corusState.lastIntent = matchIntent(val);
    runCorusTransition('answer', 480);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) closeChat(); });
  renderCorusChips();
}

function syncEmailModalLang() {
  const d = I18N[lang].emailModal;
  const a11y = I18N[lang].a11y;
  if (!d) return;
  const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setText('email-modal-title', d.title);
  setText('email-modal-desc', d.desc);
  setText('email-opt-gmail', d.gmail);
  setText('email-opt-outlook', d.outlook);
  setText('email-opt-mailto', d.defaultApp);
  setText('email-opt-copy', d.copy);
  const closeBtn = document.getElementById('email-modal-close');
  if (closeBtn && a11y) closeBtn.setAttribute('aria-label', a11y.modalClose);
}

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
    const d = I18N[lang].emailModal;
    const subj = subject || d.defaultSubject;
    const bodyParamGmail = body ? `&body=${encodeURIComponent(body)}` : '';
    const bodyParamStd = body ? `&body=${encodeURIComponent(body)}` : '';
    if (gmailBtn) gmailBtn.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(subj)}${bodyParamGmail}`;
    if (outlookBtn) outlookBtn.href = `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(email)}&subject=${encodeURIComponent(subj)}${bodyParamStd}`;
    if (mailtoBtn) mailtoBtn.href = `mailto:${email}?subject=${encodeURIComponent(subj)}${bodyParamStd}`;
    lastTrigger = triggerEl || document.activeElement;
    syncEmailModalLang();
    modal.hidden = false;
    if (closeBtn) closeBtn.focus();
  };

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
      const d = I18N[lang].emailModal;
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

function syncInstallModalLang() {
  const d = I18N[lang].install;
  const a11y = I18N[lang].a11y;
  if (!d) return;
  const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setText('install-modal-title', d.title);
  setText('install-modal-desc', d.desc);
  setText('install-ios-title', d.iosTitle);
  setText('install-ios-steps', d.iosSteps);
  setText('install-android-title', d.androidTitle);
  setText('install-android-steps', d.androidSteps);
  setText('install-native-btn', d.btnNative);
  const closeBtn = document.getElementById('install-modal-close');
  if (closeBtn && a11y) closeBtn.setAttribute('aria-label', a11y.modalClose);
  const headerBtn = document.getElementById('install-app-btn');
  if (headerBtn && a11y) headerBtn.setAttribute('aria-label', a11y.installApp);
}

function initInstallPwa() {
  const btnHeader = document.getElementById('install-app-btn');
  const modal = document.getElementById('install-modal-backdrop');
  const btnNative = document.getElementById('install-native-btn');
  const btnClose = document.getElementById('install-modal-close');
  let deferredPrompt = null;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (btnNative) btnNative.hidden = false;
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    if (modal) modal.hidden = true;
    showToast(I18N[lang].install.installedToast, 'ok');
  });

  const openModal = () => {
    if (!modal) return;
    if (btnNative) btnNative.hidden = !deferredPrompt;
    syncInstallModalLang();
    modal.hidden = false;
    if (btnClose) btnClose.focus();
  };
  const closeModal = () => {
    if (modal) modal.hidden = true;
    if (btnHeader && typeof btnHeader.focus === 'function') btnHeader.focus();
  };

  if (btnHeader) {
    btnHeader.addEventListener('click', async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        try { await deferredPrompt.userChoice; } catch { /* noop */ }
        deferredPrompt = null;
        if (btnNative) btnNative.hidden = true;
        return;
      }
      openModal();
    });
  }
  if (btnNative) {
    btnNative.addEventListener('click', async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt = null;
        closeModal();
      } else {
        showToast(I18N[lang].install.alreadyToast, 'info');
      }
    });
  }
  if (btnClose) btnClose.addEventListener('click', closeModal);
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hidden) closeModal();
  });
}

function registerServiceWorker() {
  if (!SITE_CONFIG.flags.enablePwa || !('serviceWorker' in navigator)) return;
  if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initBootLoader();
  initTheme();
  applyLang(lang);
  syncEmailModalLang();
  syncInstallModalLang();
  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) langBtn.addEventListener('click', () => {
    applyLang(lang === 'pt-BR' ? 'en-US' : 'pt-BR');
    syncEmailModalLang();
    syncInstallModalLang();
    renderCorusChips();
  });
  initFilters();
  init3DAndScroll();
  initPageAudio();
  initFeaturedCase();
  initCorus();
  initEmailModal();
  initInstallPwa();
  registerServiceWorker();
});
