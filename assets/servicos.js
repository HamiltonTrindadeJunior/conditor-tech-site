/**
 * Conditor Tecnologia — portfolio page controller (servicos.html).
 *
 * Mirrors the home page theme, language, synced gapless audio player, PWA install
 * flow, email composer, and Corus triage drawer (routing back to index.html),
 * while driving the 3D gyroscope emblem, scroll-linked marquee, and case filters.
 */

import { SITE_CONFIG, I18N } from './data.js';
import {
  LANG_KEY,
  writeStorage,
  getInitialTheme,
  getInitialLang,
  makeEl,
  runViewTransition,
  applyThemeToDocument,
  watchCrossTabPreferences,
  copyTextWithFallback,
  showToast as showSharedToast,
  isWithinBusinessHours,
  initBootLoader,
  initAmbientAudio,
  initEmailModal,
  initInstallPwa,
  initBackToTop,
  registerServiceWorker,
  bindTablistKeyboard,
} from './shared.js';

const PF_I18N = {
  'pt-BR': {
    title: 'Portfólio — Conditor Tecnologia',
    metaDesc: 'Portfólio da Conditor Tecnologia: conheça os cases da Magic Bakery e do Corgi Store em vídeo e acompanhe os próximos projetos em Sites, Landing Pages, Sistemas, Apps, Add-ons, Bots, Hardware & Overclock e Digital.',
    ogLocale: 'pt_BR',
    navHome: 'Início',
    navServices: 'Portfólio',
    navSchedule: 'Agendar',
    navMusic: 'Som',
    navApp: 'App',
    marqueeActive: 'PORTFÓLIO ATIVO',
    marqueeSites: 'SITES',
    marqueeSystems: 'SISTEMAS',
    eyebrow: 'PORTFÓLIO CONDITOR · ATIVO & EM EXPANSÃO',
    heroTitle: 'Projetos entregues e portfólio em expansão.',
    heroLead: 'Conheça os projetos já publicados pela Conditor em Sites, Landing Pages, Sistemas, Apps, Add-ons, Bots, Hardware & Overclock e Digital — com os cases da Magic Bakery e do Corgi Store no ar e novas entregas entrando continuamente.',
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
    corgiDesc: 'Addon open source para Blender 4.2 que prepara conteúdo personalizado de The Sims 4 e gera arquivos prontos para o Sims 4 Studio, criado pela Conditor.',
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
    navAria: 'Navegação principal',
    filtersAria: 'Filtrar projetos do portfólio',
    logoHomeAria: 'Conditor Tecnologia — voltar ao início',
    audioVolumeAria: 'Volume da música ambiente',
    corusOpenAria: 'Abrir guia rápido',
    corusCloseAria: 'Fechar guia rápido',
    chatInputAria: 'Pergunta',
    skipToContent: 'Pular para o conteúdo principal',
    proverb: '“Consagre ao Senhor tudo o que você faz, e os seus planos serão bem-sucedidos.” — Provérbios 16:3',
    holiday: 'Feliz Natal e um próspero Ano Novo.',
    builtBy: 'Site criado pela própria Conditor Soluções Tecnológicas.',
    copyright: '© {year} Conditor Soluções Tecnológicas. Todos os direitos reservados.',
  },
  'en-US': {
    title: 'Portfolio — Conditor Tecnologia',
    metaDesc: 'Conditor Tecnologia portfolio: watch the Magic Bakery and Corgi Store video cases and follow upcoming work across Websites, Landing Pages, Systems, Apps, Add-ons, Bots, Hardware & Overclocking and Digital.',
    ogLocale: 'en_US',
    navHome: 'Home',
    navServices: 'Portfolio',
    navSchedule: 'Schedule',
    navMusic: 'Audio',
    navApp: 'App',
    marqueeActive: 'LIVE PORTFOLIO',
    marqueeSites: 'WEBSITES',
    marqueeSystems: 'SYSTEMS',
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
    navAria: 'Main navigation',
    filtersAria: 'Filter portfolio projects',
    logoHomeAria: 'Conditor Tecnologia — back to home',
    audioVolumeAria: 'Ambient music volume',
    corusOpenAria: 'Open quick guide',
    corusCloseAria: 'Close quick guide',
    chatInputAria: 'Question',
    skipToContent: 'Skip to main content',
    proverb: '“Commit to the Lord whatever you do, and he will establish your plans.” — Proverbs 16:3',
    holiday: 'Merry Christmas and a Happy New Year.',
    builtBy: 'Website built in-house by Conditor Soluções Tecnológicas.',
    copyright: '© {year} Conditor Soluções Tecnológicas. All rights reserved.',
  },
};

let lang = getInitialLang();
let audioHooks = { updateButtonLabel: () => {}, pauseForVideo: () => false, resumeAfterVideo: () => {} };
let emailApi = { syncLanguage: () => {} };
let installApi = { syncLanguage: () => {} };
let backToTopApi = { syncLanguage: () => {} };

function showToast(msg, kind = 'ok') {
  showSharedToast(msg, kind, lang);
}

function applyTheme(t, persist = true) {
  applyThemeToDocument(t, { persist, lang });
}

function initTheme() {
  applyTheme(getInitialTheme(), false);
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      runViewTransition(() => applyTheme(next, true));
    });
  }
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

function applyLang(nextLang, persist = true) {
  lang = nextLang === 'en-US' ? 'en-US' : 'pt-BR';
  if (persist) writeStorage(LANG_KEY, lang);
  const d = PF_I18N[lang];
  document.documentElement.lang = lang;
  document.title = d.title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && d.metaDesc) metaDesc.setAttribute('content', d.metaDesc);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', d.title);
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc && d.metaDesc) ogDesc.setAttribute('content', d.metaDesc);
  const ogLocale = document.querySelector('meta[property="og:locale"]');
  if (ogLocale && d.ogLocale) ogLocale.setAttribute('content', d.ogLocale);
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
  applyTheme(document.documentElement.getAttribute('data-theme') || 'dark', false);
  audioHooks.updateButtonLabel();
  emailApi.syncLanguage();
  installApi.syncLanguage();
  backToTopApi.syncLanguage();
  renderSlots();
  renderCorusChips();
  if (corusState.open) renderCorusBody();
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
  const gyroReadout = document.getElementById('pf-gyro-readout');
  const heroBg = document.querySelector('.hero-grid-bg');
  const videoFrames = document.querySelectorAll('.pf-video-frame');
  const header = document.querySelector('.site-header');
  const marquee = document.getElementById('pf-marquee-track');
  const bar = document.getElementById('scroll-progress');
  const glow = document.getElementById('cursor-glow');
  const dot = document.getElementById('cursor-dot');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  const defaultReadout = 'CONDITOR // 3D CORE · INTERACTIVE';
  const fmtDeg = (v) => {
    const r = Math.round(v);
    return `${r >= 0 ? '+' : '-'}${String(Math.abs(r)).padStart(2, '0')}°`;
  };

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
      if (gyroReadout) gyroReadout.textContent = `CONDITOR // 3D CORE · RX ${fmtDeg(rx)} · RY ${fmtDeg(ry)}`;
      if (dot) dot.classList.toggle('is-hover', Boolean(e.target && e.target.closest && e.target.closest('a, button')));
    }, { passive: true });
    document.addEventListener('pointerleave', () => {
      if (gyroReadout) gyroReadout.textContent = defaultReadout;
    });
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
    copyBtn.addEventListener('click', async () => {
      const ok = await copyTextWithFallback(ta.value);
      showToast(ok ? d.copiedToast : I18N[lang].emailModal.copyFallbackToast, ok ? 'ok' : 'info');
    });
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

document.addEventListener('DOMContentLoaded', () => {
  initBootLoader([
    { p: 32, t: 'INIT // PORTFOLIO', d: 90 },
    { p: 74, t: 'LOAD // 3D BLUEPRINTS', d: 280 },
    { p: 100, t: 'STATUS // READY', d: 520 },
  ], 720);
  initTheme();
  emailApi = initEmailModal({ getLang: () => lang, syncStaticLabels: true });
  installApi = initInstallPwa({ getLang: () => lang, syncStaticLabels: true });
  audioHooks = initAmbientAudio({ getLang: () => lang, bootDurationMs: 720 });
  backToTopApi = initBackToTop({ getLang: () => lang });
  applyLang(lang, false);

  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) {
    langBtn.addEventListener('click', () => {
      runViewTransition(() => applyLang(lang === 'pt-BR' ? 'en-US' : 'pt-BR', true));
    });
  }

  watchCrossTabPreferences({
    onTheme: (nextTheme) => applyTheme(nextTheme, false),
    onLang: (nextLang) => applyLang(nextLang, false),
  });

  initFilters();
  bindTablistKeyboard(document);
  init3DAndScroll();
  initFeaturedCase();
  initCorus();
  registerServiceWorker();
});
