# Conditor Tecnologia — Landing Page v1 (Preview)

Vitrine guarda-chuva bilíngue (`pt-BR` / `en-US`) e *dark-first* (`#0B0D10` + `#E5A00D` / modo claro `#F4F5F7` + `#8F5B00` + `#5A616E`) para **Conditor Tecnologia**.

## Estrutura do projeto

- `index.html` — Marcação semântica, CSS crítico inline, logos vetoriais SVG inline, esquemas técnicos autorais e JSON-LD.
- `assets/data.js` — **Fonte única de dados** (contatos, frentes, cobertura de CEP, horários e dicionários completos `pt-BR` / `en-US`).
- `assets/styles.css` — Estilos complementares das seções inferiores e motor de agendamento.
- `assets/app.js` — Tema (Dark/Light + View Transitions API), troca instantânea de idioma, drawer mobile acessível e carregamento sob demanda.
- `assets/scheduler.js` — Calendário em `America/Sao_Paulo`, validação `novalidate`, consulta opcional ViaCEP (`AbortController` + timeout), revisão editável, QR Code local e encaminhamento WhatsApp/e-mail.
- `assets/qrcode.js` — Gerador local ISO/IEC 18004 de QR Code SVG (zero APIs externas).
- `assets/fonts/` — Subconjuntos locais WOFF2 de **Sora**, **IBM Plex Sans** e **JetBrains Mono** (`75,8 KB` no total).
- `assets/img/` — Logos vetoriais SVG (`logo-mark-dark.svg`, `logo-mark-light.svg`, `favicon.svg`) e ícones PWA (`192×192`, `512×512`).
- `scripts/build.mjs` — Build reproduzível para `./dist` com minificação, hashes de cache busting e relatório de tamanho.
- `scripts/verify-build.mjs` — Verificação automatizada de integridade (Frente 1).

## Como executar, editar e gerar build

```bash
# 1. Gerar o build de prévia (com noindex, nofollow)
node scripts/build.mjs

# 2. Executar a verificação automatizada de integridade
node scripts/verify-build.mjs

# 3. Servir a prévia localmente
python3 -m http.server 4173 --directory dist
# Acesse http://localhost:4173
```

Para **editar textos, contatos, frentes ou regras de agenda**, altere apenas `assets/data.js` e execute novamente `node scripts/build.mjs && node scripts/verify-build.mjs`.

Para gerar e validar o build final de produção (`conditortecnologia.com.br`):

```bash
node scripts/build.mjs --prod
node scripts/verify-build.mjs --prod
```

O deploy automático para **GitHub Pages** está configurado em `.github/workflows/pages.yml` (executa `build --prod` + `verify-build --prod` a cada push na branch `main`) com o domínio customizado em `CNAME` (`conditortecnologia.com.br`).
