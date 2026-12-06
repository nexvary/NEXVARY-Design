export type ExportValue = string | number | boolean | null;
export type ExportDataset = { columns: readonly string[]; rows: readonly (readonly ExportValue[])[] };

function csvCell(value: ExportValue) {
  let text = value === null ? '' : String(value);
  if (typeof value === 'string' && /^[\p{White_Space}\p{Cf}\u0000-\u001f]*[=+\-@＝＋－＠]|^[ \u00a0]*[\t\r\n]/u.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

export function makeCsv(dataset: ExportDataset) {
  return [dataset.columns, ...dataset.rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}

export function saveDataset(dataset: ExportDataset, format: 'csv' | 'json') {
  const type = format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json;charset=utf-8';
  const data = format === 'csv' ? makeCsv(dataset) : JSON.stringify(dataset, null, 2);
  const url = URL.createObjectURL(new Blob([data], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `nexvary-export.${format}`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
