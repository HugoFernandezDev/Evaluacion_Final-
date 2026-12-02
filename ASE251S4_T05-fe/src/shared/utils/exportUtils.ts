import type { ExportColumn } from '../types/common.types';
import { formatDateTime } from './formatters';
import { HttpError, http } from './http';

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const objectUrl = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  window.URL.revokeObjectURL(objectUrl);
  document.body.removeChild(anchor);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function shouldUseClientFallback(error: unknown): boolean {
  if (error instanceof HttpError) {
    return error.status === 0 || error.status === 404 || error.status === 501;
  }
  return false;
}

export async function exportToExcel<T>(
  endpoint: string,
  fileName: string,
  fallbackItems: T[],
  columns: ExportColumn<T>[],
): Promise<void> {
  try {
    const blob = await http.downloadBlob(`${endpoint}/exportar/excel`);
    triggerBlobDownload(blob, `${fileName}.xlsx`);
    return;
  } catch (error: unknown) {
    if (!shouldUseClientFallback(error)) {
      throw error;
    }
  }

  if (fallbackItems.length === 0) return;

  const headerLine = columns.map((column) => `"${column.header.replace(/"/g, '""')}"`).join(',');
  const bodyLines = fallbackItems.map((item) =>
    columns
      .map((column) => {
        const raw = column.getValue(item) ?? '';
        return `"${String(raw).replace(/"/g, '""')}"`;
      })
      .join(','),
  );
  const csvContent = '\uFEFF' + [headerLine, ...bodyLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, `${fileName}.csv`);
}

export async function exportToPdf<T>(
  endpoint: string,
  fileName: string,
  reportTitle: string,
  fallbackItems: T[],
  columns: ExportColumn<T>[],
): Promise<void> {
  try {
    const blob = await http.downloadBlob(`${endpoint}/exportar/pdf`);
    triggerBlobDownload(blob, `${fileName}.pdf`);
    return;
  } catch (error: unknown) {
    if (!shouldUseClientFallback(error)) {
      throw error;
    }
  }

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    throw new Error('No se pudo abrir la ventana de impresión. Habilite las ventanas emergentes.');
  }

  const rowsHtml = fallbackItems
    .map(
      (item) =>
        `<tr>${columns
          .map(
            (column) =>
              `<td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(
                String(column.getValue(item) ?? '-'),
              )}</td>`,
          )
          .join('')}</tr>`,
    )
    .join('');

  const headersHtml = columns
    .map(
      (column) =>
        `<th style="padding: 10px 12px; background: #1b4332; color: #fff; text-align: left; font-size: 11px;">${escapeHtml(
          column.header,
        )}</th>`,
    )
    .join('');

  const safeTitle = escapeHtml(reportTitle);
  const generatedAt = escapeHtml(formatDateTime(new Date()));

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="es">
      <head>
        <meta charset="utf-8" />
        <title>${safeTitle} - AgroPacayales S.A.C.</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #0f172a; }
          .header { border-bottom: 2px solid #1b4332; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
          h1 { margin: 0; font-size: 20px; color: #1b4332; }
          p { margin: 4px 0 0; font-size: 12px; color: #64748b; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1>AgroPacayales S.A.C.</h1>
            <p>${safeTitle} • Sistema Integrado de Control Agrícola</p>
          </div>
          <p style="text-align: right;">Fecha: ${generatedAt}</p>
        </div>
        <table>
          <thead><tr>${headersHtml}</tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.addEventListener(
    'load',
    () => {
      printWindow.focus();
      printWindow.print();
    },
    { once: true },
  );
}
