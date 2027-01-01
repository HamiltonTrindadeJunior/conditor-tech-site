#!/usr/bin/env node
/**
 * Conditor Tecnologia — Script de Build Reproduzível
 * ----------------------------------------------------------------------------
 * Gera a pasta ./dist pronta para publicação estática (GitHub Pages,
 * Cloudflare Pages, Vercel ou Netlify) com:
 *  - Minificação enxuta de CSS e HTML inline CSS
 *  - Hash de conteúdo para cache busting (CSS e módulos JS)
 *  - Reescrita segura de imports ESM entre os módulos
 *  - Sincronização do hash de versão no sw.js
 *  - Relatório exato de tamanhos (raw e gzip) vs orçamento da seção 8.2
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const isProd = process.argv.includes('--prod');

function sha8(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8);
}

function gzipSize(buf) {
  return zlib.gzipSync(buf, { level: 9 }).length;
}

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function stripJsCommentsLightweight(js) {
  // Remove block comments, full-line comments, and per-line indentation safely (source uses single-line strings only)
  return js
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^[ \t]*\/\/.*$/gm, '')
    .replace(/^[ \t]+|[ \t]+$/gm, '')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

function ensureCleanDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function build() {
  ensureCleanDir(DIST);
  fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });

  // 1. Copia fontes, imagens e áudio estático
  copyDir(path.join(ROOT, 'assets/fonts'), path.join(DIST, 'assets/fonts'));
  copyDir(path.join(ROOT, 'assets/img'), path.join(DIST, 'assets/img'));
  if (fs.existsSync(path.join(ROOT, 'assets/audio'))) {
    copyDir(path.join(ROOT, 'assets/audio'), path.join(DIST, 'assets/audio'));
  }
  if (fs.existsSync(path.join(ROOT, 'assets/video'))) {
    copyDir(path.join(ROOT, 'assets/video'), path.join(DIST, 'assets/video'));
  }

  // 2. Processa CSS complementar e portfólio com hash
  const rawCss = fs.readFileSync(path.join(ROOT, 'assets/styles.css'), 'utf8');
  const minCss = minifyCss(rawCss);
  const cssOutName = `styles.${sha8(minCss)}.css`;
  fs.writeFileSync(path.join(DIST, 'assets', cssOutName), minCss, 'utf8');

  const rawPfCss = fs.readFileSync(path.join(ROOT, 'assets/servicos.css'), 'utf8');
  const minPfCss = minifyCss(rawPfCss);
  const pfCssOutName = `servicos.${sha8(minPfCss)}.css`;
  fs.writeFileSync(path.join(DIST, 'assets', pfCssOutName), minPfCss, 'utf8');

  // 3. Processa módulos JS em ordem topológica para resolver hashes de import
  const dataMin = stripJsCommentsLightweight(fs.readFileSync(path.join(ROOT, 'assets/data.js'), 'utf8'));
  const dataOut = `data.${sha8(dataMin)}.js`;
  fs.writeFileSync(path.join(DIST, 'assets', dataOut), dataMin, 'utf8');

  const sharedRaw = stripJsCommentsLightweight(fs.readFileSync(path.join(ROOT, 'assets/shared.js'), 'utf8'))
    .replace('./data.js', `./${dataOut}`);
  const sharedOut = `shared.${sha8(sharedRaw)}.js`;
  fs.writeFileSync(path.join(DIST, 'assets', sharedOut), sharedRaw, 'utf8');

  const qrMin = stripJsCommentsLightweight(fs.readFileSync(path.join(ROOT, 'assets/qrcode.js'), 'utf8'));
  const qrOut = `qrcode.${sha8(qrMin)}.js`;
  fs.writeFileSync(path.join(DIST, 'assets', qrOut), qrMin, 'utf8');

  const schRaw = stripJsCommentsLightweight(fs.readFileSync(path.join(ROOT, 'assets/scheduler.js'), 'utf8'))
    .replace('./data.js', `./${dataOut}`)
    .replace('./qrcode.js', `./${qrOut}`);
  const schOut = `scheduler.${sha8(schRaw)}.js`;
  fs.writeFileSync(path.join(DIST, 'assets', schOut), schRaw, 'utf8');

  const appRaw = stripJsCommentsLightweight(fs.readFileSync(path.join(ROOT, 'assets/app.js'), 'utf8'))
    .replace('./data.js', `./${dataOut}`)
    .replace('./shared.js', `./${sharedOut}`)
    .replace('./qrcode.js', `./${qrOut}`)
    .replace('./scheduler.js', `./${schOut}`);
  const appOut = `app.${sha8(appRaw)}.js`;
  fs.writeFileSync(path.join(DIST, 'assets', appOut), appRaw, 'utf8');

  const pfJsRaw = stripJsCommentsLightweight(fs.readFileSync(path.join(ROOT, 'assets/servicos.js'), 'utf8'))
    .replace('./data.js', `./${dataOut}`)
    .replace('./shared.js', `./${sharedOut}`);
  const pfJsOut = `servicos.${sha8(pfJsRaw)}.js`;
  fs.writeFileSync(path.join(DIST, 'assets', pfJsOut), pfJsRaw, 'utf8');

  // 4. Processa index.html e servicos.html (minifica CSS inline crítico + atualiza hashes)
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  html = html.replace(/<style id="critical-css">([\s\S]*?)<\/style>/, (_, inner) => {
    return `<style id="critical-css">${minifyCss(inner)}</style>`;
  });
  html = html.replace('./assets/styles.css', `./assets/${cssOutName}`);
  html = html.replace('./assets/servicos.css', `./assets/${pfCssOutName}`);
  html = html.replace('./assets/app.js', `./assets/${appOut}`);
  if (isProd) {
    html = html.replace('<meta name="robots" content="noindex, nofollow">', '<meta name="robots" content="index, follow">');
  }
  fs.writeFileSync(path.join(DIST, 'index.html'), html, 'utf8');

  let pfHtml = fs.readFileSync(path.join(ROOT, 'servicos.html'), 'utf8');
  pfHtml = pfHtml.replace(/<style id="critical-css">([\s\S]*?)<\/style>/, (_, inner) => {
    return `<style id="critical-css">${minifyCss(inner)}</style>`;
  });
  pfHtml = pfHtml.replace('./assets/styles.css', `./assets/${cssOutName}`);
  pfHtml = pfHtml.replace('./assets/servicos.css', `./assets/${pfCssOutName}`);
  pfHtml = pfHtml.replace('./assets/servicos.js', `./assets/${pfJsOut}`);
  if (isProd) {
    pfHtml = pfHtml.replace('<meta name="robots" content="noindex, nofollow">', '<meta name="robots" content="index, follow">');
  }
  fs.writeFileSync(path.join(DIST, 'servicos.html'), pfHtml, 'utf8');

  // 5. Copia arquivos raiz (manifest, sitemap, CNAME apenas quando --custom-domain) e versiona sw.js
  const withCustomDomain = process.argv.includes('--custom-domain');
  fs.copyFileSync(path.join(ROOT, 'manifest.webmanifest'), path.join(DIST, 'manifest.webmanifest'));
  fs.copyFileSync(path.join(ROOT, 'sitemap.xml'), path.join(DIST, 'sitemap.xml'));
  if (withCustomDomain && fs.existsSync(path.join(ROOT, 'CNAME.pending'))) {
    fs.copyFileSync(path.join(ROOT, 'CNAME.pending'), path.join(DIST, 'CNAME'));
  } else if (withCustomDomain && fs.existsSync(path.join(ROOT, 'CNAME'))) {
    fs.copyFileSync(path.join(ROOT, 'CNAME'), path.join(DIST, 'CNAME'));
  }
  if (isProd) {
    fs.writeFileSync(path.join(DIST, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: https://conditortecnologia.com.br/sitemap.xml\n', 'utf8');
  } else {
    fs.copyFileSync(path.join(ROOT, 'robots.txt'), path.join(DIST, 'robots.txt'));
  }

  const buildHash = sha8(html + pfHtml + cssOutName + pfCssOutName + appOut + sharedOut + pfJsOut + dataOut + schOut + qrOut);
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8')
    .replace('__BUILD_HASH__', buildHash);
  fs.writeFileSync(path.join(DIST, 'sw.js'), swSrc, 'utf8');

  // 6. Relatório de métricas do build
  const critMatch = html.match(/<style id="critical-css">([\s\S]*?)<\/style>/);
  const critGz = critMatch ? gzipSize(Buffer.from(critMatch[1], 'utf8')) : 0;
  const fontsDir = path.join(DIST, 'assets/fonts');
  const fontTotal = fs.readdirSync(fontsDir).reduce((s, f) => s + fs.statSync(path.join(fontsDir, f)).size, 0);
  const jsInitGz = gzipSize(Buffer.from(appRaw + sharedRaw + dataMin, 'utf8'));
  const jsTotalGz = gzipSize(Buffer.from(appRaw + sharedRaw + dataMin + schRaw + qrMin, 'utf8'));
  const htmlGz = gzipSize(Buffer.from(html, 'utf8'));
  const cssGz = gzipSize(Buffer.from(minCss, 'utf8'));

  console.log(`\nBuild Conditor (${isProd ? 'PROD' : 'PREVIEW'}) — hash: ${buildHash}`);
  console.log('-----------------------------------------------------------');
  console.log(`  index.html          ${(Buffer.byteLength(html)/1024).toFixed(1)} KB raw  | ${(htmlGz/1024).toFixed(1)} KB gzip`);
  console.log(`  critical-css inline ${(critGz/1024).toFixed(2)} KB gzip  (meta <= 14.0 KB)`);
  console.log(`  ${cssOutName}  ${(Buffer.byteLength(minCss)/1024).toFixed(1)} KB raw  | ${(cssGz/1024).toFixed(1)} KB gzip`);
  console.log(`  JS inicial (app+shared+data) ${(jsInitGz/1024).toFixed(1)} KB gzip  (meta <= 35.0 KB)`);
  console.log(`  JS total (5 módulos)         ${(jsTotalGz/1024).toFixed(1)} KB gzip  (meta <= 90.0 KB)`);
  console.log(`  Fontes WOFF2 (3 fam.) ${(fontTotal/1024).toFixed(1)} KB raw   (meta <= 80.0 KB)`);
  console.log(`  Total estimado (gzip+fonts) ${((htmlGz + cssGz + jsTotalGz + fontTotal)/1024).toFixed(1)} KB (meta <= 900 KB)`);
  console.log('-----------------------------------------------------------\n');
}

build();
