/**
 * Normaliza la URL de una imagen de producto.
 * El campo imagen_principal puede contener:
 *   - URL completa: '/uploads/productos/abc.jpg'  → la usa directamente
 *   - Solo filename: 'abc.jpg'                   → agrega el prefijo
 *   - Vacío/null                                 → retorna el placeholder
 */
export function imgUrl(val, placeholder = '/placeholder-product.svg') {
  if (!val) return placeholder;
  if (val.startsWith('/') || val.startsWith('http') || val.startsWith('data:') || val.startsWith('blob:')) return val;
  return `/uploads/productos/${val}`;
}
