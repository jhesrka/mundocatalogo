import * as XLSX from 'xlsx';

export const EXCEL_COLUMNS = [
  'codigo',
  'nombre',
  'categoria',
  'marca',
  'unidad',
  'precio_venta',
  'precio_oferta',
  'precio_costo',
  'impuesto_pct',
  'stock_inicial',
  'stock_minimo',
  'codigo_barras',
  'descripcion_corta',
  'descripcion',
  'peso_kg',
  'es_perecedero',
  'destacado',
  'activo',
];

const HEADER_ALIASES = {
  codigo: 'codigo',
  sku: 'codigo',
  cod: 'codigo',
  nombre: 'nombre',
  producto: 'nombre',
  titulo: 'nombre',
  categoria: 'categoria',
  categorias: 'categoria',
  marca: 'marca',
  unidad: 'unidad',
  unidad_medida: 'unidad',
  precio_venta: 'precio_venta',
  precio: 'precio_venta',
  pvp: 'precio_venta',
  precio_oferta: 'precio_oferta',
  oferta: 'precio_oferta',
  precio_costo: 'precio_costo',
  costo: 'precio_costo',
  impuesto_pct: 'impuesto_pct',
  impuesto: 'impuesto_pct',
  iva: 'impuesto_pct',
  stock_inicial: 'stock_inicial',
  stock: 'stock_inicial',
  cantidad: 'stock_inicial',
  stock_minimo: 'stock_minimo',
  minimo: 'stock_minimo',
  codigo_barras: 'codigo_barras',
  barras: 'codigo_barras',
  ean: 'codigo_barras',
  descripcion_corta: 'descripcion_corta',
  resumen: 'descripcion_corta',
  descripcion: 'descripcion',
  detalle: 'descripcion',
  peso_kg: 'peso_kg',
  peso: 'peso_kg',
  es_perecedero: 'es_perecedero',
  perecedero: 'es_perecedero',
  destacado: 'destacado',
  activo: 'activo',
};

function normalizeHeader(h) {
  const clean = String(h || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  return HEADER_ALIASES[clean] || clean;
}

/**
 * Genera y descarga plantilla_productos.xlsx con 4 hojas:
 * 1) Productos (con ejemplos completos y sin precio)
 * 2) Categorias_Disponibles (en vivo desde BD)
 * 3) Marcas_y_Unidades (en vivo desde BD)
 * 4) Instrucciones
 */
export function descargarPlantillaProductos({ categorias = [], marcas = [], unidades = [] }) {
  const wb = XLSX.utils.book_new();

  // Hoja 1: Productos
  const ejemploRows = [
    {
      codigo: 'EJEM-001',
      nombre: 'Auriculares Bluetooth Pro',
      categoria: categorias[0]?.nombre || 'Electrónica',
      marca: marcas[0]?.nombre || 'Sony',
      unidad: unidades[0]?.abreviatura || 'UND',
      precio_venta: 49.90,
      precio_oferta: 39.90,
      precio_costo: 25.00,
      impuesto_pct: 15,
      stock_inicial: 20,
      stock_minimo: 5,
      codigo_barras: '7891234560012',
      descripcion_corta: 'Audio HD inalámbrico con estuche de carga',
      descripcion: 'Producto de ejemplo con todos los campos llenos.',
      peso_kg: 0.25,
      es_perecedero: 'No',
      destacado: 'Si',
      activo: 'Si',
    },
    {
      codigo: '',
      nombre: 'Servicio o Producto Bajo Cotización',
      categoria: 'Nueva Categoría Automática',
      marca: '',
      unidad: 'UND',
      precio_venta: '',
      precio_oferta: '',
      precio_costo: '',
      impuesto_pct: '',
      stock_inicial: '',
      stock_minimo: '',
      codigo_barras: '',
      descripcion_corta: 'Ejemplo sin precio (no se mostrará precio en la tienda)',
      descripcion: '',
      peso_kg: '',
      es_perecedero: '',
      destacado: 'No',
      activo: 'Si',
    },
  ];

  const wsProd = XLSX.utils.json_to_sheet(ejemploRows, { header: EXCEL_COLUMNS });
  wsProd['!cols'] = [
    { wch: 16 }, { wch: 32 }, { wch: 24 }, { wch: 18 }, { wch: 10 },
    { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 13 }, { wch: 14 },
    { wch: 14 }, { wch: 16 }, { wch: 36 }, { wch: 42 }, { wch: 10 },
    { wch: 14 }, { wch: 12 }, { wch: 10 },
  ];
  XLSX.utils.book_append_sheet(wb, wsProd, 'Productos');

  // Hoja 2: Categorías disponibles
  const catMap = new Map(categorias.map(c => [c.id, c.nombre]));
  const catRows = categorias.length > 0
    ? categorias.map(c => ({
        id: c.id,
        nombre: c.nombre,
        slug: c.slug,
        categoria_padre: c.parent_id ? (catMap.get(c.parent_id) || '') : 'Principal',
      }))
    : [{ id: '', nombre: 'Sin categorías aún (se crearán automáticamente al importar)', slug: '', categoria_padre: '' }];
  const wsCats = XLSX.utils.json_to_sheet(catRows);
  wsCats['!cols'] = [{ wch: 8 }, { wch: 28 }, { wch: 28 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, wsCats, 'Categorias_Disponibles');

  // Hoja 3: Marcas y Unidades
  const maxLen = Math.max(marcas.length, unidades.length, 1);
  const muRows = Array.from({ length: maxLen }, (_, i) => ({
    marca_nombre: marcas[i]?.nombre || '',
    unidad_abreviatura: unidades[i]?.abreviatura || '',
    unidad_nombre: unidades[i]?.nombre || '',
  }));
  const wsMU = XLSX.utils.json_to_sheet(muRows);
  wsMU['!cols'] = [{ wch: 24 }, { wch: 20 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, wsMU, 'Marcas_y_Unidades');

  // Hoja 4: Instrucciones
  const guia = [
    { Regla: 'Campos obligatorios', Detalle: 'NINGUNO. Cualquier celda vacía queda en blanco o sin información, sin bloquear la carga.' },
    { Regla: 'codigo', Detalle: 'Opcional. Si lo dejas vacío, se autogenera (ej. PROD-...). Si ya existe, puedes elegir Actualizar u Omitir.' },
    { Regla: 'categoria', Detalle: 'Escribe el nombre o slug. Si esa categoría NO existe todavía, el sistema la CREA automáticamente.' },
    { Regla: 'marca', Detalle: 'Opcional. Si escribes una marca nueva que no existe, el sistema la CREA automáticamente.' },
    { Regla: 'precio_venta', Detalle: 'Opcional. Si lo dejas vacío o en 0, el producto se sube normalmente y en la tienda pública NO se muestra precio.' },
    { Regla: 'stock_inicial / stock_minimo', Detalle: 'Opcionales. Si van vacíos se asigna stock 0 y mínimo 5 en el Almacén Principal.' },
    { Regla: 'es_perecedero / destacado / activo', Detalle: 'Acepta Si/No o 1/0. Por defecto: activo = Si, destacado = No.' },
  ];
  const wsGuia = XLSX.utils.json_to_sheet(guia);
  wsGuia['!cols'] = [{ wch: 30 }, { wch: 95 }];
  XLSX.utils.book_append_sheet(wb, wsGuia, 'Instrucciones');

  XLSX.writeFile(wb, 'plantilla_productos.xlsx');
}

/**
 * Exporta el listado de productos al mismo formato Excel de la plantilla.
 */
export function exportarCatalogoExcel(productos = []) {
  const rows = productos.map(p => ({
    codigo: p.codigo || '',
    nombre: p.nombre || '',
    categoria: p.categoria_nombre || '',
    marca: p.marca_nombre || '',
    unidad: p.unidad || '',
    precio_venta: Number(p.precio_venta || 0) > 0 ? Number(p.precio_venta) : '',
    precio_oferta: p.precio_oferta ? Number(p.precio_oferta) : '',
    precio_costo: p.precio_costo ? Number(p.precio_costo) : '',
    impuesto_pct: p.impuesto_pct ? Number(p.impuesto_pct) : '',
    stock_inicial: Number(p.stock_total ?? 0),
    stock_minimo: p.stock_minimo ?? 5,
    codigo_barras: p.codigo_barras || '',
    descripcion_corta: p.descripcion_corta || '',
    descripcion: p.descripcion || '',
    peso_kg: p.peso_kg || '',
    es_perecedero: p.es_perecedero ? 'Si' : 'No',
    destacado: p.destacado ? 'Si' : 'No',
    activo: p.activo ? 'Si' : 'No',
  }));
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows, { header: EXCEL_COLUMNS });
  ws['!cols'] = [
    { wch: 16 }, { wch: 32 }, { wch: 24 }, { wch: 18 }, { wch: 10 },
    { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 13 }, { wch: 14 },
    { wch: 14 }, { wch: 16 }, { wch: 36 }, { wch: 42 }, { wch: 10 },
    { wch: 14 }, { wch: 12 }, { wch: 10 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Productos');
  XLSX.writeFile(wb, `catalogo_productos_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/**
 * Lee un archivo Excel/CSV en el navegador y normaliza sus filas.
 */
export async function parsearExcelProductos(file) {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheetName = wb.SheetNames.includes('Productos') ? 'Productos' : wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json(ws, { defval: '' });

  const normalized = [];
  for (const raw of rawRows) {
    const obj = {};
    for (const [k, v] of Object.entries(raw)) {
      const key = normalizeHeader(k);
      if (EXCEL_COLUMNS.includes(key)) {
        obj[key] = typeof v === 'string' ? v.trim() : v;
      }
    }
    const hasData = Object.values(obj).some(v => v !== '' && v !== null && v !== undefined);
    if (hasData) normalized.push(obj);
  }
  return normalized;
}
