import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '..', 'dist');
const indexFile = path.join(distDir, 'index.html');

if (!fs.existsSync(indexFile)) {
  console.error('dist/index.html no encontrado; omitiendo copia de rutas SPA.');
  process.exit(0);
}

const html = fs.readFileSync(indexFile, 'utf8');

const routes = [
  'tienda',
  'tienda/catalogo',
  'tienda/checkout',
  'tienda/login',
  'tienda/mi-cuenta',
  'admin',
  'admin/login',
  'admin/pedidos',
  'admin/productos',
  'admin/productos/nuevo',
  'admin/categorias',
  'admin/marcas',
  'admin/atributos',
  'admin/inventario',
  'admin/clientes',
  'admin/proveedores',
  'admin/compras',
  'admin/cupones',
  'admin/valoraciones',
  'admin/usuarios',
  'admin/configuracion',
  'admin/reportes',
];

for (const route of routes) {
  const targetDir = path.join(distDir, route);
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');
}

// Respaldo 404.html para Vercel Static Hosting en rutas dinámicas (/tienda/producto/:slug, etc.)
fs.writeFileSync(path.join(distDir, '404.html'), html, 'utf8');

console.log(`SPA routes generadas (${routes.length} rutas + 404.html).`);
