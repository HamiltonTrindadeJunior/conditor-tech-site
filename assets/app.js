/**
 * Conditor Tecnologia — Controlador Principal da Interface
 * ----------------------------------------------------------------------------
 * - Tema Dark-first (#0B0D10) / Light (#F4F5F7) com localStorage seguro
 *   e suporte à View Transitions API (com AbortError guard + reduced motion)
 * - Troca instantânea de idioma (pt-BR <-> en-US) sem recarregar a página,
 *   preservando integralmente estado do formulário, agenda e tema
 * - Menu mobile drawer acessível com focus trap e Esc
 * - Esquema interativo do Hero e filtros da vitrine de frentes
 * - Carregamento modular do motor de agendamento
 */

import { SITE_CONFIG, I18N } from './data.js';

const THEME_KEY = 'conditor.theme.v1';
const LANG_KEY = 'conditor.lang.v1';

let currentLang = 'pt-BR';
let schedulerApi = null;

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
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark'; // Dark-first oficial Conditor
}

function getInitialLang() {
  const saved = readStorage(LANG_KEY);
  if (saved === 'pt-BR' || saved === 'en-US') return saved;
  return 'pt-BR';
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

  setTimeout(() => {
    if (toast.parentNode) toast.remove();
  }, 5500);
}

function runViewTransition(fn) {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && typeof document.startViewTransition === 'function') {
    try {
      const t = document.startViewTransition(fn);
      if (t && t.finished) {
        t.finished.catch((err) => {
          if (err && err.name === 'AbortError') return;
        });
      }
      return;
    } catch {
      // Fallback instantâneo
    }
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

function applyLanguage(lang) {
  currentLang = lang === 'en-US' ? 'en-US' : 'pt-BR';
  const d = I18N[currentLang];
  document.documentElement.lang = currentLang;
  writeStorage(LANG_KEY, currentLang);

  // Metadados SEO dinâmicos
  document.title = d.meta.title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', d.meta.description);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', d.meta.title);
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', d.meta.description);
  const ogLocale = document.querySelector('meta[property="og:locale"]');
  if (ogLocale) ogLocale.setAttribute('content', d.meta.ogLocale);

  // Textos declarativos via data-i18n
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const val = lookupKey(d, el.dataset.i18n);
    if (typeof val === 'string') {
      el.textContent = val.replace('{year}', String(new Date().getFullYear()));
    }
  });

  // Placeholders via data-i18n-placeholder
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const val = lookupKey(d, el.dataset.i18nPlaceholder);
    if (typeof val === 'string') el.setAttribute('placeholder', val);
  });

  // Atributos aria-label via data-i18n-aria
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const val = lookupKey(d, el.dataset.i18nAria);
    if (typeof val === 'string') el.setAttribute('aria-label', val);
  });

  // Botão idioma
  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) {
    langBtn.textContent = currentLang === 'pt-BR' ? 'EN' : 'PT';
    langBtn.setAttribute('aria-label', d.a11y.langSwitch);
  }

  // Atualiza rótulo acessível do botão de tema
  applyTheme(document.documentElement.getAttribute('data-theme') || 'dark');

  // Re-renderiza listas dinâmicas (deliverables, facts)
  renderFrontDeliverables();
  renderFounderFacts();
  updateHeroSchematic(activeSchematic);

  if (schedulerApi) schedulerApi.refreshLanguage();
}

function renderFrontDeliverables() {
  const d = I18N[currentLang];
  for (const front of SITE_CONFIG.fronts) {
    const ul = document.querySelector(`[data-deliverables="${front.id}"]`);
    if (!ul) continue;
    ul.replaceChildren();
    for (const item of d.fronts.items[front.id].deliverables) {
      const li = document.createElement('li');
      li.textContent = item;
      ul.appendChild(li);
    }
  }
}

function renderFounderFacts() {
  const grid = document.getElementById('founder-facts');
  if (!grid) return;
  const facts = I18N[currentLang].founder.facts;
  grid.replaceChildren();
  for (const f of facts) {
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

let activeSchematic = 'software';

function updateHeroSchematic(frontId) {
  activeSchematic = frontId;
  const d = I18N[currentLang].hero;
  const map = {
    software: {
      title: d.schematicSoftwareTitle,
      sub: d.schematicSoftwareSub,
      s1: d.schematicSoftwareSpec1,
      s2: d.schematicSoftwareSpec2,
      idx: '01 / 03',
    },
    hardware: {
      title: d.schematicHardwareTitle,
      sub: d.schematicHardwareSub,
      s1: d.schematicHardwareSpec1,
      s2: d.schematicHardwareSpec2,
      idx: '02 / 03',
    },
    digital: {
      title: d.schematicDigitalTitle,
      sub: d.schematicDigitalSub,
      s1: d.schematicDigitalSpec1,
      s2: d.schematicDigitalSpec2,
      idx: '03 / 03',
    },
  };
  const info = map[frontId] || map.software;
  const elTitle = document.getElementById('sch-readout-title');
  const elSub = document.getElementById('sch-readout-sub');
  const elS1 = document.getElementById('sch-readout-s1');
  const elS2 = document.getElementById('sch-readout-s2');
  const elIdx = document.getElementById('sch-readout-idx');
  if (elTitle) elTitle.textContent = info.title;
  if (elSub) elSub.textContent = info.sub;
  if (elS1) elS1.textContent = info.s1;
  if (elS2) elS2.textContent = info.s2;
  if (elIdx) elIdx.textContent = info.idx;

  document.querySelectorAll('[data-schematic-tab]').forEach((tab) => {
    const isAct = tab.dataset.schematicTab === frontId;
    tab.setAttribute('aria-selected', String(isAct));
    tab.classList.toggle('is-active', isAct);
  });
  document.querySelectorAll('[data-schematic-node]').forEach((node) => {
    node.classList.toggle('is-active', node.dataset.schematicNode === frontId);
  });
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
    if (openRaf) {
      cancelAnimationFrame(openRaf);
      openRaf = 0;
    }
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
  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeDrawer);
  });

  document.addEventListener('keydown', (e) => {
    if (drawer.hidden) return;
    if (e.key === 'Escape') {
      closeDrawer();
      return;
    }
    if (e.key === 'Tab') {
      const items = [...drawer.querySelectorAll(focusableSel)];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}

function initScrollProgress() {
  const bar = document.getElementById('scroll-progress');
  if (!bar) return;
  let ticking = false;
  const update = () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    const pct = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
    bar.style.transform = `scaleX(${pct})`;
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}

async function ensureSchedulerLoaded() {
  if (schedulerApi) return schedulerApi;
  const mod = await import('./scheduler.js');
  schedulerApi = mod.initScheduler({
    getLang: () => currentLang,
    showToast,
  });
  return schedulerApi;
}

function initLazyScheduler() {
  const section = document.getElementById('agendamento');
  if (!section) return;

  // Ativa imediatamente se houver hash ou clique em âncora de agendamento
  if (window.location.hash === '#agendamento') {
    ensureSchedulerLoaded();
    return;
  }

  let loaded = false;
  const load = () => {
    if (loaded) return;
    loaded = true;
    ensureSchedulerLoaded();
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(load, { timeout: 900 });
  } else {
    setTimeout(load, 250);
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        load();
        io.disconnect();
      }
    }, { rootMargin: '320px 0px' });
    io.observe(section);
  } else {
    load();
  }

  // Botões "Solicitar conversa: [Frente]" carregam imediatamente e pré-selecionam a frente
  document.querySelectorAll('[data-select-front]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const f = btn.dataset.selectFront;
      const api = await ensureSchedulerLoaded();
      if (api) api.selectFront(f);
    });
  });

  document.querySelectorAll('a[href="#agendamento"]').forEach((a) => {
    a.addEventListener('click', () => { load(); });
  });
}

function registerServiceWorker() {
  if (!SITE_CONFIG.flags.enablePwa || !('serviceWorker' in navigator)) return;
  if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return;
  }
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* noop */ });
  });
}

// Boot
document.addEventListener('DOMContentLoaded', () => {
  currentLang = getInitialLang();
  applyTheme(getInitialTheme());
  applyLanguage(currentLang);

  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      runViewTransition(() => applyTheme(next));
    });
  }

  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) {
    langBtn.addEventListener('click', () => {
      const next = currentLang === 'pt-BR' ? 'en-US' : 'pt-BR';
      runViewTransition(() => applyLanguage(next));
    });
  }

  document.querySelectorAll('[data-schematic-tab]').forEach((tab) => {
    tab.addEventListener('click', () => updateHeroSchematic(tab.dataset.schematicTab));
  });
  document.querySelectorAll('[data-schematic-node]').forEach((node) => {
    node.addEventListener('click', () => updateHeroSchematic(node.dataset.schematicNode));
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        updateHeroSchematic(node.dataset.schematicNode);
      }
    });
  });

  initFrontFilters();
  initMobileDrawer();
  initScrollProgress();
  initLazyScheduler();
  registerServiceWorker();
});
