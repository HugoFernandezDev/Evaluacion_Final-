import { Platform, Share } from 'react-native';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import { showAlert } from './dialogs';

export interface QrLabelInput {
  payload: string;
  title: string;
  subtitle?: string;
  detail?: string;
  fileName?: string;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export async function downloadQrLabelPng(input: QrLabelInput): Promise<void> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    await Share.share({
      title: `Etiqueta QR · ${input.title}`,
      message: `AgroPacayales S.A.C.\nInsumo: ${input.title}\n${input.subtitle ?? ''}\nCódigo QR: ${input.payload}`,
    });
    return;
  }

  try {
    const qrDataUrl = await QRCode.toDataURL(input.payload, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0F172A', light: '#FFFFFF' },
    });

    const canvas = document.createElement('canvas');
    canvas.width = 440;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // White card background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Header band
    ctx.fillStyle = '#14532D';
    ctx.fillRect(0, 0, canvas.width, 74);
    ctx.fillStyle = '#A7F3D0';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AGROPACAYALES S.A.C. · TRAZABILIDAD ALMACÉN', canvas.width / 2, 30);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(input.title.slice(0, 34), canvas.width / 2, 56);

    // Draw real ISO QR image
    const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new window.Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = qrDataUrl;
    });
    ctx.drawImage(qrImg, (canvas.width - 300) / 2, 92, 300, 300);

    // Metadata footer
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(input.title.slice(0, 38), canvas.width / 2, 424);

    if (input.subtitle || input.detail) {
      ctx.fillStyle = '#475569';
      ctx.font = '13px sans-serif';
      const meta = [input.subtitle, input.detail].filter(Boolean).join(' · ');
      ctx.fillText(meta.slice(0, 52), canvas.width / 2, 450);
    }

    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(28, 470, canvas.width - 56, 42);
    ctx.fillStyle = '#334155';
    ctx.font = '12px monospace';
    ctx.fillText(input.payload.slice(0, 48), canvas.width / 2, 496);

    // Border
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);

    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `${input.fileName ?? 'etiqueta_qr_insumo'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch {
    showAlert('Error al descargar', 'No se pudo generar la imagen PNG de la etiqueta QR.');
  }
}

export async function printQrLabel(input: QrLabelInput): Promise<void> {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    await Share.share({
      title: `Imprimir Etiqueta QR · ${input.title}`,
      message: `AgroPacayales S.A.C.\nInsumo: ${input.title}\n${input.detail ?? ''}\nCódigo QR: ${input.payload}`,
    });
    return;
  }

  try {
    const qrDataUrl = await QRCode.toDataURL(input.payload, {
      width: 300,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0F172A', light: '#FFFFFF' },
    });

    const popup = window.open('', '_blank', 'width=480,height=640');
    if (!popup) {
      showAlert('Ventana bloqueada', 'Permita ventanas emergentes para abrir la vista de impresión.');
      return;
    }

    const metaLine = [input.subtitle, input.detail].filter(Boolean).join(' · ');
    popup.document.write(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Etiqueta QR - ${escapeHtml(input.title)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; background: #f8fafc; }
    .label { width: 340px; background: #fff; border: 2px solid #14532d; border-radius: 14px; overflow: hidden; text-align: center; box-shadow: 0 8px 24px rgba(0,0,0,0.08); }
    .head { background: #14532d; color: #fff; padding: 14px 16px; }
    .head small { display: block; color: #a7f3d0; font-size: 10px; letter-spacing: 1px; font-weight: 700; }
    .head strong { font-size: 16px; display: block; margin-top: 4px; }
    .body { padding: 18px; }
    .body img { width: 240px; height: 240px; display: block; margin: 0 auto 12px; }
    .meta { font-size: 12px; color: #475569; margin-bottom: 10px; }
    .code { font-family: monospace; font-size: 11px; background: #f1f5f9; padding: 8px; border-radius: 8px; color: #0f172a; word-break: break-all; }
    @media print { body { background: #fff; } .label { box-shadow: none; } }
  </style>
</head>
<body>
  <div class="label">
    <div class="head">
      <small>AGROPACAYALES S.A.C. · ALMACÉN</small>
      <strong>${escapeHtml(input.title)}</strong>
    </div>
    <div class="body">
      <img src="${qrDataUrl}" alt="Código QR" />
      ${metaLine ? `<div class="meta">${escapeHtml(metaLine)}</div>` : ''}
      <div class="code">${escapeHtml(input.payload)}</div>
    </div>
  </div>
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 250); };</script>
</body>
</html>`);
    popup.document.close();
  } catch {
    showAlert('Error al imprimir', 'No se pudo preparar la etiqueta QR para impresión.');
  }
}

export async function decodeQrFromImageUri(uri: string): Promise<string | null> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    return null;
  }

  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxSide = 900;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const imageData = ctx.getImageData(0, 0, width, height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
        resolve(decoded?.data ?? null);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = uri;
  });
}
