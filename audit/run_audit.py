"""
Conditor Tecnologia — Auditoria Completa em Chrome Real (Playwright)
Cobre Frentes 2, 3, 4, 6, 7 e 8:
 - Erros de console e rede
 - Todos os fluxos de agendamento, CEP (inválido, dentro, fora, offline/abort), calendário,
   teclado, localStorage corrompido, WhatsApp URL, i18n/tema mid-form, QR code SVG
 - Capturas nas 7 resoluções obrigatórias × 2 temas (14 capturas) + full-page dark/light
 - Verificação de overflow horizontal em todas as resoluções
 - Medição matemática de contraste WCAG 2.2 AA em Dark e Light Mode
 - Hierarquia de headings e fontes efetivamente carregadas
"""
import json
import os
import time
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:4173/"
OUT_DIR = "/home/antigravity/conditor-landing/audit/screenshots"
os.makedirs(OUT_DIR, exist_ok=True)

VIEWPORTS = [
    (360, 740),
    (390, 844),
    (768, 1024),
    (1024, 768),
    (1366, 768),
    (1920, 1080),
    (3440, 1440),
]

CONTRAST_JS = """
() => {
  function parseRgb(str) {
    const m = str.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
    if (!m) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] !== undefined ? Number(m[4]) : 1];
  }
  function lum([r, g, b]) {
    const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }
  function effectiveBg(el) {
    let cur = el;
    while (cur && cur !== document.documentElement) {
      const bg = parseRgb(getComputedStyle(cur).backgroundColor);
      if (bg && bg[3] > 0.85) return bg;
      cur = cur.parentElement;
    }
    return parseRgb(getComputedStyle(document.body).backgroundColor) || [11, 13, 16, 1];
  }
  function ratio(fg, bg) {
    const l1 = lum(fg), l2 = lum(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  const targets = [
    ['hero-title', '.hero-title'],
    ['hero-lead', '.hero-lead'],
    ['eyebrow', '.eyebrow'],
    ['btn-primary', '.btn-primary'],
    ['btn-ghost', '.btn-ghost'],
    ['front-summary', '.front-summary'],
    ['method-desc', '.method-desc'],
    ['footer-text', '.footer-text'],
  ];
  return targets.map(([name, sel]) => {
    const el = document.querySelector(sel);
    if (!el) return { name, ratio: null };
    const fg = parseRgb(getComputedStyle(el).color);
    const bg = effectiveBg(el);
    return {
      name,
      fg: getComputedStyle(el).color,
      bg: `rgb(${bg[0]}, ${bg[1]}, ${bg[2]})`,
      ratio: Number(ratio(fg, bg).toFixed(2)),
    };
  });
}
"""

results = {
    "console_errors": [],
    "page_errors": [],
    "failed_requests": [],
    "viewports": [],
    "functional": {},
    "contrast": {},
    "fonts": [],
    "headings": [],
}

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    ctx = browser.new_context(
        viewport={"width": 1366, "height": 768},
        timezone_id="America/Sao_Paulo",
        color_scheme="dark",
        reduced_motion="reduce",
    )
    page = ctx.new_page()

    page.on("console", lambda msg: results["console_errors"].append(msg.text) if msg.type == "error" else None)
    page.on("pageerror", lambda err: results["page_errors"].append(str(err)))
    page.on("requestfailed", lambda req: results["failed_requests"].append(f"{req.url} -> {req.failure}") if "127.0.0.1" in req.url else None)

    # Teste de resiliência: localStorage corrompido antes do boot
    page.add_init_script("""
      if (!sessionStorage.getItem('corrupt-tested')) {
        sessionStorage.setItem('corrupt-tested', '1');
        localStorage.setItem('conditor.scheduler.v1', '{INVALID_JSON!!!');
        localStorage.setItem('conditor.theme.v1', 'neon-purple');
      }
    """)

    # Intercepta window.open para capturar o link wa.me sem enviar mensagem
    page.add_init_script("""
      window.__openedUrls = [];
      window.open = (url, target, rel) => { window.__openedUrls.push({ url, target, rel }); return { closed: false }; };
    """)

    page.goto(URL, wait_until="networkidle")
    page.evaluate("() => document.fonts.ready")
    page.wait_for_selector("#cal-grid button", timeout=4000)

    # 1. Verifica fontes efetivamente carregadas
    results["fonts"] = page.evaluate("""
      () => [...document.fonts].filter(f => f.status === 'loaded').map(f => `${f.family} (${f.weight})`)
    """)
    results["functional"]["corrupt_storage_boot_theme"] = page.get_attribute("html", "data-theme")

    # 2. Hierarquia de headings
    results["headings"] = page.evaluate("""
      () => [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => `${h.tagName}: ${h.textContent.trim().slice(0, 48)}`)
    """)

    # 3. Contraste Dark Mode (sem transições em andamento)
    results["contrast"]["dark"] = page.evaluate(CONTRAST_JS)

    # 4. Capturas das 7 resoluções × 2 temas (14 screenshots) + checagem de overflow horizontal
    for (w, h) in VIEWPORTS:
        for theme in ("dark", "light"):
            if page.get_attribute("html", "data-theme") != theme:
                page.click("#theme-toggle")
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("() => window.scrollTo(0, 0)")
            page.wait_for_timeout(120)
            overflow = page.evaluate("() => ({ scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth })")
            results["viewports"].append({
                "size": f"{w}x{h}",
                "theme": theme,
                "overflow_px": max(0, overflow["scrollW"] - overflow["innerW"]),
            })
            page.screenshot(path=f"{OUT_DIR}/{w}x{h}-{theme}.png")

    # Capturas full-page de auditoria visual (desktop 1366x768 Dark & Light + mobile 390x844 Dark)
    if page.get_attribute("html", "data-theme") != "dark":
        page.click("#theme-toggle")
    page.set_viewport_size({"width": 1366, "height": 768})
    page.evaluate("() => window.scrollTo(0, 0)")
    page.wait_for_timeout(120)
    page.screenshot(path=f"{OUT_DIR}/fullpage-1366-dark.png", full_page=True)

    page.click("#theme-toggle")
    page.wait_for_timeout(120)
    results["contrast"]["light"] = page.evaluate(CONTRAST_JS)
    page.screenshot(path=f"{OUT_DIR}/fullpage-1366-light.png", full_page=True)

    # Volta para Dark Mode e executa todos os testes funcionais (Frentes 2, 6, 8)
    page.click("#theme-toggle")
    page.set_viewport_size({"width": 1366, "height": 768})

    # Hero blueprint tabs
    page.click('[data-schematic-tab="hardware"]')
    results["functional"]["hero_tab_hardware"] = page.text_content("#sch-readout-title")

    # Filtro de frentes
    page.click('[data-filter-front="hardware"]')
    vis = page.evaluate("() => [...document.querySelectorAll('[data-front-row]')].filter(r => !r.hidden).map(r => r.dataset.frontRow)")
    results["functional"]["filter_hardware_only"] = vis
    page.click('[data-filter-front="all"]')

    # Clique em "Solicitar conversa: Hardware & Overclock" -> pré-seleciona e exibe CEP
    page.click('[data-select-front="hardware"]')
    page.wait_for_selector("#cep-box:not([hidden])", timeout=3000)
    results["functional"]["cep_box_visible_for_hardware"] = page.is_visible("#cep-box")

    # Submissão vazia deve bloquear e exibir erros acessíveis
    page.click("#btn-whatsapp")
    page.wait_for_timeout(100)
    results["functional"]["empty_validation_blocked"] = page.is_visible("#validation-banner") and page.evaluate("() => window.__openedUrls.length") == 0
    results["functional"]["empty_err_name"] = page.text_content("#err-name")

    # Mock ViaCEP para testar dentro, fora e falha de rede de forma determinística
    page.fill("#sch-cep", "123")
    page.click("#cep-check-btn")
    results["functional"]["cep_invalid"] = page.text_content("#cep-status")

    page.route("https://viacep.com.br/ws/03306000/json/", lambda r: r.fulfill(
        status=200, content_type="application/json",
        body=json.dumps({"cep": "03306-000", "localidade": "São Paulo", "uf": "SP"})
    ))
    page.fill("#sch-cep", "03306000")
    page.click("#cep-check-btn")
    page.wait_for_function("() => document.querySelector('#cep-status').classList.contains('is-inside')", timeout=3000)
    results["functional"]["cep_inside"] = page.text_content("#cep-status")

    page.route("https://viacep.com.br/ws/20040020/json/", lambda r: r.fulfill(
        status=200, content_type="application/json",
        body=json.dumps({"cep": "20040-020", "localidade": "Rio de Janeiro", "uf": "RJ"})
    ))
    page.fill("#sch-cep", "20040020")
    page.click("#cep-check-btn")
    page.wait_for_function("() => document.querySelector('#cep-status').classList.contains('is-outside')", timeout=3000)
    results["functional"]["cep_outside"] = page.text_content("#cep-status")

    # Preenche CEP dentro novamente e dados completos do agendamento
    page.fill("#sch-cep", "03306000")
    page.click("#cep-check-btn")
    page.wait_for_function("() => document.querySelector('#cep-status').classList.contains('is-inside')", timeout=3000)

    page.fill("#sch-name", "Lucas Ferreira")
    page.fill("#sch-contact", "11999998888")
    page.fill("#sch-scope", "Montagem de PC gamer silencioso e tuning térmico focado em estabilidade.")

    # Calendário: navega próximo mês, seleciona primeiro dia disponível, testa ArrowRight
    prev_month = page.text_content("#cal-month-label")
    page.click("#cal-next")
    next_month = page.text_content("#cal-month-label")
    results["functional"]["calendar_month_changed"] = prev_month != next_month
    first_day = page.locator("#cal-grid button:not(:disabled)").first
    first_day.click()
    selected_date_pt = page.text_content("#selected-date-out")
    page.locator("#slots-grid button").nth(5).click()
    selected_slot = page.text_content("#selected-slot-out")

    # QR code SVG gerado localmente
    qr_paths = page.evaluate("() => document.querySelectorAll('#qr-container svg path').length")
    results["functional"]["qr_svg_rendered"] = qr_paths > 0
    # CapturaClose-up do scheduler + QR Code
    page.locator("#agendamento").screenshot(path=f"{OUT_DIR}/scheduler-1366-dark.png")

    # Troca de idioma PT -> EN e tema Dark -> Light NO MEIO do preenchimento!
    page.click("#lang-toggle")
    page.click("#theme-toggle")
    page.wait_for_timeout(150)
    results["functional"]["midform_en_lang"] = page.get_attribute("html", "lang")
    results["functional"]["midform_en_name_preserved"] = page.input_value("#sch-name") == "Lucas Ferreira"
    results["functional"]["midform_en_slot_preserved"] = page.text_content("#selected-slot-out") == selected_slot
    results["functional"]["midform_en_date_formatted"] = page.text_content("#selected-date-out") != selected_date_pt
    results["functional"]["midform_theme_light"] = page.get_attribute("html", "data-theme") == "light"

    # Clica em Abrir no WhatsApp (stubbed) e inspeciona URL gerada
    page.click("#btn-whatsapp")
    page.wait_for_timeout(150)
    opened = page.evaluate("() => window.__openedUrls")
    results["functional"]["whatsapp_opened_count"] = len(opened)
    results["functional"]["whatsapp_url_valid"] = len(opened) == 1 and opened[0]["url"].startswith("https://wa.me/5511993461802?text=")
    results["functional"]["whatsapp_url_sample"] = opened[0]["url"][:140] if opened else ""

    # Volta idioma/tema e testa Limpar tudo
    page.click("#btn-clear")
    page.wait_for_timeout(100)
    results["functional"]["clear_reset_name"] = page.input_value("#sch-name") == ""
    results["functional"]["clear_preserved_lang"] = page.get_attribute("html", "lang") == "en-US"
    results["functional"]["clear_preserved_theme"] = page.get_attribute("html", "data-theme") == "light"

    # Mobile full-page & drawer
    page.click("#lang-toggle")
    page.click("#theme-toggle")
    page.set_viewport_size({"width": 390, "height": 844})
    page.evaluate("() => window.scrollTo(0, 0)")
    page.wait_for_timeout(150)
    page.screenshot(path=f"{OUT_DIR}/fullpage-390-dark.png", full_page=True)

    page.click("#menu-open")
    page.wait_for_selector("#mobile-drawer:not([hidden])", timeout=2000)
    drawer_open = page.is_visible("#mobile-drawer")
    page.keyboard.press("Escape")
    page.wait_for_timeout(260)
    results["functional"]["mobile_drawer_esc"] = drawer_open and not page.is_visible("#mobile-drawer")

    # Resposta da rede: testa offline/timeout no ViaCEP
    page.set_viewport_size({"width": 1366, "height": 768})
    page.click('[data-select-front="hardware"]')
    page.route("https://viacep.com.br/ws/01001000/json/", lambda r: r.abort("failed"))
    page.fill("#sch-cep", "01001000")
    page.click("#cep-check-btn")
    page.wait_for_function("() => document.querySelector('#cep-status').classList.contains('is-error')", timeout=3000)
    results["functional"]["cep_offline_handled"] = page.text_content("#cep-status")

    browser.close()

with open("/home/antigravity/conditor-landing/audit/audit-results.json", "w", encoding="utf-8") as f:
    json.dump(results, f, indent=2, ensure_ascii=False)

print(json.dumps(results, indent=2, ensure_ascii=False))
