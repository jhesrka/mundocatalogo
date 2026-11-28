/**
 * Exporta un array de objetos a CSV con BOM UTF-8.
 * Excel abre este formato sin problemas con caracteres en español.
 *
 * @param {object[]} rows   - Filas de datos
 * @param {string[]} cols   - Columnas en orden: ['campo', 'otrocampo', ...]
 * @param {string[]} labels - Encabezados legibles (mismo orden que cols)
 * @param {string}   filename - Nombre del archivo sin extensión
 */
export function exportarCSV(rows, cols, labels, filename = 'reporte') {
  const BOM = '﻿';
  const sep = ',';

  const escapar = (val) => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes(sep) || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const cabecera = labels.map(escapar).join(sep);
  const filas = rows.map(row =>
    cols.map(col => escapar(row[col])).join(sep)
  );

  const contenido = BOM + [cabecera, ...filas].join('\r\n');
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href     = url;
  a.download = `${filename}_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
