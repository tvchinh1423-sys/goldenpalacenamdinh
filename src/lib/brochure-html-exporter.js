'use client';

export const EXPORT_HTML_FILENAME = 'An-Pham-Tiec-Cuoi-2027-Golden-Palace.html';
export const FALLBACK_SITE_ORIGIN = 'https://goldenpalacenamdinh.com';

const EDIT_UTILITY_CLASSES = [
  'outline-1',
  'outline-dashed',
  'outline-amber-600/80',
  'bg-amber-50/40',
  'focus:outline-2',
  'focus:outline-amber-700',
  'focus:bg-amber-50',
  'ring-2',
  'ring-blue-500',
  'ring-offset-1',
  'rounded-xs',
  'hover:outline',
  'hover:outline-1',
  'hover:outline-dashed',
  'hover:outline-blue-400/70',
  'cursor-text',
  'cursor-pointer',
  'group',
];

const PRINT_CONFLICT_PATTERNS = [
  'landscape',
  '297mm',
  '#printable-wedding-menu',
  '#print-mount-point',
];

function containsConflictPattern(cssText = '') {
  const lower = cssText.toLowerCase();
  return PRINT_CONFLICT_PATTERNS.some((pattern) => lower.includes(pattern));
}

async function blobToDataUrlAsync(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

let cachedEmbeddedFontsResult = null;

async function collectFallbackFontsFromStylesheets() {
  if (typeof document === 'undefined') {
    return { css: '', fontFaceCount: 0 };
  }

  const blocks = [];
  const urlCache = new Map();

  for (const sheet of Array.from(document.styleSheets || [])) {
    let rules;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    if (!rules) continue;

    for (const rule of Array.from(rules)) {
      const isFontFace =
        (typeof CSSFontFaceRule !== 'undefined' && rule instanceof CSSFontFaceRule) ||
        rule.type === 5;
      if (!isFontFace) continue;

      const cssText = rule.cssText || '';
      const lower = cssText.toLowerCase();
      let canonicalFamily = null;
      if (lower.includes('montserrat')) canonicalFamily = 'Montserrat';
      else if (lower.includes('playfair')) canonicalFamily = 'Playfair Display';
      if (!canonicalFamily) continue;

      const urlMatch = cssText.match(/url\((['"]?)([^)'"]+\.woff2[^)'"]*)\1\)/i);
      if (!urlMatch || !urlMatch[2]) continue;

      const fetchHref = (() => {
        try {
          return sheet.href ? new URL(urlMatch[2], sheet.href).href : toLocalFetchUrl(urlMatch[2]);
        } catch {
          return toLocalFetchUrl(urlMatch[2]);
        }
      })();
      let dataUri = urlCache.get(fetchHref);
      if (!dataUri) {
        try {
          const res = await fetch(fetchHref, { credentials: 'same-origin' });
          if (!res.ok) continue;
          const blob = await res.blob();
          const rawData = await blobToDataUrlAsync(blob);
          dataUri = rawData.replace(/^data:[^;]+;base64,/i, 'data:font/woff2;base64,');
          urlCache.set(fetchHref, dataUri);
        } catch {
          continue;
        }
      }

      let rewritten = cssText
        .replace(/font-family\s*:[^;]+;/i, `font-family: '${canonicalFamily}';`)
        .replace(urlMatch[0], `url("${dataUri}")`);

      if (/font-display\s*:/i.test(rewritten)) {
        rewritten = rewritten.replace(/font-display\s*:[^;]+;/i, 'font-display: block;');
      } else {
        rewritten = rewritten.replace(/\}\s*$/, ' font-display: block; }');
      }
      blocks.push(rewritten);
    }
  }

  return {
    css: blocks.join('\n\n'),
    fontFaceCount: blocks.length,
  };
}

async function collectEmbeddedFontsCss() {
  if (cachedEmbeddedFontsResult && cachedEmbeddedFontsResult.fontFaceCount > 0) {
    return cachedEmbeddedFontsResult;
  }

  // Chiến lược 1: API đóng gói đầy đủ font WOFF2 Vietnamese + Latin Base64 từ server
  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/admin/brochure-fonts', {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.success && json?.css && Number(json?.fontFaceCount) > 0) {
          cachedEmbeddedFontsResult = {
            css: json.css,
            fontFaceCount: Number(json.fontFaceCount),
          };
          return cachedEmbeddedFontsResult;
        }
      }
    } catch {
      // Chuyển sang chiến lược fallback đọc trực tiếp WOFF2 nội bộ từ stylesheet Next.js
    }
  }

  // Chiến lược 2 (Fallback): Đọc trực tiếp @font-face .woff2 đang có trong Next.js stylesheet
  const fallback = await collectFallbackFontsFromStylesheets();
  if (fallback.fontFaceCount > 0) {
    cachedEmbeddedFontsResult = fallback;
  }
  return fallback;
}

function escapeStyleTagContent(cssText = '') {
  return String(cssText).replace(/<\/style/gi, '<\\/style');
}

function toAbsoluteFallbackUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${FALLBACK_SITE_ORIGIN}${path}`;
}

function toLocalFetchUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed;
  if (typeof window !== 'undefined') {
    try {
      return new URL(trimmed, window.location.origin).href;
    } catch {
      return trimmed;
    }
  }
  return toAbsoluteFallbackUrl(trimmed);
}

async function waitForLiveImages(rootElement) {
  if (!rootElement) return;
  const imgs = Array.from(rootElement.querySelectorAll('img'));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) {
        return typeof img.decode === 'function'
          ? img.decode().catch(() => {})
          : Promise.resolve();
      }
      return new Promise((resolve) => {
        const timer = setTimeout(resolve, 4000);
        const done = () => {
          clearTimeout(timer);
          resolve();
        };
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
      });
    })
  );
}

function collectCompiledCss() {
  if (typeof document === 'undefined') return '';
  const chunks = [];

  for (const sheet of Array.from(document.styleSheets || [])) {
    if (sheet.href && sheet.href.includes('fonts.googleapis.com')) {
      continue;
    }

    let rules;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    if (!rules) continue;

    for (const rule of Array.from(rules)) {
      const cssText = rule.cssText || '';

      // Embedded Base64 WOFF2 @font-face rules live in <style id="gp-embedded-fonts">;
      // drop all Next.js/external @font-face rules (including ../media/*.woff2) so offline HTML never hits missing files.
      if (
        (typeof CSSFontFaceRule !== 'undefined' && rule instanceof CSSFontFaceRule) ||
        rule.type === 5
      ) {
        continue;
      }

      // Filter @media print rules to avoid conflicts with the A4 landscape wedding menu print CSS
      if (
        (typeof CSSMediaRule !== 'undefined' && rule instanceof CSSMediaRule) ||
        rule.type === 4
      ) {
        const mediaText = (rule.conditionText || rule.media?.mediaText || '').toLowerCase();
        if (mediaText.includes('print')) {
          const safeInnerRules = [];
          for (const inner of Array.from(rule.cssRules || [])) {
            const innerText = inner.cssText || '';
            if (containsConflictPattern(innerText)) continue;
            safeInnerRules.push(innerText);
          }
          if (safeInnerRules.length > 0) {
            chunks.push(`@media print {\n${safeInnerRules.join('\n')}\n}`);
          }
          continue;
        }

        if (
          cssText.includes('#printable-wedding-menu') ||
          cssText.includes('#print-mount-point')
        ) {
          continue;
        }
        chunks.push(cssText);
        continue;
      }

      if (
        cssText.includes('#printable-wedding-menu') ||
        cssText.includes('#print-mount-point')
      ) {
        continue;
      }

      chunks.push(cssText);
    }
  }

  return escapeStyleTagContent(chunks.join('\n'));
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function encodeImageElementToDataUrl(imgEl, { isPng, maxDim }) {
  const naturalW = imgEl.naturalWidth || imgEl.width || 0;
  const naturalH = imgEl.naturalHeight || imgEl.height || 0;
  if (!naturalW || !naturalH) {
    throw new Error('Image dimensions unavailable');
  }

  let targetW = naturalW;
  let targetH = naturalH;
  if (targetW > maxDim || targetH > maxDim) {
    if (targetW >= targetH) {
      targetH = Math.round((targetH * maxDim) / targetW);
      targetW = maxDim;
    } else {
      targetW = Math.round((targetW * maxDim) / targetH);
      targetH = maxDim;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, targetW);
  canvas.height = Math.max(1, targetH);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.drawImage(imgEl, 0, 0, canvas.width, canvas.height);
  return isPng
    ? canvas.toDataURL('image/png')
    : canvas.toDataURL('image/jpeg', 0.88);
}

function loadImageElement(src, withCors = false) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (withCors) {
      img.crossOrigin = 'anonymous';
    }
    const timer = setTimeout(() => reject(new Error('Image load timeout')), 8000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = (err) => {
      clearTimeout(timer);
      reject(err);
    };
    img.src = src;
  });
}

async function convertUrlToDataUri(rawUrl, cache) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return { src: '', embedded: false };
  if (trimmed.startsWith('data:')) return { src: trimmed, embedded: true };

  const fetchUrl = toLocalFetchUrl(trimmed);
  const fallbackUrl = toAbsoluteFallbackUrl(trimmed);

  if (cache.has(fetchUrl)) {
    return cache.get(fetchUrl);
  }

  const lowerUrl = trimmed.toLowerCase();
  const isLogo = lowerUrl.includes('logo');
  const isPngHint = isLogo || /\.png(\?|$)/i.test(lowerUrl);

  // Strategy A: Fetch binary -> SVG DataURL or Canvas-compressed DataURL
  try {
    const res = await fetch(fetchUrl, { mode: 'cors', credentials: 'same-origin' });
    if (res.ok) {
      const blob = await res.blob();
      const mime = (blob.type || '').toLowerCase();
      if (mime.includes('svg')) {
        const svgData = await blobToDataUrl(blob);
        const result = { src: svgData, embedded: true };
        cache.set(fetchUrl, result);
        return result;
      }

      const isPng = isPngHint || mime === 'image/png';
      const maxDim = isLogo ? 256 : 1600;
      const objectUrl = URL.createObjectURL(blob);
      try {
        const imgEl = await loadImageElement(objectUrl, false);
        const dataUri = encodeImageElementToDataUrl(imgEl, { isPng, maxDim });
        const result = { src: dataUri, embedded: true };
        cache.set(fetchUrl, result);
        return result;
      } catch {
        const rawDataUri = await blobToDataUrl(blob);
        const result = { src: rawDataUri, embedded: true };
        cache.set(fetchUrl, result);
        return result;
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    }
  } catch {
    // Fall through to Strategy B
  }

  // Strategy B: Load via <img> with crossOrigin="anonymous" -> Canvas
  try {
    const maxDim = isLogo ? 256 : 1600;
    const imgEl = await loadImageElement(fetchUrl, true);
    const dataUri = encodeImageElementToDataUrl(imgEl, { isPng: isPngHint, maxDim });
    const result = { src: dataUri, embedded: true };
    cache.set(fetchUrl, result);
    return result;
  } catch {
    // Fall through to Strategy C
  }

  // Strategy C: Absolute URL fallback
  const fallbackResult = { src: fallbackUrl || fetchUrl, embedded: false };
  cache.set(fetchUrl, fallbackResult);
  return fallbackResult;
}

function sanitizeReadOnlyClone(clone) {
  clone.style.zoom = '';
  clone.style.transform = '';
  clone.setAttribute('contenteditable', 'false');

  // Remove admin-only/edit UI controls from exported HTML
  const removable = clone.querySelectorAll(
    '.print\\:hidden, [data-admin-only="true"], button, input, textarea, select'
  );
  removable.forEach((el) => el.remove());

  // Strip contentEditable, edit dashed outlines, hover rings, and inline event attributes
  for (const el of clone.querySelectorAll('*')) {
    const hadEditableStyles =
      el.classList.contains('outline-amber-600/80') ||
      el.classList.contains('bg-amber-50/40');

    if (el.hasAttribute('contenteditable')) {
      el.setAttribute('contenteditable', 'false');
    }

    for (const cls of EDIT_UTILITY_CLASSES) {
      el.classList.remove(cls);
    }
    if (hadEditableStyles) {
      el.classList.remove('rounded', 'px-0.5');
    }

    if (el.hasAttribute('tabindex')) {
      el.removeAttribute('tabindex');
    }

    for (const cls of Array.from(el.classList || [])) {
      if (cls.startsWith('__variable_') || cls.startsWith('__className_')) {
        el.classList.remove(cls);
      }
    }

    for (const attr of Array.from(el.attributes)) {
      if (attr.name.toLowerCase().startsWith('on')) {
        el.removeAttribute(attr.name);
      }
    }
  }

  // Normalize dynamic release-date markers across all pages
  const releaseDateNodes = Array.from(clone.querySelectorAll('.dynamic-release-date'));
  releaseDateNodes.forEach((node, idx) => {
    node.classList.add('dynamic-release-date');
    if (idx === 0) {
      node.id = 'dynamic-release-date';
    } else if (node.id === 'dynamic-release-date') {
      node.removeAttribute('id');
    }
    node.textContent = (node.textContent || '').trim();
    node.setAttribute('contenteditable', 'false');
  });

  return clone;
}

async function inlineImagesAndBackgrounds(clone) {
  const cache = new Map();
  let embeddedCount = 0;
  let fallbackCount = 0;

  const imgs = Array.from(clone.querySelectorAll('img'));
  await Promise.all(
    imgs.map(async (img) => {
      const rawSrc = img.getAttribute('src') || img.src || '';
      const { src, embedded } = await convertUrlToDataUri(rawSrc, cache);
      if (src) {
        img.setAttribute('src', src);
      }
      img.removeAttribute('srcset');
      img.setAttribute('loading', 'eager');
      img.setAttribute('decoding', 'sync');
      if (embedded) embeddedCount += 1;
      else fallbackCount += 1;
    })
  );

  // Also inline any CSS background-image url(...) inside inline style attributes
  const bgNodes = Array.from(clone.querySelectorAll('[style*="url("]'));
  for (const el of bgNodes) {
    const bgVal = el.style?.backgroundImage || '';
    const match = bgVal.match(/url\(["']?([^"')]+)["']?\)/i);
    if (match && match[1]) {
      const { src, embedded } = await convertUrlToDataUri(match[1], cache);
      if (src) {
        el.style.backgroundImage = `url("${src}")`;
      }
      if (embedded) embeddedCount += 1;
      else fallbackCount += 1;
    }
  }

  return {
    totalImages: imgs.length,
    embeddedCount,
    fallbackCount,
  };
}

function buildStandaloneStyles() {
  return `
:root,
html,
body,
#printable-brochure {
  --font-montserrat: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
  --font-playfair: 'Playfair Display', Georgia, 'Times New Roman', serif !important;
  --font-greatvibes: 'Playfair Display', Georgia, serif !important;
  --font-lora: 'Playfair Display', Georgia, serif !important;
  --font-cormorant: 'Playfair Display', Georgia, serif !important;
  --font-ballet: 'Playfair Display', Georgia, serif !important;
  --font-alexbrush: 'Playfair Display', Georgia, serif !important;
}

html, body {
  margin: 0;
  padding: 0;
  background-color: #e5e7eb;
  color: #111111;
  font-family: var(--font-montserrat);
  min-height: 100vh;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.font-montserrat {
  font-family: 'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
}

.font-playfair {
  font-family: 'Playfair Display', Georgia, 'Times New Roman', serif !important;
}

html, body, #printable-brochure, #printable-brochure * {
  -webkit-print-color-adjust: exact !important;
  print-color-adjust: exact !important;
  color-adjust: exact !important;
}

#printable-brochure,
#printable-brochure * {
  outline: none !important;
  cursor: default !important;
  user-select: text;
}

.gp-screen-wrapper {
  width: 100%;
  min-height: 100vh;
  padding: 28px 16px 48px 16px;
  box-sizing: border-box;
  background-color: #e5e7eb;
}

#printable-brochure {
  width: 100%;
  margin: 0 auto;
  zoom: 1 !important;
  transform: none !important;
}

#printable-brochure .print-a4-page {
  width: 210mm;
  height: 296mm;
  max-height: 296mm;
  box-sizing: border-box;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background-color: #ffffff;
  margin: 0 auto 24px auto;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.14), 0 2px 6px rgba(15, 23, 42, 0.08);
}

#printable-brochure .print-a4-page:last-of-type,
#printable-brochure .print-a4-page:last-child {
  margin-bottom: 0;
}

.gp-print-fab {
  position: fixed;
  top: 18px;
  right: 22px;
  z-index: 99999;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 11px 18px;
  border-radius: 9999px;
  border: 1.5px solid #b88920;
  background: linear-gradient(135deg, #d4af37 0%, #9a6b17 100%);
  color: #ffffff;
  font-family: var(--font-montserrat);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.02em;
  box-shadow: 0 10px 24px rgba(139, 105, 20, 0.35);
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
}

.gp-print-fab:hover {
  transform: translateY(-1px);
  box-shadow: 0 14px 28px rgba(139, 105, 20, 0.45);
}

.gp-print-fab:active {
  transform: translateY(0);
}

@page {
  size: A4 portrait;
  margin: 0;
}

@media print {
  .no-print,
  .gp-print-fab {
    display: none !important;
  }

  html,
  body {
    width: 210mm !important;
    min-height: 0 !important;
    height: auto !important;
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
    overflow: visible !important;
  }

  .gp-screen-wrapper {
    width: 210mm !important;
    min-height: 0 !important;
    height: auto !important;
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
  }

  #printable-brochure {
    width: 210mm !important;
    height: auto !important;
    margin: 0 !important;
    padding: 0 !important;
    zoom: 1 !important;
    transform: none !important;
  }

  #printable-brochure .print-a4-page {
    width: 210mm !important;
    height: 296mm !important;
    max-height: 296mm !important;
    box-sizing: border-box !important;
    margin: 0 !important;
    overflow: hidden !important;
    display: flex !important;
    flex-direction: column !important;
    justify-content: space-between !important;
    page-break-after: always !important;
    break-after: page !important;
    page-break-inside: avoid !important;
    break-inside: avoid !important;
    box-shadow: none !important;
    border: none !important;
  }

  #printable-brochure .print-a4-page:last-of-type,
  #printable-brochure .print-a4-page:last-child,
  #printable-brochure #print-page-11 {
    page-break-after: auto !important;
    break-after: auto !important;
    margin-bottom: 0 !important;
  }
}
`.trim();
}

function buildDynamicDateScript() {
  return `
(function () {
  function formatLocalDateDDMMYYYY(date) {
    var d = date instanceof Date ? date : new Date();
    var day = String(d.getDate()).padStart(2, '0');
    var month = String(d.getMonth() + 1).padStart(2, '0');
    var year = String(d.getFullYear());
    return day + '/' + month + '/' + year;
  }

  function updateBrochureReleaseDate() {
    var formatted = formatLocalDateDDMMYYYY(new Date());
    var nodes = document.querySelectorAll('#dynamic-release-date, .dynamic-release-date');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = formatted;
    }
    return formatted;
  }

  function preloadEmbeddedFonts() {
    if (!document.fonts || typeof document.fonts.load !== 'function') return;
    var specs = [
      '400 16px "Montserrat"',
      '500 16px "Montserrat"',
      '600 16px "Montserrat"',
      '700 16px "Montserrat"',
      'italic 400 16px "Montserrat"',
      '600 20px "Playfair Display"',
      '700 24px "Playfair Display"',
      'italic 400 16px "Playfair Display"'
    ];
    for (var i = 0; i < specs.length; i++) {
      try { document.fonts.load(specs[i]); } catch (e) {}
    }
  }

  function printBrochureA4() {
    updateBrochureReleaseDate();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        requestAnimationFrame(function () {
          window.print();
        });
      });
    } else {
      window.print();
    }
  }

  window.__updateBrochureReleaseDate = updateBrochureReleaseDate;
  window.__printBrochureA4 = printBrochureA4;

  function onDomReady() {
    updateBrochureReleaseDate();
    preloadEmbeddedFonts();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onDomReady);
  } else {
    onDomReady();
  }

  window.addEventListener('beforeprint', updateBrochureReleaseDate);
  window.addEventListener('pageshow', updateBrochureReleaseDate);
})();
`.trim();
}

export async function buildStandaloneBrochureHtml(sourceElement, options = {}) {
  if (!sourceElement) {
    throw new Error('Không tìm thấy vùng nội dung ấn phẩm (#printable-brochure) để xuất file.');
  }

  await waitForLiveImages(sourceElement);

  const embeddedFonts = await collectEmbeddedFontsCss();
  const compiledCss = collectCompiledCss();
  const rawClone = sourceElement.cloneNode(true);
  const sanitizedClone = sanitizeReadOnlyClone(rawClone);
  const imageStats = await inlineImagesAndBackgrounds(sanitizedClone);

  const title =
    options.title || 'Ấn Phẩm Tiệc Cưới 2027 — Golden Palace Nam Định';

  const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style id="gp-embedded-fonts">
${escapeStyleTagContent(embeddedFonts.css)}
  </style>
  <style id="gp-compiled-styles">
${compiledCss}
  </style>
  <style id="gp-standalone-print-styles">
${buildStandaloneStyles()}
  </style>
</head>
<body>
  <button
    type="button"
    class="no-print gp-print-fab"
    onclick="if(window.__printBrochureA4){window.__printBrochureA4();}else{window.print();}"
  >🖨️ In ấn phẩm A4</button>
  <main class="gp-screen-wrapper">
${sanitizedClone.outerHTML}
  </main>
  <script>
${buildDynamicDateScript()}
  </script>
</body>
</html>
`;

  const pageCount = sanitizedClone.querySelectorAll('.print-a4-page').length;
  return {
    html,
    pageCount,
    embeddedFontFaces: embeddedFonts.fontFaceCount,
    ...imageStats,
  };
}

export async function downloadStandaloneBrochureHtml(sourceElement, options = {}) {
  const filename = options.filename || EXPORT_HTML_FILENAME;
  const result = await buildStandaloneBrochureHtml(sourceElement, options);

  const blob = new Blob([result.html], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);

  try {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
  }

  return {
    filename,
    byteLength: blob.size,
    pageCount: result.pageCount,
    embeddedFontFaces: result.embeddedFontFaces,
    totalImages: result.totalImages,
    embeddedCount: result.embeddedCount,
    fallbackCount: result.fallbackCount,
  };
}
