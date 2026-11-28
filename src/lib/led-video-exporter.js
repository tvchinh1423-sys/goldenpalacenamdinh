// LED Stage Screen Video & Snapshot Exporter — Direct Precision Canvas 2D Engine (1920px Full HD)
// Renders directly via Canvas 2D + FontFace API to avoid html-to-image SVG <foreignObject> optical-size/font bugs.

const LED_FONT_CSS_VARS = [
  '--font-playfair',
  '--font-ballet',
  '--font-greatvibes',
  '--font-alexbrush',
  '--font-cormorant',
];

/**
 * Copy root Next.js font CSS variables onto a target DOM node if needed.
 */
export function applyFontVariablesToNode(node) {
  if (!node || typeof window === 'undefined') return () => {};
  const rootStyles = window.getComputedStyle(document.documentElement);
  const saved = [];

  LED_FONT_CSS_VARS.forEach((varName) => {
    const prev = node.style.getPropertyValue(varName);
    saved.push([varName, prev]);
    const resolved = rootStyles.getPropertyValue(varName).trim();
    if (resolved) {
      node.style.setProperty(varName, resolved);
    }
  });

  return () => {
    saved.forEach(([varName, prev]) => {
      if (prev) {
        node.style.setProperty(varName, prev);
      } else {
        node.style.removeProperty(varName);
      }
    });
  };
}

function formatDateDot(dateStr) {
  if (!dateStr) return '20.11.2026';
  if (dateStr.includes('-')) {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}.${parts[1]}.${parts[0]}`;
    }
  }
  return dateStr;
}

function getCanvasFontFamily(fontKey) {
  switch (fontKey) {
    case 'greatvibes':
      return '"Great Vibes", cursive';
    case 'alexbrush':
      return '"Alex Brush", cursive';
    case 'playfair':
      return '"Playfair Display", Didot, serif';
    case 'ballet':
    default:
      return '"Ballet", "Great Vibes", cursive';
  }
}

async function ensureCanvasFontsLoaded(fontKey, titlePx, groomPx, datePx) {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await document.fonts.ready;
    const scriptFamily = getCanvasFontFamily(fontKey).split(',')[0].trim();
    await Promise.allSettled([
      document.fonts.load(`900 ${titlePx}px "Playfair Display"`),
      document.fonts.load(`400 ${groomPx}px ${scriptFamily}`),
      document.fonts.load(`italic 300 ${groomPx}px "Playfair Display"`),
      document.fonts.load(`700 ${datePx}px "Playfair Display"`),
    ]);
  } catch (e) {}
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawSpacedText(ctx, text, centerX, centerY, letterSpacingPx) {
  const chars = Array.from(text);
  if (chars.length === 0) return;

  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth = widths.reduce((sum, w) => sum + w, 0) + letterSpacingPx * Math.max(0, chars.length - 1);

  let x = centerX - totalWidth / 2;
  ctx.textAlign = 'left';
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, x, centerY);
    x += widths[idx] + letterSpacingPx;
  });
}

function drawWeddingRings(ctx, centerX, centerY, size) {
  ctx.save();
  ctx.translate(centerX - size / 2, centerY - size / 2);
  const s = size / 100;
  ctx.scale(s, s);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
  ctx.shadowBlur = 10;

  const drawRing = (cx, cy, angleDeg, rx, ry, strokeStyle, lineWidth) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((angleDeg * Math.PI) / 180);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ctx.restore();
  };

  drawRing(38, 46, -28, 26, 15, '#000000', 8);
  drawRing(60, 56, 18, 26, 15, '#000000', 8);
  drawRing(38, 46, -28, 26, 15, '#ffffff', 4.5);
  drawRing(38, 46, -28, 20, 10, '#ffffff', 3);
  drawRing(60, 56, 18, 26, 15, '#ffffff', 4.5);
  drawRing(60, 56, 18, 20, 10, '#ffffff', 3);

  const drawDiamond = (pts) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.stroke();
  };
  drawDiamond([[26, 30], [32, 25], [38, 30], [32, 35]]);
  drawDiamond([[68, 62], [74, 57], [80, 62], [74, 67]]);

  ctx.restore();
}

function drawOverlayLayer(ctx, width, height, {
  logoImg,
  partyTitle,
  groomName,
  brideName,
  eventDate,
  fontKey,
  titleFontSize,
  groomFontSize,
  dateFontSize,
  showRings = false,
}) {
  const scale = width / 800; // Reference 800px width matching desktop modal preview

  // 1. Dark overlay tint (bg-black/25)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(0, 0, width, height);

  // 2. Vertical Spotlight Glow Beam (radial-gradient at top center)
  ctx.save();
  ctx.translate(width / 2, 0);
  ctx.scale(width * 0.25, height * 0.75);
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
  grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.08)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Top-left Golden Palace Logo Icon
  if (logoImg) {
    const logoH = 48 * scale; // md:h-12 (48px at 800px width)
    const logoW = (logoImg.naturalWidth / logoImg.naturalHeight) * logoH;
    const logoX = 24 * scale; // sm:left-6
    const logoY = 20 * scale; // sm:top-5
    ctx.save();
    ctx.shadowColor = 'rgba(227, 166, 56, 0.85)';
    ctx.shadowBlur = 12 * scale;
    ctx.drawImage(logoImg, logoX, logoY, logoW, logoH);
    ctx.restore();
  }

  // Vertical centers matching justify-evenly across top 70% height
  // Top content area: 70% of height; 3 rows evenly distributed with equal gaps
  const contentHeight = height * 0.70;
  const titleY = contentHeight * 0.22;
  const coupleY = contentHeight * 0.50;
  const dateY = contentHeight * 0.78;

  // 4. TẦNG 1: Event Title ("LỄ THÀNH HÔN")
  const titleText = (partyTitle || 'LỄ THÀNH HÔN').normalize('NFC').toUpperCase();
  const titlePx = Math.round((titleFontSize || 32) * scale);
  ctx.save();
  ctx.font = `900 ${titlePx}px "Playfair Display", "Cormorant Garamond", serif`;
  ctx.fillStyle = '#f8fafc';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.98)';
  ctx.shadowBlur = 18 * scale;
  ctx.shadowOffsetY = 4 * scale;
  drawSpacedText(ctx, titleText, width / 2, titleY, titlePx * 0.05);
  ctx.restore();

  // 5. TẦNG 2: Couple Names (Vu Quy: Bride & Groom, Else: Groom & Bride)
  const isVuQuy = (partyTitle || '').toLowerCase().includes('vu quy');
  const groomNorm = (groomName || 'Đức Hoàng').normalize('NFC');
  const brideNorm = (brideName || 'Thu Hương').normalize('NFC');
  const firstName = isVuQuy ? brideNorm : groomNorm;
  const secondName = isVuQuy ? groomNorm : brideNorm;

  const groomPxBase = Math.round((groomFontSize || 59) * scale);
  const scriptFont = getCanvasFontFamily(fontKey);

  const measureCoupleLayout = (px) => {
    const ampFont = `italic 300 ${px}px "Playfair Display", Didot, serif`;
    const nameFont = `400 ${px}px ${scriptFont}`;
    const visualGap = 26 * (px / (59 * scale)) * scale; // Equal visual gap on both sides of '&'

    ctx.font = nameFont;
    const m1 = ctx.measureText(firstName);
    const m2 = ctx.measureText(secondName);
    const vLeft1 = m1.actualBoundingBoxLeft ?? 0;
    const vRight1 = m1.actualBoundingBoxRight ?? m1.width;
    const vLeft2 = m2.actualBoundingBoxLeft ?? 0;
    const vRight2 = m2.actualBoundingBoxRight ?? m2.width;
    const vW1 = vLeft1 + vRight1;
    const vW2 = vLeft2 + vRight2;

    let vLeftMid = 0;
    let vWMid = 0;
    if (showRings) {
      vWMid = 48 * scale;
    } else {
      ctx.font = ampFont;
      const mAmp = ctx.measureText('&');
      vLeftMid = mAmp.actualBoundingBoxLeft ?? 0;
      vWMid = vLeftMid + (mAmp.actualBoundingBoxRight ?? mAmp.width);
    }

    const totalVisualW = vW1 + visualGap + vWMid + visualGap + vW2;
    return {
      px, ampFont, nameFont, visualGap,
      vLeft1, vW1, vLeftMid, vWMid, vLeft2, totalVisualW,
    };
  };

  let layout = measureCoupleLayout(groomPxBase);
  const maxAllowedW = width * 0.88;
  if (layout.totalVisualW > maxAllowedW) {
    const shrinkRatio = maxAllowedW / layout.totalVisualW;
    layout = measureCoupleLayout(Math.max(24, Math.floor(groomPxBase * shrinkRatio)));
  }

  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.98)';
  ctx.shadowBlur = 25 * scale;
  ctx.shadowOffsetY = 4 * scale;
  ctx.textAlign = 'left';

  const startVisualX = (width - layout.totalVisualW) / 2;

  // Draw First Name
  ctx.font = layout.nameFont;
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(firstName, startVisualX + layout.vLeft1, coupleY);

  // Draw '&' or Wedding Rings with equal visual gap on both sides
  const midVisualStart = startVisualX + layout.vW1 + layout.visualGap;
  if (showRings) {
    drawWeddingRings(ctx, midVisualStart + layout.vWMid / 2, coupleY, layout.vWMid);
  } else {
    ctx.font = layout.ampFont;
    ctx.fillStyle = '#f1f5f9';
    ctx.fillText('&', midVisualStart + layout.vLeftMid, coupleY);
  }

  // Draw Second Name
  const secondVisualStart = midVisualStart + layout.vWMid + layout.visualGap;
  ctx.font = layout.nameFont;
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(secondName, secondVisualStart + layout.vLeft2, coupleY);
  ctx.restore();

  // 6. TẦNG 3: Wedding Date ("28.11.2026")
  const dateText = formatDateDot(eventDate);
  const datePx = Math.round((dateFontSize || 24) * scale);
  ctx.save();
  ctx.font = `700 ${datePx}px "Playfair Display", Didot, "Times New Roman", serif`;
  ctx.fillStyle = '#f8fafc';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.98)';
  ctx.shadowBlur = 20 * scale;
  ctx.shadowOffsetY = 4 * scale;
  drawSpacedText(ctx, dateText, width / 2, dateY, datePx * 0.14);
  ctx.restore();
}

export async function exportLedSnapshotPng({
  imageUrl,
  partyTitle = 'LỄ THÀNH HÔN',
  groomName = 'Đức Hoàng',
  brideName = 'Thu Hương',
  eventDate = '2026-11-20',
  fontKey = 'ballet',
  titleFontSize = 32,
  groomFontSize = 59,
  dateFontSize = 24,
  aspectRatio = '704/384',
  showRings = false,
  targetNodeId = 'fullscreen-led-stage-screen',
  fallbackNodeId = 'led-stage-screen-canvas',
  secondaryNodeId = 'led-stage-customizer-preview',
}) {
  const targetWidth = 1920;
  let ratioMultiplier = 384 / 704;
  if (aspectRatio.includes('336')) ratioMultiplier = 336 / 704;
  if (aspectRatio.includes('272')) ratioMultiplier = 272 / 512;
  const targetHeight = Math.round(targetWidth * ratioMultiplier);

  const scale = targetWidth / 800;
  await ensureCanvasFontsLoaded(
    fontKey,
    Math.round(titleFontSize * scale),
    Math.round(groomFontSize * scale),
    Math.round(dateFontSize * scale)
  );

  const domNode = document.getElementById(targetNodeId) ||
                  document.getElementById(fallbackNodeId) ||
                  document.getElementById(secondaryNodeId);
  const videoEl = domNode?.querySelector('video');

  const [logoImg, bgImg] = await Promise.all([
    loadImage('/logo-icon.png'),
    (!videoEl && imageUrl) ? loadImage(imageUrl) : Promise.resolve(null),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (videoEl && videoEl.readyState >= 2) {
    ctx.drawImage(videoEl, 0, 0, targetWidth, targetHeight);
  } else if (bgImg) {
    ctx.drawImage(bgImg, 0, 0, targetWidth, targetHeight);
  } else {
    ctx.fillStyle = '#050508';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  }

  drawOverlayLayer(ctx, targetWidth, targetHeight, {
    logoImg,
    partyTitle,
    groomName,
    brideName,
    eventDate,
    fontKey,
    titleFontSize,
    groomFontSize,
    dateFontSize,
    showRings,
  });

  const dataUrl = canvas.toDataURL('image/png', 1.0);
  const groomClean = (groomName || 'chinh').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const brideClean = (brideName || 'ha').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const link = document.createElement('a');
  link.download = `phong-led-san-khau-${groomClean}-${brideClean}.png`;
  link.href = dataUrl;
  link.click();
}

export async function exportLedVideoWithOverlay({
  videoUrl,
  imageUrl,
  partyTitle = 'LỄ THÀNH HÔN',
  groomName = 'Đức Hoàng',
  brideName = 'Thu Hương',
  eventDate = '2026-11-20',
  fontKey = 'ballet',
  titleFontSize = 32,
  groomFontSize = 59,
  dateFontSize = 24,
  aspectRatio = '704/384',
  durationSeconds = 6,
  showRings = false,
  targetNodeId = 'fullscreen-led-stage-screen',
  fallbackNodeId = 'led-stage-screen-canvas',
  secondaryNodeId = 'led-stage-customizer-preview',
  onProgress
}) {
  return new Promise(async (resolve, reject) => {
    try {
      // 1. Setup Full HD 1920x... Output Canvas
      const targetWidth = 1920;
      let ratioMultiplier = 384 / 704;
      if (aspectRatio.includes('336')) ratioMultiplier = 336 / 704;
      if (aspectRatio.includes('272')) ratioMultiplier = 272 / 512;
      const targetHeight = Math.round(targetWidth * ratioMultiplier);

      // 2. Ensure exact fonts & logo are loaded at Full HD scale
      const scale = targetWidth / 800;
      await ensureCanvasFontsLoaded(
        fontKey,
        Math.round(titleFontSize * scale),
        Math.round(groomFontSize * scale),
        Math.round(dateFontSize * scale)
      );

      const domNode = document.getElementById(targetNodeId) ||
                      document.getElementById(fallbackNodeId) ||
                      document.getElementById(secondaryNodeId) ||
                      document.querySelector('[id*="led-stage"]');
      const videoEl = domNode?.querySelector('video');

      const [logoImg, bgImg] = await Promise.all([
        loadImage('/logo-icon.png'),
        (!videoEl && imageUrl) ? loadImage(imageUrl) : Promise.resolve(null),
      ]);

      // 3. Pre-render static overlay layer once into an offscreen 1920px canvas for smooth 30fps compositing
      const overlayCanvas = document.createElement('canvas');
      overlayCanvas.width = targetWidth;
      overlayCanvas.height = targetHeight;
      const overlayCtx = overlayCanvas.getContext('2d');
      overlayCtx.imageSmoothingEnabled = true;
      overlayCtx.imageSmoothingQuality = 'high';

      drawOverlayLayer(overlayCtx, targetWidth, targetHeight, {
        logoImg,
        partyTitle,
        groomName,
        brideName,
        eventDate,
        fontKey,
        titleFontSize,
        groomFontSize,
        dateFontSize,
        showRings,
      });

      const recordCanvas = document.createElement('canvas');
      recordCanvas.width = targetWidth;
      recordCanvas.height = targetHeight;
      const recordCtx = recordCanvas.getContext('2d');
      recordCtx.imageSmoothingEnabled = true;
      recordCtx.imageSmoothingQuality = 'high';

      // 4. Pre-warm Video playback
      if (videoEl) {
        try {
          if (videoEl.paused) await videoEl.play();
        } catch (e) {}

        let retry = 0;
        while ((videoEl.readyState < 2 || videoEl.currentTime < 0.05) && retry < 35) {
          await new Promise(r => setTimeout(r, 40));
          retry++;
        }
      }

      // 5. MediaRecorder Stream Recording at 30 FPS
      const stream = recordCanvas.captureStream(30);

      let mimeType = 'video/mp4';
      if (typeof MediaRecorder !== 'undefined') {
        if (MediaRecorder.isTypeSupported('video/mp4;codecs=avc1.42E01E')) {
          mimeType = 'video/mp4;codecs=avc1.42E01E';
        } else if (MediaRecorder.isTypeSupported('video/mp4')) {
          mimeType = 'video/mp4';
        } else if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9')) {
          mimeType = 'video/webm;codecs=vp9';
        } else {
          mimeType = 'video/webm';
        }
      }

      let mediaRecorder;
      try {
        mediaRecorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 35000000 });
      } catch (e) {
        try {
          mediaRecorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 15000000 });
        } catch (e2) {
          mediaRecorder = new MediaRecorder(stream, { mimeType });
        }
      }

      const chunks = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const totalFrames = durationSeconds * 30;
      let currentFrame = 0;

      mediaRecorder.start(100);

      const frameInterval = setInterval(() => {
        recordCtx.clearRect(0, 0, targetWidth, targetHeight);

        if (videoEl && videoEl.readyState >= 2) {
          recordCtx.drawImage(videoEl, 0, 0, targetWidth, targetHeight);
        } else if (bgImg) {
          recordCtx.drawImage(bgImg, 0, 0, targetWidth, targetHeight);
        } else {
          recordCtx.fillStyle = '#050508';
          recordCtx.fillRect(0, 0, targetWidth, targetHeight);
        }

        recordCtx.drawImage(overlayCanvas, 0, 0, targetWidth, targetHeight);

        currentFrame++;
        if (onProgress) onProgress(Math.min(100, Math.round((currentFrame / totalFrames) * 100)));

        if (currentFrame >= totalFrames) {
          clearInterval(frameInterval);
          mediaRecorder.stop();
        }
      }, 1000 / 30);

      mediaRecorder.onstop = () => {
        const blobType = mimeType.split(';')[0] || 'video/mp4';
        const blob = new Blob(chunks, { type: blobType });
        const url = URL.createObjectURL(blob);

        const isVuQuy = (partyTitle || '').toLowerCase().includes('vu quy');
        const groomClean = (groomName || 'chinh').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
        const brideClean = (brideName || 'ha').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
        const fileName = isVuQuy
          ? `phong-led-san-khau-vu-quy-${brideClean}-${groomClean}.mp4`
          : `phong-led-san-khau-${groomClean}-${brideClean}.mp4`;

        const isIOS = typeof navigator !== 'undefined' && (
          /iPad|iPhone|iPod/.test(navigator.userAgent) ||
          (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
        );

        if (isIOS) {
          const newWin = window.open(url, '_blank');
          if (!newWin) window.location.href = url;
        } else {
          const link = document.createElement('a');
          link.style.display = 'none';
          link.href = url;
          link.setAttribute('download', fileName);
          document.body.appendChild(link);
          link.click();

          setTimeout(() => {
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
          }, 3000);
        }

        resolve({ success: true, url, fileName });
      };
    } catch (err) {
      console.error('Video Export Exception:', err);
      reject(err);
    }
  });
}
