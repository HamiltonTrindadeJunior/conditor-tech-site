/**
 * Conditor Tecnologia — Motor Interativo de Agendamento de Conversa Técnica
 * ----------------------------------------------------------------------------
 * - Calendário navegável em America/Sao_Paulo via Intl.DateTimeFormat
 * - Navegação por teclado com setas (ArrowLeft/Right/Up/Down, Home/End)
 * - Verificação opcional de CEP (ViaCEP) para Hardware & Overclock com
 *   AbortController, timeout explícito e descarte de respostas atrasadas
 * - Validação acessível (novalidate), revisão editável, QR Code SVG local
 * - Encaminhamento seguro para WhatsApp (wa.me/5511993461802?text=...),
 *   cópia com fallback manual e opção alternativa por e-mail
 * - Botão Limpar aborta requisições ativas e preserva idioma e tema
 */

import { SITE_CONFIG, I18N } from './data.js';
import { renderQRSvgElement } from './qrcode.js';

const STORAGE_KEY = 'conditor.scheduler.v1';

/** Retorna {year, month (0..11), day (1..31), iso} no fuso America/Sao_Paulo */
function getTodaySP() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SITE_CONFIG.schedule.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = Number(parts.find((p) => p.type === 'year').value);
  const m = Number(parts.find((p) => p.type === 'month').value) - 1;
  const d = Number(parts.find((p) => p.type === 'day').value);
  return { year: y, month: m, day: d, iso: toISO(y, m, d) };
}

function toISO(y, m, d) {
  return `${String(y).padStart(4, '0')}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function parseISO(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 15, 0, 0));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return { year: y, month: m - 1, day: d, date: dt };
}

function formatReadableDate(iso, lang) {
  const parsed = parseISO(iso);
  if (!parsed) return '';
  return new Intl.DateTimeFormat(lang, {
    timeZone: SITE_CONFIG.schedule.timeZone,
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed.date);
}

function formatMonthLabel(year, month, lang) {
  const dt = new Date(Date.UTC(year, month, 15, 15, 0, 0));
  const raw = new Intl.DateTimeFormat(lang, {
    timeZone: SITE_CONFIG.schedule.timeZone,
    month: 'long',
    year: 'numeric',
  }).format(dt);
  return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : raw;
}

function getDateBlockReason(iso, lang = 'pt-BR') {
  const parsed = parseISO(iso);
  if (!parsed) return { blocked: true, type: 'invalid', label: '' };
  const spToday = getTodaySP();
  if (iso < spToday.iso) return { blocked: true, type: 'past', label: '' };
  if (SITE_CONFIG.schedule.blockSundays && parsed.date.getUTCDay() === 0) {
    return { blocked: true, type: 'sunday', label: '' };
  }
  if (SITE_CONFIG.schedule.blockSaturdays && parsed.date.getUTCDay() === 6) {
    return { blocked: true, type: 'saturday', label: '' };
  }
  const hol = SITE_CONFIG.schedule.holidays && SITE_CONFIG.schedule.holidays[iso];
  if (hol) {
    return { blocked: true, type: 'holiday', label: hol[lang] || hol['pt-BR'] || '' };
  }
  if (parsed.month === 11 && parsed.day === 31) {
    return { blocked: true, type: 'holiday', label: lang === 'en-US' ? "New Year's Eve" : 'Véspera de Ano Novo' };
  }
  return { blocked: false, type: 'open', label: '' };
}

function safeLoadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== 'object') return {};
    const validFronts = new Set(SITE_CONFIG.fronts.map((f) => f.id));
    const dateOk = typeof obj.dateIso === 'string' && !getDateBlockReason(obj.dateIso).blocked;
    return {
      front: validFronts.has(obj.front) ? obj.front : 'software',
      name: typeof obj.name === 'string' ? obj.name.slice(0, 120) : '',
      contact: typeof obj.contact === 'string' ? obj.contact.slice(0, 140) : '',
      scope: typeof obj.scope === 'string' ? obj.scope.slice(0, 1000) : '',
      notes: typeof obj.notes === 'string' ? obj.notes.slice(0, 500) : '',
      cep: typeof obj.cep === 'string' ? obj.cep.replace(/\D/g, '').slice(0, 8) : '',
      dateIso: dateOk ? obj.dateIso : '',
      slot: typeof obj.slot === 'string' && SITE_CONFIG.schedule.timeSlots.includes(obj.slot) ? obj.slot : '',
    };
  } catch {
    return {};
  }
}

function safeSaveState(st) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      front: st.front,
      name: st.name,
      contact: st.contact,
      scope: st.scope,
      notes: st.notes,
      cep: st.cep,
      dateIso: st.dateIso,
      slot: st.slot,
    }));
  } catch {
    // Armazenamento indisponível ou bloqueado — segue em memória
  }
}

function isHardwareCepCovered(cepDigits, cityRaw, ufRaw) {
  const uf = String(ufRaw || '').toUpperCase();
  if (uf && uf !== SITE_CONFIG.hardwareCoverage.state) return false;
  const city = String(cityRaw || '').toLowerCase().trim();
  if (city && SITE_CONFIG.hardwareCoverage.validCities.includes(city)) return true;
  const prefix = Number(cepDigits.slice(0, 5));
  if (!Number.isFinite(prefix)) return false;
  return SITE_CONFIG.hardwareCoverage.ranges.some(([min, max]) => prefix >= min && prefix <= max);
}

export function initScheduler({ getLang, showToast, openEmailModal }) {
  const form = document.getElementById('scheduler-form');
  if (!form) return null;

  const today = getTodaySP();
  const persisted = safeLoadState();

  const state = {
    front: persisted.front || 'software',
    name: persisted.name || '',
    contact: persisted.contact || '',
    scope: persisted.scope || '',
    notes: persisted.notes || '',
    cep: persisted.cep || '',
    cepSummary: '',
    cepState: 'idle', // idle | loading | inside | outside | error
    dateIso: persisted.dateIso || '',
    slot: persisted.slot || '',
    viewYear: today.year,
    viewMonth: today.month,
    messageDirty: false,
    manualMessage: '',
    submitting: false,
  };

  if (state.dateIso) {
    const p = parseISO(state.dateIso);
    if (p) {
      state.viewYear = p.year;
      state.viewMonth = p.month;
    }
  }

  let cepAbort = null;
  let cepReqId = 0;

  // Referências DOM
  const els = {
    radios: [...form.querySelectorAll('input[name="front"]')],
    name: document.getElementById('sch-name'),
    contact: document.getElementById('sch-contact'),
    scope: document.getElementById('sch-scope'),
    notes: document.getElementById('sch-notes'),
    cepBox: document.getElementById('cep-box'),
    cepInput: document.getElementById('sch-cep'),
    cepBtn: document.getElementById('cep-check-btn'),
    cepStatus: document.getElementById('cep-status'),
    calMonth: document.getElementById('cal-month-label'),
    calPrev: document.getElementById('cal-prev'),
    calNext: document.getElementById('cal-next'),
    calWeekdays: document.getElementById('cal-weekdays'),
    calGrid: document.getElementById('cal-grid'),
    slotsGrid: document.getElementById('slots-grid'),
    selectedDateOut: document.getElementById('selected-date-out'),
    selectedSlotOut: document.getElementById('selected-slot-out'),
    validationBanner: document.getElementById('validation-banner'),
    reviewFront: document.getElementById('rkv-front'),
    reviewCoverage: document.getElementById('rkv-coverage'),
    reviewWhen: document.getElementById('rkv-when'),
    reviewMessage: document.getElementById('review-message'),
    mobileStripText: document.getElementById('mobile-strip-text'),
    btnWhatsApp: document.getElementById('btn-whatsapp'),
    btnCopy: document.getElementById('btn-copy'),
    btnEmail: document.getElementById('btn-email'),
    btnClear: document.getElementById('btn-clear'),
    qrContainer: document.getElementById('qr-container'),
    errName: document.getElementById('err-name'),
    errContact: document.getElementById('err-contact'),
    errScope: document.getElementById('err-scope'),
    errDate: document.getElementById('err-date'),
    errSlot: document.getElementById('err-slot'),
    errFront: document.getElementById('err-front'),
  };

  function dict() {
    return I18N[getLang()] || I18N['pt-BR'];
  }

  function getFrontTitle(frontId) {
    const key = frontId === 'software' ? 'filterSoftware' : frontId === 'hardware' ? 'filterHardware' : 'filterDigital';
    return dict().fronts[key];
  }

  function getFrontCoverage(frontId) {
    return dict().fronts.items[frontId]?.coverage || '';
  }

  function formatCep(digits) {
    const d = digits.replace(/\D/g, '').slice(0, 8);
    return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
  }

  function buildMessage() {
    const d = dict();
    const tpl = d.scheduler.messageTemplate;
    const lines = [tpl.greeting, ''];
    lines.push(`${tpl.front}: ${getFrontTitle(state.front)}`);
    lines.push(`${tpl.coverage}: ${getFrontCoverage(state.front)}`);
    if (state.name.trim()) lines.push(`${tpl.name}: ${state.name.trim()}`);
    if (state.contact.trim()) lines.push(`${tpl.contact}: ${state.contact.trim()}`);
    if (state.front === 'hardware' && (state.cepSummary || state.cep)) {
      lines.push(`${tpl.location}: ${state.cepSummary || formatCep(state.cep)}`);
    }
    if (state.dateIso) {
      const readable = formatReadableDate(state.dateIso, getLang());
      const slotPart = state.slot ? ` · ${state.slot}` : '';
      lines.push(`${tpl.schedule}: ${readable}${slotPart} ${tpl.tzNote}`);
    }
    if (state.scope.trim()) {
      lines.push(`${tpl.scope}: ${state.scope.trim()}`);
    }
    if (state.notes.trim()) {
      lines.push(`${tpl.notes}: ${state.notes.trim()}`);
    }
    lines.push('');
    lines.push(tpl.pricing);
    return lines.join('\n');
  }

  function activeMessage() {
    return state.messageDirty ? state.manualMessage : buildMessage();
  }

  function buildWhatsAppUrl(msg) {
    return `${SITE_CONFIG.channels.whatsappBaseUrl}?text=${encodeURIComponent(msg)}`;
  }

  function buildCompactQrUrl() {
    // Mantém o QR enxuto para leitura instantânea (versão <= 14) mesmo se o escopo for longo
    const full = buildWhatsAppUrl(activeMessage());
    if (new TextEncoder().encode(full).length <= 440) return full;
    const d = dict().scheduler.messageTemplate;
    const shortLines = [
      d.greeting,
      `${d.front}: ${getFrontTitle(state.front)}`,
      state.name.trim() ? `${d.name}: ${state.name.trim()}` : '',
      state.dateIso ? `${d.schedule}: ${formatReadableDate(state.dateIso, getLang())}${state.slot ? ` ${state.slot}` : ''}` : '',
      d.pricing,
    ].filter(Boolean).join('\n');
    return buildWhatsAppUrl(shortLines);
  }

  function updateCepUI() {
    const isHw = state.front === 'hardware';
    els.cepBox.hidden = !isHw;
    if (!isHw) return;
    els.cepStatus.className = 'cep-status';
    if (state.cepState === 'inside') els.cepStatus.classList.add('is-inside');
    else if (state.cepState === 'outside' || state.cepState === 'error') els.cepStatus.classList.add('is-outside');
  }

  function abortCepRequest() {
    if (cepAbort) {
      cepAbort.abort();
      cepAbort = null;
    }
    cepReqId++;
  }

  function resetCepFeedback() {
    abortCepRequest();
    state.cepState = 'idle';
    state.cepSummary = '';
    if (els.cepStatus) {
      els.cepStatus.textContent = dict().scheduler.cepHint;
      els.cepStatus.className = 'cep-status';
    }
  }

  async function checkCep() {
    const d = dict().scheduler;
    const digits = (els.cepInput.value || '').replace(/\D/g, '');
    state.cep = digits;
    safeSaveState(state);

    abortCepRequest();
    if (digits.length !== 8) {
      state.cepState = 'error';
      state.cepSummary = '';
      els.cepStatus.textContent = d.cepStatusInvalid;
      els.cepStatus.className = 'cep-status is-error';
      return;
    }

    const reqId = ++cepReqId;
    const controller = new AbortController();
    cepAbort = controller;
    const timeoutId = setTimeout(() => controller.abort(), 7000);

    state.cepState = 'loading';
    els.cepStatus.textContent = d.cepChecking;
    els.cepStatus.className = 'cep-status';
    els.cepBtn.disabled = true;

    try {
      const resp = await fetch(`https://viacep.com.br/ws/${digits}/json/`, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (reqId !== cepReqId) return;
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      if (reqId !== cepReqId) return;
      if (!data || typeof data !== 'object' || data.erro) {
        state.cepState = 'error';
        state.cepSummary = `${formatCep(digits)}`;
        els.cepStatus.textContent = d.cepStatusNotFound;
        els.cepStatus.className = 'cep-status is-error';
        return;
      }
      const city = String(data.localidade || '').trim();
      const uf = String(data.uf || '').trim();
      const covered = isHardwareCepCovered(digits, city, uf);
      state.cepState = covered ? 'inside' : 'outside';
      state.cepSummary = `${formatCep(digits)} — ${city}/${uf}`;
      els.cepStatus.textContent = (covered ? d.cepStatusInside : d.cepStatusOutside)
        .replace('{city}', city || '-')
        .replace('{uf}', uf || '-');
      els.cepStatus.className = `cep-status ${covered ? 'is-inside' : 'is-outside'}`;
      if (!state.messageDirty) updateReview();
    } catch (err) {
      if (reqId !== cepReqId) return;
      state.cepState = 'error';
      state.cepSummary = formatCep(digits);
      els.cepStatus.textContent = d.cepStatusNetwork;
      els.cepStatus.className = 'cep-status is-error';
      if (err && err.name !== 'AbortError') {
        // Silencioso no console, feedback visível já exibido acima
      }
    } finally {
      clearTimeout(timeoutId);
      if (reqId === cepReqId) {
        els.cepBtn.disabled = false;
        cepAbort = null;
      }
    }
  }

  function renderWeekdays() {
    els.calWeekdays.replaceChildren();
    for (const wd of dict().scheduler.weekdays) {
      const span = document.createElement('span');
      span.className = 'cal-weekday';
      span.textContent = wd;
      els.calWeekdays.appendChild(span);
    }
  }

  function renderCalendar() {
    const lang = getLang();
    const d = dict().scheduler;
    const spToday = getTodaySP();
    els.calMonth.textContent = formatMonthLabel(state.viewYear, state.viewMonth, lang);

    // Bloqueia voltar antes do mês atual
    const isCurrentMonth = state.viewYear === spToday.year && state.viewMonth === spToday.month;
    els.calPrev.disabled = isCurrentMonth;

    const firstDay = new Date(Date.UTC(state.viewYear, state.viewMonth, 1, 12, 0, 0)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(state.viewYear, state.viewMonth + 1, 0, 12, 0, 0)).getUTCDate();

    els.calGrid.replaceChildren();
    for (let i = 0; i < firstDay; i++) {
      const empty = document.createElement('span');
      empty.className = 'cal-empty';
      empty.setAttribute('aria-hidden', 'true');
      els.calGrid.appendChild(empty);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toISO(state.viewYear, state.viewMonth, day);
      const reason = getDateBlockReason(iso, lang);
      const isDisabled = reason.blocked;
      const isToday = iso === spToday.iso;
      const isSelected = iso === state.dateIso && !isDisabled;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cal-day';
      if (isToday) btn.classList.add('is-today');
      if (isSelected) btn.classList.add('is-selected');
      if (reason.type === 'holiday') btn.classList.add('is-holiday');
      if (reason.type === 'sunday') btn.classList.add('is-sunday');
      if (reason.type === 'saturday') btn.classList.add('is-saturday');
      btn.dataset.iso = iso;
      btn.textContent = String(day);
      btn.disabled = isDisabled;
      btn.setAttribute('aria-pressed', String(isSelected));
      let statusLabel = d.dayAvailable;
      if (reason.type === 'past') statusLabel = d.dayPast;
      else if (reason.type === 'sunday') statusLabel = d.daySunday;
      else if (reason.type === 'saturday') statusLabel = d.daySaturday;
      else if (reason.type === 'holiday') {
        statusLabel = d.dayHoliday.replace('{name}', reason.label);
        btn.title = reason.label;
      }
      btn.setAttribute('aria-label', `${day} — ${formatReadableDate(iso, lang)}, ${statusLabel}`);
      if (isToday) btn.setAttribute('aria-current', 'date');

      btn.addEventListener('click', () => {
        if (isDisabled) return;
        state.dateIso = iso;
        clearFieldError(els.errDate);
        safeSaveState(state);
        renderCalendar();
        updateReview();
      });

      btn.addEventListener('keydown', (e) => {
        let delta = 0;
        if (e.key === 'ArrowLeft') delta = -1;
        else if (e.key === 'ArrowRight') delta = 1;
        else if (e.key === 'ArrowUp') delta = -7;
        else if (e.key === 'ArrowDown') delta = 7;
        else return;
        e.preventDefault();
        const cur = parseISO(iso);
        const nextDt = new Date(cur.date.getTime() + delta * 86400000);
        const ny = nextDt.getUTCFullYear();
        const nm = nextDt.getUTCMonth();
        const nd = nextDt.getUTCDate();
        const nextIso = toISO(ny, nm, nd);
        if (nextIso < spToday.iso) return;
        state.viewYear = ny;
        state.viewMonth = nm;
        renderCalendar();
        const target = els.calGrid.querySelector(`button[data-iso="${nextIso}"]`);
        if (target) target.focus();
      });

      els.calGrid.appendChild(btn);
    }
  }

  function renderSlots() {
    els.slotsGrid.replaceChildren();
    for (const slot of SITE_CONFIG.schedule.timeSlots) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'slot-btn';
      btn.textContent = slot;
      btn.setAttribute('aria-pressed', String(state.slot === slot));
      btn.setAttribute('aria-label', `${slot} — ${dict().scheduler.slotAvailable}`);
      btn.addEventListener('click', () => {
        state.slot = slot;
        clearFieldError(els.errSlot);
        safeSaveState(state);
        renderSlots();
        updateReview();
      });
      els.slotsGrid.appendChild(btn);
    }
  }

  function updateReview() {
    const d = dict().scheduler;
    const lang = getLang();
    const frontTitle = getFrontTitle(state.front);
    const cov = getFrontCoverage(state.front);
    const whenText = state.dateIso
      ? `${formatReadableDate(state.dateIso, lang)}${state.slot ? ` · ${state.slot}` : ''}`
      : d.reviewNone;

    els.selectedDateOut.textContent = state.dateIso ? formatReadableDate(state.dateIso, lang) : d.noDateSelected;
    els.selectedSlotOut.textContent = state.slot ? state.slot : d.noSlotSelected;

    els.reviewFront.textContent = frontTitle;
    els.reviewCoverage.textContent = cov;
    els.reviewWhen.textContent = whenText;

    const msg = activeMessage();
    if (!state.messageDirty) {
      els.reviewMessage.value = msg;
    }

    els.mobileStripText.textContent = `${frontTitle}${state.dateIso ? ` · ${whenText}` : ''}`;

    const qrUrl = buildCompactQrUrl();
    const svg = renderQRSvgElement(qrUrl, { label: dict().a11y.qrLabel, sizePx: 104 });
    els.qrContainer.replaceChildren(svg);
  }

  function clearFieldError(el, inputEl) {
    if (el) el.textContent = '';
    if (inputEl) inputEl.removeAttribute('aria-invalid');
    const anyLeft = [els.errFront, els.errName, els.errContact, els.errScope, els.errDate, els.errSlot]
      .some((node) => node && node.textContent.trim().length > 0);
    if (!anyLeft && els.validationBanner) {
      els.validationBanner.hidden = true;
      els.validationBanner.textContent = '';
    }
  }

  function setFieldError(el, msg, inputEl) {
    if (el) el.textContent = msg;
    if (inputEl) inputEl.setAttribute('aria-invalid', 'true');
  }

  function clearAllErrors() {
    clearFieldError(els.errFront);
    clearFieldError(els.errName, els.name);
    clearFieldError(els.errContact, els.contact);
    clearFieldError(els.errScope, els.scope);
    clearFieldError(els.errDate);
    clearFieldError(els.errSlot);
    els.validationBanner.hidden = true;
    els.validationBanner.textContent = '';
  }

  function validate() {
    const d = dict().scheduler;
    clearAllErrors();
    let firstInvalid = null;

    if (!SITE_CONFIG.fronts.some((f) => f.id === state.front)) {
      setFieldError(els.errFront, d.errFront);
      firstInvalid = firstInvalid || els.radios[0];
    }
    if (state.name.trim().length < 2) {
      setFieldError(els.errName, d.errName, els.name);
      firstInvalid = firstInvalid || els.name;
    }
    const c = state.contact.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c);
    const phoneDigits = c.replace(/\D/g, '');
    const phoneOk = phoneDigits.length >= 10 && phoneDigits.length <= 15;
    if (!emailOk && !phoneOk) {
      setFieldError(els.errContact, d.errContact, els.contact);
      firstInvalid = firstInvalid || els.contact;
    }
    if (state.scope.trim().length < 10) {
      setFieldError(els.errScope, d.errScope, els.scope);
      firstInvalid = firstInvalid || els.scope;
    }
    // Revalida data no momento da submissão (bloqueia passadas, domingos e feriados)
    if (!state.dateIso || getDateBlockReason(state.dateIso, getLang()).blocked) {
      setFieldError(els.errDate, d.errDate);
      firstInvalid = firstInvalid || els.calGrid.querySelector('button:not(:disabled)');
    }
    if (!state.slot) {
      setFieldError(els.errSlot, d.errSlot);
      firstInvalid = firstInvalid || els.slotsGrid.querySelector('button');
    }

    if (firstInvalid) {
      els.validationBanner.textContent = d.validationSummary;
      els.validationBanner.hidden = false;
      firstInvalid.focus();
      return false;
    }
    return true;
  }

  function handleWhatsApp() {
    if (state.submitting) return;
    if (!validate()) return;
    state.submitting = true;
    els.btnWhatsApp.disabled = true;
    try {
      const msg = els.reviewMessage.value.trim() || buildMessage();
      const url = buildWhatsAppUrl(msg);
      window.open(url, '_blank', 'noopener,noreferrer');
      showToast(dict().scheduler.whatsAppOpened, 'ok');
    } finally {
      setTimeout(() => {
        state.submitting = false;
        els.btnWhatsApp.disabled = false;
      }, 600);
    }
  }

  async function handleCopy() {
    const text = els.reviewMessage.value.trim() || buildMessage();
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        showToast(dict().scheduler.copiedOk, 'ok');
        return;
      }
      throw new Error('clipboard unavailable');
    } catch {
      els.reviewMessage.focus();
      els.reviewMessage.select();
      showToast(dict().scheduler.copiedFallback, 'error');
    }
  }

  function handleEmail() {
    if (!validate()) return;
    const msg = els.reviewMessage.value.trim() || buildMessage();
    const subject = dict().scheduler.emailSubject.replace('{front}', getFrontTitle(state.front));
    if (typeof openEmailModal === 'function') {
      openEmailModal({ subject, body: msg, triggerEl: els.btnEmail });
      return;
    }
    const mailto = `mailto:${SITE_CONFIG.channels.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`;
    window.location.href = mailto;
  }

  function handleClear() {
    // Aborta qualquer requisição CEP pendente (evita repovoamento tardio)
    abortCepRequest();
    const spToday = getTodaySP();
    state.front = 'software';
    state.name = '';
    state.contact = '';
    state.scope = '';
    state.notes = '';
    state.cep = '';
    state.cepSummary = '';
    state.cepState = 'idle';
    state.dateIso = '';
    state.slot = '';
    state.viewYear = spToday.year;
    state.viewMonth = spToday.month;
    state.messageDirty = false;
    state.manualMessage = '';

    els.radios.forEach((r) => { r.checked = r.value === 'software'; });
    els.name.value = '';
    els.contact.value = '';
    els.scope.value = '';
    els.notes.value = '';
    els.cepInput.value = '';
    els.cepBtn.disabled = false;

    try { localStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
    clearAllErrors();
    resetCepFeedback();
    updateCepUI();
    renderCalendar();
    renderSlots();
    updateReview();
    showToast(dict().scheduler.clearedOk, 'info');
  }

  function syncInputsFromState() {
    els.radios.forEach((r) => { r.checked = r.value === state.front; });
    els.name.value = state.name;
    els.contact.value = state.contact;
    els.scope.value = state.scope;
    els.notes.value = state.notes;
    els.cepInput.value = formatCep(state.cep);
  }

  // Bind events
  els.radios.forEach((radio) => {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      state.front = radio.value;
      resetCepFeedback();
      updateCepUI();
      clearFieldError(els.errFront);
      safeSaveState(state);
      updateReview();
    });
  });

  els.name.addEventListener('input', () => {
    state.name = els.name.value;
    clearFieldError(els.errName, els.name);
    safeSaveState(state);
    updateReview();
  });

  els.contact.addEventListener('input', () => {
    state.contact = els.contact.value;
    clearFieldError(els.errContact, els.contact);
    safeSaveState(state);
    updateReview();
  });

  els.scope.addEventListener('input', () => {
    state.scope = els.scope.value;
    clearFieldError(els.errScope, els.scope);
    safeSaveState(state);
    updateReview();
  });

  els.notes.addEventListener('input', () => {
    state.notes = els.notes.value;
    safeSaveState(state);
    updateReview();
  });

  els.cepInput.addEventListener('input', () => {
    const clean = els.cepInput.value.replace(/\D/g, '').slice(0, 8);
    els.cepInput.value = formatCep(clean);
    state.cep = clean;
    // Descarta imediatamente resposta anterior ao alterar o CEP
    resetCepFeedback();
    safeSaveState(state);
    updateReview();
  });

  els.cepBtn.addEventListener('click', checkCep);
  els.calPrev.addEventListener('click', () => {
    const spToday = getTodaySP();
    if (state.viewYear === spToday.year && state.viewMonth === spToday.month) return;
    state.viewMonth--;
    if (state.viewMonth < 0) {
      state.viewMonth = 11;
      state.viewYear--;
    }
    renderCalendar();
  });

  els.calNext.addEventListener('click', () => {
    state.viewMonth++;
    if (state.viewMonth > 11) {
      state.viewMonth = 0;
      state.viewYear++;
    }
    renderCalendar();
  });

  els.reviewMessage.addEventListener('input', () => {
    state.messageDirty = true;
    state.manualMessage = els.reviewMessage.value;
    // Atualiza QR sem sobrescrever a edição manual
    const svg = renderQRSvgElement(buildCompactQrUrl(), { label: dict().a11y.qrLabel, sizePx: 104 });
    els.qrContainer.replaceChildren(svg);
  });

  els.btnWhatsApp.addEventListener('click', handleWhatsApp);
  els.btnCopy.addEventListener('click', handleCopy);
  els.btnEmail.addEventListener('click', handleEmail);
  els.btnClear.addEventListener('click', handleClear);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    handleWhatsApp();
  });

  // Inicializa UI e monitora virada automática de dia/mês
  let lastKnownToday = getTodaySP();
  function checkCalendarRollover() {
    const now = getTodaySP();
    if (now.iso === lastKnownToday.iso) return;
    const prevYear = lastKnownToday.year;
    const prevMonth = lastKnownToday.month;
    const monthChanged = now.year !== prevYear || now.month !== prevMonth;
    const wasViewingOldCurrent = state.viewYear === prevYear && state.viewMonth === prevMonth;
    const isViewingBeforeNow = state.viewYear < now.year || (state.viewYear === now.year && state.viewMonth < now.month);
    lastKnownToday = now;

    if ((monthChanged && wasViewingOldCurrent) || isViewingBeforeNow) {
      state.viewYear = now.year;
      state.viewMonth = now.month;
    }
    if (state.dateIso && getDateBlockReason(state.dateIso, getLang()).blocked) {
      state.dateIso = '';
      safeSaveState(state);
    }
    renderCalendar();
    updateReview();
  }

  syncInputsFromState();
  resetCepFeedback();
  updateCepUI();
  renderWeekdays();
  renderCalendar();
  renderSlots();
  updateReview();

  setInterval(checkCalendarRollover, 30000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkCalendarRollover();
  });

  return {
    checkRollover: checkCalendarRollover,
    selectFront(frontId) {
      if (!SITE_CONFIG.fronts.some((f) => f.id === frontId)) return;
      state.front = frontId;
      els.radios.forEach((r) => { r.checked = r.value === frontId; });
      resetCepFeedback();
      updateCepUI();
      safeSaveState(state);
      updateReview();
      const target = document.getElementById('agendamento');
      if (target) target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      setTimeout(() => els.name.focus({ preventScroll: true }), 350);
    },
    refreshLanguage() {
      renderWeekdays();
      renderCalendar();
      renderSlots();
      if (state.cepState === 'idle' && els.cepStatus) {
        els.cepStatus.textContent = dict().scheduler.cepHint;
      }
      updateReview();
    },
  };
}
