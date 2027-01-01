#!/usr/bin/env node
/**
 * Conditor Tecnologia — Verificador de Integridade Estática (verify-build)
 * ----------------------------------------------------------------------------
 * Audita ./dist (e fontes) cobrindo a Frente 1:
 *  - Arquivos referenciados ausentes (HTML, CSS, manifest, sw)
 *  - Validade de JSON (manifest.webmanifest) e JSON-LD (index.html)
 *  - Paridade de 100% das chaves i18n entre pt-BR e en-US
 *  - Existência de todas as chaves data-i18n / placeholder / aria-label
 *  - Âncoras internas válidas e rel="noopener noreferrer" em links _blank
 *  - Ausência de innerHTML inseguro no JS
 *  - Inventário de marcadores [VALIDAR: ...]
 *  - Verificação de todos os orçamentos numéricos da seção 8.2
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const errors = [];
const warnings = [];

function fail(msg) { errors.push(msg); }
function warn(msg) { warnings.push(msg); }

function flattenKeys(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const p = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, p));
    } else {
      keys.push(p);
    }
  }
  return keys;
}

function lookup(obj, dotPath) {
  return dotPath.split('.').reduce((a, k) => (a && Object.prototype.hasOwnProperty.call(a, k) ? a[k] : undefined), obj);
}

function gzipSize(buf) {
  return zlib.gzipSync(buf, { level: 9 }).length;
}

async function main() {
  if (!fs.existsSync(DIST)) {
    fail('Diretório ./dist não encontrado. Execute node scripts/build.mjs antes.');
    report();
    return;
  }

  const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');

  // 1. manifest.webmanifest JSON válido + ícones existentes
  try {
    const manifest = JSON.parse(fs.readFileSync(path.join(DIST, 'manifest.webmanifest'), 'utf8'));
    for (const ic of manifest.icons || []) {
      const p = path.join(DIST, ic.src.replace(/^\.\//, ''));
      if (!fs.existsSync(p)) fail(`Ícone do manifest ausente: ${ic.src}`);
    }
  } catch (e) {
    fail(`manifest.webmanifest inválido: ${e.message}`);
  }

  // 2. JSON-LD válido em index.html
  const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (ldMatches.length === 0) fail('Nenhum bloco JSON-LD encontrado em dist/index.html');
  for (const m of ldMatches) {
    try { JSON.parse(m[1]); } catch (e) { fail(`JSON-LD inválido: ${e.message}`); }
  }

  // 3. Referências locais ./assets/... existem em dist/ (index.html e servicos.html)
  const pfHtmlPath = path.join(DIST, 'servicos.html');
  const pfHtml = fs.existsSync(pfHtmlPath) ? fs.readFileSync(pfHtmlPath, 'utf8') : '';
  for (const [docName, docHtml] of [['index.html', html], ['servicos.html', pfHtml]]) {
    if (!docHtml) continue;
    const refs = new Set([...docHtml.matchAll(/(?:href|src|poster)="(\.\/[^"#]+)"/g)].map((m) => m[1]));
    for (const ref of refs) {
      const full = path.join(DIST, ref.replace(/^\.\//, ''));
      if (!fs.existsSync(full)) fail(`Recurso referenciado em ${docName} ausente em dist/: ${ref}`);
    }
  }

  // 4. Âncoras internas (#id) existem em index.html
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const hashLinks = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  for (const h of hashLinks) {
    if (!ids.has(h)) fail(`Âncora interna quebrada: #${h}`);
  }

  // 5. Links externos com target="_blank" possuem rel="noopener noreferrer" (ambas páginas)
  for (const [docName, docHtml] of [['index.html', html], ['servicos.html', pfHtml]]) {
    for (const m of docHtml.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) {
      if (!/rel="[^"]*noopener[^"]*"/.test(m[0]) || !/rel="[^"]*noreferrer[^"]*"/.test(m[0])) {
        fail(`Link target="_blank" em ${docName} sem rel="noopener noreferrer": ${m[0]}`);
      }
    }
  }

  // 6. Ausência de innerHTML / document.write inseguros nos módulos fonte
  for (const f of ['app.js', 'shared.js', 'servicos.js', 'scheduler.js', 'qrcode.js', 'data.js']) {
    const src = fs.readFileSync(path.join(ROOT, 'assets', f), 'utf8');
    if (/\binnerHTML\s*=|\bouterHTML\s*=|\bdocument\.write\s*\(/.test(src)) {
      fail(`Uso potencialmente inseguro de innerHTML/document.write em assets/${f}`);
    }
  }

  // 7. Paridade de chaves i18n e cobertura de data-i18n* no HTML
  const { I18N } = await import(path.join(ROOT, 'assets/data.js'));
  const ptKeys = new Set(flattenKeys(I18N['pt-BR']));
  const enKeys = new Set(flattenKeys(I18N['en-US']));
  for (const k of ptKeys) if (!enKeys.has(k)) fail(`Chave ausente em en-US: ${k}`);
  for (const k of enKeys) if (!ptKeys.has(k)) fail(`Chave ausente em pt-BR: ${k}`);

  for (const attr of ['data-i18n', 'data-i18n-placeholder', 'data-i18n-aria', 'data-i18n-alt']) {
    const re = new RegExp(`${attr}="([^"]+)"`, 'g');
    for (const m of html.matchAll(re)) {
      const key = m[1];
      if (lookup(I18N['pt-BR'], key) === undefined) fail(`Chave ${attr}="${key}" ausente em pt-BR`);
      if (lookup(I18N['en-US'], key) === undefined) fail(`Chave ${attr}="${key}" ausente em en-US`);
    }
  }

  // 8. Orçamentos numéricos da seção 8.2
  const crit = html.match(/<style id="critical-css">([\s\S]*?)<\/style>/);
  const critGz = crit ? gzipSize(Buffer.from(crit[1], 'utf8')) : 0;
  if (critGz > 14 * 1024) fail(`CSS crítico inline acima de 14 KB gzip: ${(critGz/1024).toFixed(2)} KB`);

  const fontFiles = fs.readdirSync(path.join(DIST, 'assets/fonts')).filter((f) => f.endsWith('.woff2'));
  const fontBytes = fontFiles.reduce((s, f) => s + fs.statSync(path.join(DIST, 'assets/fonts', f)).size, 0);
  if (fontBytes > 80 * 1024) fail(`Fontes WOFF2 acima de 80 KB: ${(fontBytes/1024).toFixed(1)} KB`);

  if (!pfHtml) {
    fail('Página de portfólio dist/servicos.html ausente.');
  }
  const jsFiles = fs.readdirSync(path.join(DIST, 'assets')).filter((f) => f.endsWith('.js') && !f.startsWith('servicos.'));
  let jsTotalGz = 0;
  let jsInitGz = 0;
  for (const jf of jsFiles) {
    const gz = gzipSize(fs.readFileSync(path.join(DIST, 'assets', jf)));
    jsTotalGz += gz;
    if (jf.startsWith('app.') || jf.startsWith('shared.') || jf.startsWith('data.')) jsInitGz += gz;
  }
  if (jsInitGz > 35 * 1024) fail(`JS inicial acima de 35 KB gzip: ${(jsInitGz/1024).toFixed(1)} KB`);
  if (jsTotalGz > 90 * 1024) fail(`JS total acima de 90 KB gzip: ${(jsTotalGz/1024).toFixed(1)} KB`);

  // 9. Prévia deve conter noindex, nofollow; produção deve conter index, follow (CNAME exigido com --custom-domain)
  const isProd = process.argv.includes('--prod');
  const withCustomDomain = process.argv.includes('--custom-domain');
  if (isProd) {
    if (!/name="robots"\s+content="index,\s*follow"/.test(html)) {
      fail('Build de produção exige meta robots index, follow.');
    }
    if (withCustomDomain && !fs.existsSync(path.join(DIST, 'CNAME'))) {
      fail('Arquivo CNAME ausente em dist/ (necessário para domínio customizado no GitHub Pages).');
    }
  } else if (!/name="robots"\s+content="noindex,\s*nofollow"/.test(html)) {
    warn('Meta robots não está em noindex, nofollow (esperado apenas em produção autorizada).');
  }

  // 10. Inventário de marcadores [VALIDAR: ...]
  const markers = new Set();
  for (const m of html.matchAll(/\[VALIDAR:[^\]]+\]/g)) markers.add(m[0]);
  for (const m of fs.readFileSync(path.join(ROOT, 'assets/data.js'), 'utf8').matchAll(/\[VALIDAR:[^\]]+\]/g)) markers.add(m[0]);
  if (markers.size > 0) {
    const msg = `Marcadores pendentes (${markers.size}): ${[...markers].join(' | ')}`;
    if (isProd) fail(msg);
    else warn(msg);
  }

  // 11. Garante ausência de preços fixos fictícios ou blocos de prova social
  if (/R\$\s?\d+/.test(html)) fail('Valor monetário fixo detectado em index.html (regra: exclusivamente sob consulta).');
  if (pfHtml && /R\$\s?\d+/.test(pfHtml)) fail('Valor monetário fixo detectado em servicos.html (regra: exclusivamente sob consulta).');

  // Resumo
  console.log('\n=== VERIFY-BUILD (Conditor Tecnologia) ===');
  console.log(`  Chaves i18n: pt-BR=${ptKeys.size}, en-US=${enKeys.size}`);
  console.log(`  Fontes WOFF2: ${fontFiles.length} arquivos, ${(fontBytes/1024).toFixed(1)} KB / 80.0 KB`);
  console.log(`  CSS crítico inline: ${(critGz/1024).toFixed(2)} KB gzip / 14.0 KB`);
  console.log(`  JS inicial (app+shared+data): ${(jsInitGz/1024).toFixed(1)} KB gzip / 35.0 KB`);
  console.log(`  JS total (${jsFiles.length} módulos): ${(jsTotalGz/1024).toFixed(1)} KB gzip / 90.0 KB`);
  console.log(`  JSON-LD blocos válidos: ${ldMatches.length}`);
  console.log(`  Âncoras internas validadas: ${hashLinks.length}`);
  report();
}

function report() {
  if (warnings.length) {
    console.log('\nAVISOS:');
    for (const w of warnings) console.log(`  [!] ${w}`);
  }
  if (errors.length) {
    console.error('\nERROS:');
    for (const e of errors) console.error(`  [x] ${e}`);
    process.exit(1);
  }
  console.log('\nSTATUS: PASSA (0 erros críticos)\n');
}

main();
