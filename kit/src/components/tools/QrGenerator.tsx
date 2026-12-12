'use client';

import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import {
  Download,
  Link2,
  Wifi,
  Phone,
  AlignLeft,
  Check,
  Palette,
  Sparkles,
  Mail,
  Copy,
  Image as ImageIcon,
  Trash2,
  Shapes,
  Frame,
} from 'lucide-react';

interface QrGeneratorProps {
  locale?: string;
  dict?: any;
}

type QrType = 'url' | 'text' | 'wifi' | 'phone' | 'email';
type DotStyle = 'square' | 'dots' | 'rounded' | 'diamond' | 'classy';
type EyeStyle = 'square' | 'rounded' | 'circle';
type LogoShape = 'rounded' | 'circle' | 'square';
type FrameStyle = 'none' | 'simple' | 'badge';

interface DesignPreset {
  id: string;
  labelFa: string;
  labelEn: string;
  fgColor: string;
  fgColor2: string;
  useGradient: boolean;
  bgColor: string;
  eyeColor: string;
  dotStyle: DotStyle;
  eyeStyle: EyeStyle;
  frameStyle: FrameStyle;
}

const DESIGN_PRESETS: DesignPreset[] = [
  {
    id: 'classic',
    labelFa: 'کلاسیک',
    labelEn: 'Classic',
    fgColor: '#0f172a',
    fgColor2: '#0f172a',
    useGradient: false,
    bgColor: '#ffffff',
    eyeColor: '#0f172a',
    dotStyle: 'square',
    eyeStyle: 'square',
    frameStyle: 'none',
  },
  {
    id: 'ocean',
    labelFa: 'اقیانوسی مدرن',
    labelEn: 'Ocean Dots',
    fgColor: '#2563eb',
    fgColor2: '#06b6d4',
    useGradient: true,
    bgColor: '#ffffff',
    eyeColor: '#1d4ed8',
    dotStyle: 'dots',
    eyeStyle: 'rounded',
    frameStyle: 'badge',
  },
  {
    id: 'sunset',
    labelFa: 'اینستاگرامی',
    labelEn: 'Sunset Pop',
    fgColor: '#e11d48',
    fgColor2: '#f59e0b',
    useGradient: true,
    bgColor: '#ffffff',
    eyeColor: '#be123c',
    dotStyle: 'rounded',
    eyeStyle: 'circle',
    frameStyle: 'badge',
  },
  {
    id: 'emerald',
    labelFa: 'زمردی مینیمال',
    labelEn: 'Emerald',
    fgColor: '#059669',
    fgColor2: '#10b981',
    useGradient: true,
    bgColor: '#f8fafc',
    eyeColor: '#047857',
    dotStyle: 'classy',
    eyeStyle: 'rounded',
    frameStyle: 'simple',
  },
  {
    id: 'luxury',
    labelFa: 'دارک طلایی',
    labelEn: 'Dark Gold',
    fgColor: '#f59e0b',
    fgColor2: '#fde047',
    useGradient: true,
    bgColor: '#0f172a',
    eyeColor: '#fbbf24',
    dotStyle: 'diamond',
    eyeStyle: 'rounded',
    frameStyle: 'simple',
  },
];

function isFinderModule(row: number, col: number, count: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= count - 7;
  const inBottomLeft = row >= count - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function QrGenerator({ locale = 'fa' }: QrGeneratorProps) {
  const isEn = locale === 'en';
  const [type, setType] = useState<QrType>('url');

  // Content fields
  const [url, setUrl] = useState('https://zebracode.ir');
  const [text, setText] = useState('');
  const [phone, setPhone] = useState('09123456789');
  const [email, setEmail] = useState('info@example.com');
  const [emailSubject, setEmailSubject] = useState('');

  // Wi-Fi fields
  const [ssid, setSsid] = useState('My-WiFi');
  const [wifiPassword, setWifiPassword] = useState('');
  const [wifiEncryption, setWifiEncryption] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [wifiHidden, setWifiHidden] = useState<boolean>(false);

  // Design customization
  const [dotStyle, setDotStyle] = useState<DotStyle>('rounded');
  const [eyeStyle, setEyeStyle] = useState<EyeStyle>('rounded');
  const [fgColor, setFgColor] = useState('#0f172a');
  const [fgColor2, setFgColor2] = useState('#2563eb');
  const [useGradient, setUseGradient] = useState<boolean>(false);
  const [eyeColor, setEyeColor] = useState('#0f172a');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [size, setSize] = useState<number>(512);
  const [errorCorrection, setErrorCorrection] = useState<'L' | 'M' | 'Q' | 'H'>('M');

  // Frame customization
  const [frameStyle, setFrameStyle] = useState<FrameStyle>('none');
  const [frameLabel, setFrameLabel] = useState<string>(isEn ? 'SCAN ME' : 'اسکن کنید');

  // Logo customization
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [logoSizePercent, setLogoSizePercent] = useState<number>(22);
  const [logoShape, setLogoShape] = useState<LogoShape>('rounded');
  const [logoPadding, setLogoPadding] = useState<boolean>(true);
  const logoImgRef = useRef<HTMLImageElement | null>(null);

  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const getQrValue = () => {
    switch (type) {
      case 'url':
        return url.trim() || 'https://zebracode.ir';
      case 'text':
        return text.trim() || 'ZebraCode QR';
      case 'phone':
        return `tel:${phone.trim()}`;
      case 'email':
        return `mailto:${email.trim()}${emailSubject ? `?subject=${encodeURIComponent(emailSubject)}` : ''}`;
      case 'wifi':
        return `WIFI:S:${ssid};T:${wifiEncryption};P:${wifiPassword};H:${wifiHidden ? 'true' : 'false'};;`;
      default:
        return url;
    }
  };

  const applyPreset = (preset: DesignPreset) => {
    setFgColor(preset.fgColor);
    setFgColor2(preset.fgColor2);
    setUseGradient(preset.useGradient);
    setBgColor(preset.bgColor);
    setEyeColor(preset.eyeColor);
    setDotStyle(preset.dotStyle);
    setEyeStyle(preset.eyeStyle);
    setFrameStyle(preset.frameStyle);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      if (!result) return;
      const img = new Image();
      img.onload = () => {
        logoImgRef.current = img;
        setLogoDataUrl(result);
        // Automatically boost ECC to H for reliable scanning with a center logo
        setErrorCorrection('H');
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const removeLogo = () => {
    logoImgRef.current = null;
    setLogoDataUrl(null);
  };

  // Render QR onto Canvas (used for live preview + PNG download + copy)
  useEffect(() => {
    const val = getQrValue();
    const effectiveEcc = logoDataUrl ? 'H' : errorCorrection;
    let qr: ReturnType<typeof QRCode.create>;
    try {
      qr = QRCode.create(val, { errorCorrectionLevel: effectiveEcc });
    } catch {
      return;
    }

    const count = qr.modules.size;
    const marginModules = 3;
    const totalModules = count + marginModules * 2;
    const extraBottom = frameStyle === 'badge' ? Math.round(size * 0.16) : frameStyle === 'simple' ? Math.round(size * 0.12) : 0;
    const canvasW = size;
    const canvasH = size + extraBottom;

    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = bgColor;
    if (frameStyle !== 'none') {
      drawRoundedRectPath(ctx, 0, 0, canvasW, canvasH, Math.round(size * 0.06));
      ctx.fill();
      ctx.strokeStyle = eyeColor;
      ctx.lineWidth = Math.max(4, Math.round(size * 0.015));
      ctx.stroke();
    } else {
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    const cellSize = size / totalModules;
    const offset = marginModules * cellSize;

    // Fill style for data modules
    let moduleFill: string | CanvasGradient = fgColor;
    if (useGradient) {
      const grad = ctx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, fgColor);
      grad.addColorStop(1, fgColor2);
      moduleFill = grad;
    }

    // Center logo clear zone (in module coordinates)
    const logoRatio = logoDataUrl ? logoSizePercent / 100 : 0;
    const clearRadiusModules = logoDataUrl ? (count * logoRatio) / 2 + 0.65 : 0;
    const centerMod = count / 2;

    // Draw data modules (skipping finder eyes and logo clear zone)
    ctx.fillStyle = moduleFill;
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (!qr.modules.get(r, c)) continue;
        if (isFinderModule(r, c, count)) continue;

        if (
          logoDataUrl &&
          logoPadding &&
          Math.abs(r + 0.5 - centerMod) < clearRadiusModules &&
          Math.abs(c + 0.5 - centerMod) < clearRadiusModules
        ) {
          continue;
        }

        const x = offset + c * cellSize;
        const y = offset + r * cellSize;

        if (dotStyle === 'square') {
          ctx.fillRect(x, y, cellSize + 0.4, cellSize + 0.4);
        } else if (dotStyle === 'dots') {
          ctx.beginPath();
          ctx.arc(x + cellSize / 2, y + cellSize / 2, cellSize * 0.43, 0, Math.PI * 2);
          ctx.fill();
        } else if (dotStyle === 'rounded') {
          drawRoundedRectPath(ctx, x + cellSize * 0.07, y + cellSize * 0.07, cellSize * 0.86, cellSize * 0.86, cellSize * 0.3);
          ctx.fill();
        } else if (dotStyle === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(x + cellSize / 2, y + cellSize * 0.05);
          ctx.lineTo(x + cellSize * 0.95, y + cellSize / 2);
          ctx.lineTo(x + cellSize / 2, y + cellSize * 0.95);
          ctx.lineTo(x + cellSize * 0.05, y + cellSize / 2);
          ctx.closePath();
          ctx.fill();
        } else if (dotStyle === 'classy') {
          drawRoundedRectPath(ctx, x + cellSize * 0.04, y + cellSize * 0.04, cellSize * 0.92, cellSize * 0.92, cellSize * 0.46);
          ctx.fill();
        }
      }
    }

    // Draw 3 Finder Eyes (top-left, top-right, bottom-left)
    const eyeOrigins = [
      { r: 0, c: 0 },
      { r: 0, c: count - 7 },
      { r: count - 7, c: 0 },
    ];
    for (const origin of eyeOrigins) {
      const ex = offset + origin.c * cellSize;
      const ey = offset + origin.r * cellSize;
      const outerSize = 7 * cellSize;
      const midSize = 5 * cellSize;
      const innerSize = 3 * cellSize;

      if (eyeStyle === 'circle') {
        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.arc(ex + outerSize / 2, ey + outerSize / 2, outerSize / 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = bgColor;
        ctx.beginPath();
        ctx.arc(ex + outerSize / 2, ey + outerSize / 2, midSize / 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.arc(ex + outerSize / 2, ey + outerSize / 2, innerSize / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const outerR = eyeStyle === 'rounded' ? cellSize * 1.6 : 0;
        const midR = eyeStyle === 'rounded' ? cellSize * 1.1 : 0;
        const innerR = eyeStyle === 'rounded' ? cellSize * 0.8 : 0;

        ctx.fillStyle = eyeColor;
        drawRoundedRectPath(ctx, ex, ey, outerSize, outerSize, outerR);
        ctx.fill();

        ctx.fillStyle = bgColor;
        drawRoundedRectPath(ctx, ex + cellSize, ey + cellSize, midSize, midSize, midR);
        ctx.fill();

        ctx.fillStyle = eyeColor;
        drawRoundedRectPath(ctx, ex + 2 * cellSize, ey + 2 * cellSize, innerSize, innerSize, innerR);
        ctx.fill();
      }
    }

    // Draw Center Logo if uploaded
    if (logoDataUrl && logoImgRef.current) {
      const qrInnerPx = count * cellSize;
      const logoPx = qrInnerPx * (logoSizePercent / 100);
      const lx = (size - logoPx) / 2;
      const ly = (size - logoPx) / 2;
      const padPx = logoPadding ? Math.max(6, Math.round(logoPx * 0.1)) : 0;

      if (logoPadding) {
        ctx.fillStyle = bgColor;
        if (logoShape === 'circle') {
          ctx.beginPath();
          ctx.arc(size / 2, size / 2, logoPx / 2 + padPx, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const r = logoShape === 'rounded' ? logoPx * 0.22 : 0;
          drawRoundedRectPath(ctx, lx - padPx, ly - padPx, logoPx + padPx * 2, logoPx + padPx * 2, r);
          ctx.fill();
        }
      }

      ctx.save();
      if (logoShape === 'circle') {
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, logoPx / 2, 0, Math.PI * 2);
        ctx.clip();
      } else if (logoShape === 'rounded') {
        drawRoundedRectPath(ctx, lx, ly, logoPx, logoPx, logoPx * 0.18);
        ctx.clip();
      }
      ctx.drawImage(logoImgRef.current, lx, ly, logoPx, logoPx);
      ctx.restore();
    }

    // Draw Frame Caption
    if (frameStyle !== 'none' && frameLabel.trim()) {
      const labelY = size + extraBottom / 2 - 4;
      const fontSize = Math.max(18, Math.round(size * 0.062));
      ctx.font = `bold ${fontSize}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (frameStyle === 'badge') {
        const pillW = Math.min(canvasW * 0.72, Math.max(canvasW * 0.42, ctx.measureText(frameLabel).width + 44));
        const pillH = extraBottom * 0.68;
        ctx.fillStyle = eyeColor;
        drawRoundedRectPath(ctx, (canvasW - pillW) / 2, labelY - pillH / 2, pillW, pillH, pillH / 2);
        ctx.fill();
        ctx.fillStyle = bgColor;
        ctx.fillText(frameLabel.trim(), canvasW / 2, labelY);
      } else {
        ctx.fillStyle = eyeColor;
        ctx.fillText(frameLabel.trim(), canvasW / 2, labelY);
      }
    }

    setQrDataUrl(canvas.toDataURL('image/png'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    type,
    url,
    text,
    phone,
    email,
    emailSubject,
    ssid,
    wifiPassword,
    wifiEncryption,
    wifiHidden,
    dotStyle,
    eyeStyle,
    fgColor,
    fgColor2,
    useGradient,
    eyeColor,
    bgColor,
    size,
    errorCorrection,
    frameStyle,
    frameLabel,
    logoDataUrl,
    logoSizePercent,
    logoShape,
    logoPadding,
  ]);

  const handleDownloadPNG = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `qrcode-${type}-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // True custom SVG export matching dot style, eye style, gradient, frame, and logo
  const handleDownloadSVG = () => {
    const val = getQrValue();
    const effectiveEcc = logoDataUrl ? 'H' : errorCorrection;
    let qr: ReturnType<typeof QRCode.create>;
    try {
      qr = QRCode.create(val, { errorCorrectionLevel: effectiveEcc });
    } catch {
      return;
    }

    const count = qr.modules.size;
    const marginModules = 3;
    const totalModules = count + marginModules * 2;
    const cell = size / totalModules;
    const offset = marginModules * cell;
    const extraBottom = frameStyle === 'badge' ? Math.round(size * 0.16) : frameStyle === 'simple' ? Math.round(size * 0.12) : 0;
    const canvasH = size + extraBottom;

    const fillRef = useGradient ? 'url(#qrGrad)' : fgColor;
    const clearRadiusModules = logoDataUrl ? (count * (logoSizePercent / 100)) / 2 + 0.65 : 0;
    const centerMod = count / 2;

    const shapes: string[] = [];
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (!qr.modules.get(r, c) || isFinderModule(r, c, count)) continue;
        if (
          logoDataUrl &&
          logoPadding &&
          Math.abs(r + 0.5 - centerMod) < clearRadiusModules &&
          Math.abs(c + 0.5 - centerMod) < clearRadiusModules
        ) {
          continue;
        }
        const x = offset + c * cell;
        const y = offset + r * cell;
        if (dotStyle === 'square') {
          shapes.push(`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(cell + 0.3).toFixed(2)}" height="${(cell + 0.3).toFixed(2)}" fill="${fillRef}"/>`);
        } else if (dotStyle === 'dots') {
          shapes.push(`<circle cx="${(x + cell / 2).toFixed(2)}" cy="${(y + cell / 2).toFixed(2)}" r="${(cell * 0.43).toFixed(2)}" fill="${fillRef}"/>`);
        } else if (dotStyle === 'rounded' || dotStyle === 'classy') {
          const rx = dotStyle === 'classy' ? cell * 0.46 : cell * 0.3;
          shapes.push(`<rect x="${(x + cell * 0.06).toFixed(2)}" y="${(y + cell * 0.06).toFixed(2)}" width="${(cell * 0.88).toFixed(2)}" height="${(cell * 0.88).toFixed(2)}" rx="${rx.toFixed(2)}" fill="${fillRef}"/>`);
        } else if (dotStyle === 'diamond') {
          const pts = `${(x + cell / 2).toFixed(2)},${(y + cell * 0.05).toFixed(2)} ${(x + cell * 0.95).toFixed(2)},${(y + cell / 2).toFixed(2)} ${(x + cell / 2).toFixed(2)},${(y + cell * 0.95).toFixed(2)} ${(x + cell * 0.05).toFixed(2)},${(y + cell / 2).toFixed(2)}`;
          shapes.push(`<polygon points="${pts}" fill="${fillRef}"/>`);
        }
      }
    }

    const eyeOrigins = [
      { r: 0, c: 0 },
      { r: 0, c: count - 7 },
      { r: count - 7, c: 0 },
    ];
    for (const origin of eyeOrigins) {
      const ex = offset + origin.c * cell;
      const ey = offset + origin.r * cell;
      const outer = 7 * cell;
      const mid = 5 * cell;
      const inner = 3 * cell;
      if (eyeStyle === 'circle') {
        const cx = (ex + outer / 2).toFixed(2);
        const cy = (ey + outer / 2).toFixed(2);
        shapes.push(`<circle cx="${cx}" cy="${cy}" r="${(outer / 2).toFixed(2)}" fill="${eyeColor}"/>`);
        shapes.push(`<circle cx="${cx}" cy="${cy}" r="${(mid / 2).toFixed(2)}" fill="${bgColor}"/>`);
        shapes.push(`<circle cx="${cx}" cy="${cy}" r="${(inner / 2).toFixed(2)}" fill="${eyeColor}"/>`);
      } else {
        const oR = eyeStyle === 'rounded' ? cell * 1.6 : 0;
        const mR = eyeStyle === 'rounded' ? cell * 1.1 : 0;
        const iR = eyeStyle === 'rounded' ? cell * 0.8 : 0;
        shapes.push(`<rect x="${ex.toFixed(2)}" y="${ey.toFixed(2)}" width="${outer.toFixed(2)}" height="${outer.toFixed(2)}" rx="${oR.toFixed(2)}" fill="${eyeColor}"/>`);
        shapes.push(`<rect x="${(ex + cell).toFixed(2)}" y="${(ey + cell).toFixed(2)}" width="${mid.toFixed(2)}" height="${mid.toFixed(2)}" rx="${mR.toFixed(2)}" fill="${bgColor}"/>`);
        shapes.push(`<rect x="${(ex + 2 * cell).toFixed(2)}" y="${(ey + 2 * cell).toFixed(2)}" width="${inner.toFixed(2)}" height="${inner.toFixed(2)}" rx="${iR.toFixed(2)}" fill="${eyeColor}"/>`);
      }
    }

    let logoSvg = '';
    if (logoDataUrl) {
      const logoPx = count * cell * (logoSizePercent / 100);
      const lx = (size - logoPx) / 2;
      const ly = (size - logoPx) / 2;
      const padPx = logoPadding ? Math.max(6, Math.round(logoPx * 0.1)) : 0;
      const clipShape =
        logoShape === 'circle'
          ? `<circle cx="${size / 2}" cy="${size / 2}" r="${logoPx / 2}"/>`
          : `<rect x="${lx}" y="${ly}" width="${logoPx}" height="${logoPx}" rx="${logoShape === 'rounded' ? logoPx * 0.18 : 0}"/>`;
      const bgPad = logoPadding
        ? logoShape === 'circle'
          ? `<circle cx="${size / 2}" cy="${size / 2}" r="${logoPx / 2 + padPx}" fill="${bgColor}"/>`
          : `<rect x="${lx - padPx}" y="${ly - padPx}" width="${logoPx + padPx * 2}" height="${logoPx + padPx * 2}" rx="${logoShape === 'rounded' ? logoPx * 0.22 : 0}" fill="${bgColor}"/>`
        : '';
      logoSvg = `<defs><clipPath id="logoClip">${clipShape}</clipPath></defs>${bgPad}<image href="${logoDataUrl}" x="${lx}" y="${ly}" width="${logoPx}" height="${logoPx}" preserveAspectRatio="xMidYMid slice" clip-path="url(#logoClip)"/>`;
    }

    const escapedLabel = frameLabel.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    let frameSvg = '';
    if (frameStyle !== 'none' && escapedLabel.trim()) {
      const labelY = size + extraBottom / 2 - 4;
      const fontSize = Math.max(18, Math.round(size * 0.062));
      if (frameStyle === 'badge') {
        const pillW = size * 0.56;
        const pillH = extraBottom * 0.68;
        frameSvg = `<rect x="${(size - pillW) / 2}" y="${labelY - pillH / 2}" width="${pillW}" height="${pillH}" rx="${pillH / 2}" fill="${eyeColor}"/><text x="${size / 2}" y="${labelY + fontSize * 0.34}" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="${fontSize}" fill="${bgColor}">${escapedLabel}</text>`;
      } else {
        frameSvg = `<text x="${size / 2}" y="${labelY + fontSize * 0.34}" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="${fontSize}" fill="${eyeColor}">${escapedLabel}</text>`;
      }
    }

    const bgSvg =
      frameStyle !== 'none'
        ? `<rect x="2" y="2" width="${size - 4}" height="${canvasH - 4}" rx="${Math.round(size * 0.06)}" fill="${bgColor}" stroke="${eyeColor}" stroke-width="${Math.max(4, Math.round(size * 0.015))}"/>`
        : `<rect width="${size}" height="${canvasH}" fill="${bgColor}"/>`;

    const svgString = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${canvasH}" viewBox="0 0 ${size} ${canvasH}">
  <defs>
    <linearGradient id="qrGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${fgColor}"/>
      <stop offset="100%" stop-color="${fgColor2}"/>
    </linearGradient>
  </defs>
  ${bgSvg}
  ${shapes.join('\n  ')}
  ${logoSvg}
  ${frameSvg}
</svg>`;

    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `qrcode-${type}-${Date.now()}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopyImage = async () => {
    if (!qrDataUrl) return;
    try {
      const res = await fetch(qrDataUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      navigator.clipboard.writeText(getQrValue());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Types Tabs */}
      <div className="flex flex-wrap border-b border-slate-200 dark:border-slate-800 gap-2 pb-2">
        {[
          { id: 'url' as QrType, icon: Link2, labelFa: 'آدرس وبسایت (URL)', labelEn: 'Website URL' },
          { id: 'wifi' as QrType, icon: Wifi, labelFa: 'اتصال به وای‌فای (Wi-Fi)', labelEn: 'Wi-Fi Network' },
          { id: 'text' as QrType, icon: AlignLeft, labelFa: 'متن دلخواه', labelEn: 'Plain Text' },
          { id: 'phone' as QrType, icon: Phone, labelFa: 'تماس تلفنی', labelEn: 'Phone Call' },
          { id: 'email' as QrType, icon: Mail, labelFa: 'ارسال ایمیل', labelEn: 'Send Email' },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = type === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setType(tab.id)}
              className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-blue-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{isEn ? tab.labelEn : tab.labelFa}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left / Settings & Inputs (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Content Inputs Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {isEn ? 'Content Information' : 'اطلاعات و محتوای بارکد'}
            </h4>

            {type === 'url' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  {isEn ? 'Website Address (URL):' : 'آدرس اینترنتی وب‌سایت:'}
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://zebracode.ir"
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            )}

            {type === 'wifi' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                    {isEn ? 'Wi-Fi Network Name (SSID):' : 'نام شبکه وای‌فای (SSID):'}
                  </label>
                  <input
                    type="text"
                    value={ssid}
                    onChange={(e) => setSsid(e.target.value)}
                    placeholder="Home-WiFi"
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                      {isEn ? 'Password:' : 'رمز عبور شبکه:'}
                    </label>
                    <input
                      type="text"
                      value={wifiPassword}
                      onChange={(e) => setWifiPassword(e.target.value)}
                      placeholder="P@ssw0rd123"
                      className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                      {isEn ? 'Security Type:' : 'نوع رمزنگاری:'}
                    </label>
                    <select
                      value={wifiEncryption}
                      onChange={(e) => setWifiEncryption(e.target.value as 'WPA' | 'WEP' | 'nopass')}
                      className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold focus:outline-none"
                    >
                      <option value="WPA">WPA / WPA2 / WPA3</option>
                      <option value="WEP">WEP</option>
                      <option value="nopass">{isEn ? 'None (Open)' : 'بدون رمز (شبکه باز)'}</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={wifiHidden}
                    onChange={(e) => setWifiHidden(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-0"
                  />
                  <span>{isEn ? 'Hidden Network (SSID is hidden)' : 'شبکه مخفی است (Hidden SSID)'}</span>
                </label>
              </div>
            )}

            {type === 'text' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  {isEn ? 'Text Content:' : 'متن دلخواه:'}
                </label>
                <textarea
                  rows={4}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={isEn ? 'Enter your text or note here...' : 'متن، یادداشت یا پیام مورد نظر خود را اینجا بنویسید...'}
                  className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none"
                />
              </div>
            )}

            {type === 'phone' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  {isEn ? 'Phone Number:' : 'شماره تماس تلفنی:'}
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+989123456789"
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono focus:outline-none"
                />
              </div>
            )}

            {type === 'email' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                    {isEn ? 'Email Address:' : 'آدرس ایمیل گیرنده:'}
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contact@example.com"
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                    {isEn ? 'Email Subject (Optional):' : 'موضوع ایمیل (اختیاری):'}
                  </label>
                  <input
                    type="text"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder={isEn ? 'Meeting Inquiry' : 'درخواست همکاری'}
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Design Presets & Shapes Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-5">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-blue-500" />
              <span>{isEn ? 'Design Presets & Pattern Styles' : 'قالب‌های آماده و دیزاین QR'}</span>
            </h4>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-2">
              {DESIGN_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-blue-500 text-xs font-bold text-slate-700 dark:text-slate-200 transition-all"
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/10"
                    style={{
                      background: preset.useGradient
                        ? `linear-gradient(135deg, ${preset.fgColor}, ${preset.fgColor2})`
                        : preset.fgColor,
                    }}
                  />
                  <span>{isEn ? preset.labelEn : preset.labelFa}</span>
                </button>
              ))}
            </div>

            {/* Dot Style & Eye Style */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1">
                  <Shapes className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Pattern / Dot Shape:' : 'شکل نقاط QR:'}</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'square' as DotStyle, fa: 'مربعی', en: 'Square' },
                    { id: 'rounded' as DotStyle, fa: 'گرد', en: 'Rounded' },
                    { id: 'dots' as DotStyle, fa: 'نقطه‌ای', en: 'Dots' },
                    { id: 'classy' as DotStyle, fa: 'نرم', en: 'Classy' },
                    { id: 'diamond' as DotStyle, fa: 'لوزی', en: 'Diamond' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDotStyle(opt.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                        dotStyle === opt.id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {isEn ? opt.en : opt.fa}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 mb-2 block">
                  {isEn ? 'Corner Eye Style:' : 'شکل سه گوشه (چشم‌ها):'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'square' as EyeStyle, fa: 'مربعی', en: 'Square' },
                    { id: 'rounded' as EyeStyle, fa: 'گوشه‌گرد', en: 'Rounded' },
                    { id: 'circle' as EyeStyle, fa: 'دایره‌ای', en: 'Circle' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setEyeStyle(opt.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                        eyeStyle === opt.id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {isEn ? opt.en : opt.fa}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Frame & Caption */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1">
                  <Frame className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Frame Style:' : 'قاب و برچسب:'}</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'none' as FrameStyle, fa: 'بدون قاب', en: 'None' },
                    { id: 'simple' as FrameStyle, fa: 'قاب ساده', en: 'Simple' },
                    { id: 'badge' as FrameStyle, fa: 'قاب برچسب‌دار', en: 'Badge' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFrameStyle(opt.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                        frameStyle === opt.id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {isEn ? opt.en : opt.fa}
                    </button>
                  ))}
                </div>
              </div>

              {frameStyle !== 'none' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                    {isEn ? 'Frame Caption Text:' : 'متن زیر بارکد:'}
                  </label>
                  <input
                    type="text"
                    value={frameLabel}
                    onChange={(e) => setFrameLabel(e.target.value)}
                    placeholder={isEn ? 'SCAN ME' : 'اسکن کنید'}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Logo / Center Image Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-blue-500" />
                <span>{isEn ? 'Center Logo / Image' : 'قرار دادن عکس یا لوگو وسط QR'}</span>
              </h4>
              {logoDataUrl && (
                <button
                  type="button"
                  onClick={removeLogo}
                  className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Remove Logo' : 'حذف لوگو'}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/50 transition-colors">
                <ImageIcon className="w-4 h-4 text-blue-600" />
                <span>{logoDataUrl ? (isEn ? 'Change Logo Image' : 'تغییر عکس / لوگو') : (isEn ? 'Upload Logo / Photo' : 'انتخاب عکس یا لوگو')}</span>
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>

              {logoDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoDataUrl} alt="Logo preview" className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700" />
              )}
            </div>

            {logoDataUrl && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    {isEn ? `Logo Size (${logoSizePercent}%)` : `اندازه لوگو (${logoSizePercent}٪)`}
                  </label>
                  <input
                    type="range"
                    min={14}
                    max={30}
                    value={logoSizePercent}
                    onChange={(e) => setLogoSizePercent(Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    {isEn ? 'Logo Shape:' : 'شکل کادر لوگو:'}
                  </label>
                  <select
                    value={logoShape}
                    onChange={(e) => setLogoShape(e.target.value as LogoShape)}
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    <option value="rounded">{isEn ? 'Rounded' : 'گوشه‌گرد'}</option>
                    <option value="circle">{isEn ? 'Circle' : 'دایره‌ای'}</option>
                    <option value="square">{isEn ? 'Square' : 'مربعی'}</option>
                  </select>
                </div>

                <div className="flex items-center">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={logoPadding}
                      onChange={(e) => setLogoPadding(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    <span>{isEn ? 'Clear space behind logo' : 'حاشیه تمیز پشت لوگو'}</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Color & Quality Settings Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-blue-500" />
                <span>{isEn ? 'Colors, Gradient & Quality' : 'رنگ‌بندی، گرادیانت و کیفیت'}</span>
              </h4>
              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={useGradient}
                  onChange={(e) => setUseGradient(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>{isEn ? 'Gradient Color' : 'رنگ گرادیانت (دو رنگ)'}</span>
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                  {useGradient ? (isEn ? 'Start Color' : 'رنگ اول') : (isEn ? 'QR Color' : 'رنگ بارکد')}
                </label>
                <input
                  type="color"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                  className="w-10 h-10 rounded-xl cursor-pointer border border-slate-200 dark:border-slate-700"
                />
              </div>

              {useGradient && (
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                    {isEn ? 'End Color' : 'رنگ دوم'}
                  </label>
                  <input
                    type="color"
                    value={fgColor2}
                    onChange={(e) => setFgColor2(e.target.value)}
                    className="w-10 h-10 rounded-xl cursor-pointer border border-slate-200 dark:border-slate-700"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                  {isEn ? 'Corner Eyes' : 'رنگ گوشه‌ها'}
                </label>
                <input
                  type="color"
                  value={eyeColor}
                  onChange={(e) => setEyeColor(e.target.value)}
                  className="w-10 h-10 rounded-xl cursor-pointer border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                  {isEn ? 'Background' : 'پس‌زمینه'}
                </label>
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="w-10 h-10 rounded-xl cursor-pointer border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                  {isEn ? 'Resolution (px)' : 'اندازه خروجی (پیکسل)'}
                </label>
                <select
                  value={size}
                  onChange={(e) => setSize(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                >
                  <option value={300}>300 × 300</option>
                  <option value={512}>512 × 512 (HD)</option>
                  <option value={800}>800 × 800 (Print)</option>
                  <option value={1024}>1024 × 1024 (Ultra HD)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                  {isEn ? 'Error Correction' : 'تصحیح خطا (ECC)'}
                </label>
                <select
                  value={logoDataUrl ? 'H' : errorCorrection}
                  disabled={Boolean(logoDataUrl)}
                  onChange={(e) => setErrorCorrection(e.target.value as 'L' | 'M' | 'Q' | 'H')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold disabled:opacity-60"
                >
                  <option value="L">L (7%)</option>
                  <option value="M">M (15% Standard)</option>
                  <option value="Q">Q (25%)</option>
                  <option value="H">H (30% — {isEn ? 'Best for Logo' : 'بهترین برای لوگو'})</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right / Live Preview Card (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6 flex flex-col items-center justify-center text-center sticky top-24">
          <div className="p-4 rounded-3xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shadow-inner">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt="Generated QR Code"
                className="w-64 sm:w-72 h-auto object-contain rounded-2xl shadow-sm"
              />
            ) : (
              <div className="w-64 h-64 flex items-center justify-center text-slate-400 text-xs">
                {isEn ? 'Generating...' : 'درحال تولید...'}
              </div>
            )}
          </div>

          {/* Action Download Buttons */}
          <div className="w-full space-y-2.5">
            <button
              type="button"
              onClick={handleDownloadPNG}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-blue-500/20 active:scale-95 transition-all"
            >
              <Download className="w-4 h-4" />
              <span>{isEn ? 'Download PNG Image' : 'دانلود تصویر PNG'}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownloadSVG}
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isEn ? 'Vector SVG' : 'وکتور SVG'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyImage}
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? (isEn ? 'Copied!' : 'کپی شد!') : (isEn ? 'Copy Image' : 'کپی تصویر')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
