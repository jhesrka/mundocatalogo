import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  MdArrowBack, MdSave, MdExpandMore, MdExpandLess,
  MdAutoAwesome, MdAddCircleOutline, MdVisibility,
  MdStar, MdShoppingCart, MdAdd, MdClose,
} from 'react-icons/md';
import ImageUpload from '../../components/ui/ImageUpload';
import VariantesManager from '../../components/ui/VariantesManager';
import { useStoreConfig } from '../../context/ThemeContext';
import { imgUrl } from '../../utils/imgUrl';

const UNIDADES_DEFAULT = [
  { id: 1, nombre: 'Pieza' }, { id: 2, nombre: 'Kilogramo' },
  { id: 3, nombre: 'Litro' }, { id: 4, nombre: 'Unidad' },
  { id: 5, nombre: 'Par' },   { id: 6, nombre: 'Docena' },
  { id: 7, nombre: 'Caja' },  { id: 8, nombre: 'Paquete' },
];

export default function ProductoForm() {
  const { simbolo, impuestoPorcentaje, fmt } = useStoreConfig();
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [categorias, setCategorias] = useState([]);
  const [marcas, setMarcas]         = useState([]);
  const [loading, setLoading]       = useState(false);
  const [mostrarDetalles, setMostrarDetalles] = useState(isEdit);
  const [modalCat, setModalCat]     = useState(false);
  const [savingCat, setSavingCat]   = useState(false);
  const [catForm, setCatForm]       = useState({ nombre: '', parent_id: '', descripcion: '' });

  const emptyForm = (catId = '') => ({
    codigo: '', nombre: '', descripcion: '', descripcion_corta: '',
    categoria_id: catId, marca_id: '', unidad_id: '4',
    precio_costo: '', precio_venta: '', precio_oferta: '',
    impuesto_pct: String(impuestoPorcentaje), peso_kg: '',
    imagen_principal: '', stock_inicial: '',
    es_perecedero: 0, activo: 1, destacado: 0,
  });

  const [form, setForm] = useState(() => emptyForm());

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  useEffect(() => {
    const cargarOpciones = async () => {
      try {
        const [c, m] = await Promise.all([api.get('/categorias'), api.get('/marcas')]);
        setCategorias(c.data.data || []);
        setMarcas(m.data.data || []);
      } catch {
        toast.error('Error al cargar categorías o marcas');
      }
    };
    cargarOpciones();

    if (isEdit) {
      api.get(`/productos/${id}`).then(({ data }) => {
        const p = data.data;
        setForm({
          codigo: p.codigo || '', nombre: p.nombre || '',
          descripcion: p.descripcion || '', descripcion_corta: p.descripcion_corta || '',
          categoria_id: p.categoria_id || '', marca_id: p.marca_id || '',
          unidad_id: p.unidad_id ? String(p.unidad_id) : '4',
          precio_costo: p.precio_costo || '',
          precio_venta: p.precio_venta || '', precio_oferta: p.precio_oferta || '',
          impuesto_pct: p.impuesto_pct ?? String(impuestoPorcentaje),
          peso_kg: p.peso_kg || '',
          imagen_principal: p.imagen_principal || '',
          stock_inicial: '',
          es_perecedero: p.es_perecedero || 0, activo: p.activo ?? 1, destacado: p.destacado || 0,
        });
      });
    }
  }, [id, isEdit, impuestoPorcentaje]);

  const generarSku = () => {
    const base = (form.nombre || 'PROD')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4) || 'PROD';
    const num = Math.floor(1000 + Math.random() * 9000);
    set('codigo', `${base}-${num}`);
  };

  const crearCategoriaRapida = async (e) => {
    e.preventDefault();
    if (!catForm.nombre.trim()) return toast.error('El nombre de la categoría es obligatorio');
    setSavingCat(true);
    try {
      const { data } = await api.post('/categorias', {
        nombre: catForm.nombre.trim(),
        parent_id: catForm.parent_id || null,
        descripcion: catForm.descripcion.trim() || null,
      });
      const newId = data?.data?.id;
      const { data: catRes } = await api.get('/categorias');
      setCategorias(catRes.data || []);
      if (newId) set('categoria_id', String(newId));
      setModalCat(false);
      setCatForm({ nombre: '', parent_id: '', descripcion: '' });
      toast.success('Categoría creada y seleccionada');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al crear categoría');
    } finally {
      setSavingCat(false);
    }
  };

  const guardarProducto = async (crearOtro = false) => {
    if (!form.nombre?.trim()) return toast.error('El nombre es obligatorio');
    if (!form.categoria_id)   return toast.error('Selecciona una categoría');

    setLoading(true);
    const payload = { ...form };
    if (payload.precio_venta === '' || payload.precio_venta === undefined || payload.precio_venta === null) {
      payload.precio_venta = 0;
    }
    ['marca_id', 'unidad_id', 'precio_costo', 'precio_oferta', 'impuesto_pct', 'peso_kg', 'stock_inicial'].forEach(k => {
      if (payload[k] === '' || payload[k] === undefined) payload[k] = null;
    });
    if (!payload.imagen_principal) payload.imagen_principal = null;

    try {
      if (isEdit) {
        await api.put(`/productos/${id}`, payload);
        toast.success('Producto actualizado');
        navigate('/admin/productos');
      } else {
        await api.post('/productos', payload);
        toast.success('Producto creado');
        if (crearOtro) {
          setForm(emptyForm(form.categoria_id));
        } else {
          navigate('/admin/productos');
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al guardar');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    guardarProducto(false);
  };

  // Cálculos para vista previa y margen
  const precioVenta  = parseFloat(form.precio_venta) || 0;
  const precioOferta = parseFloat(form.precio_oferta) || 0;
  const precioCosto  = parseFloat(form.precio_costo) || 0;
  const tieneOferta  = precioOferta > 0 && precioVenta > 0 && precioOferta < precioVenta;
  const precioFinal  = tieneOferta ? precioOferta : precioVenta;
  const ganancia     = precioCosto > 0 && precioFinal > 0 ? precioFinal - precioCosto : null;
  const margenPct    = ganancia !== null && precioCosto > 0 ? Math.round((ganancia / precioCosto) * 100) : null;
  const catNombre    = categorias.find(c => String(c.id) === String(form.categoria_id))?.nombre || 'Categoría';

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary btn-sm">
            <MdArrowBack /> Volver
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {isEdit ? 'Editar Producto' : 'Nuevo Producto'}
            </h1>
            <p className="text-slate-500 text-sm">
              {isEdit
                ? 'Actualiza la información del producto'
                : 'Solo completa los 3 datos obligatorios (*) y guarda en segundos'}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* ── Columna Izquierda: Formulario ── */}
        <div className="lg:col-span-2 space-y-5">

          {/* Lo esencial */}
          <div className="card space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <h2 className="font-semibold text-slate-800 text-lg">Datos Rápidos</h2>
              <span className="text-xs text-slate-400">* Campos obligatorios</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="label">Nombre del producto <span className="text-red-500">*</span></label>
                <input
                  className="input text-base"
                  placeholder="Ej. Zapatillas Running Pro"
                  value={form.nombre}
                  onChange={e => set('nombre', e.target.value)}
                  required
                  autoFocus={!isEdit}
                />
              </div>

              <div>
                <label className="label">Categoría <span className="text-red-500">*</span></label>
                <div className="flex gap-2">
                  <select className="select flex-1 min-w-0" value={form.categoria_id}
                    onChange={e => set('categoria_id', e.target.value)} required>
                    <option value="">Selecciona una categoría</option>
                    {categorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                  </select>
                  <button
                    type="button"
                    onClick={() => setModalCat(true)}
                    className="btn-secondary btn-sm whitespace-nowrap"
                    title="Crear nueva categoría sin salir"
                  >
                    <MdAdd /> Nueva
                  </button>
                </div>
              </div>

              <div>
                <label className="label">Precio de Venta ({simbolo}) <span className="text-red-500">*</span></label>
                <input type="number" step="0.01" min="0.01" className="input" placeholder="0.00"
                  value={form.precio_venta} onChange={e => set('precio_venta', e.target.value)} required />
              </div>

              <div>
                <label className="label">Código / SKU <span className="text-xs font-normal text-slate-400">(auto si se deja vacío)</span></label>
                <div className="flex gap-2">
                  <input className="input flex-1 min-w-0 font-mono" placeholder="PROD-001" value={form.codigo}
                    onChange={e => set('codigo', e.target.value)} />
                  <button type="button" onClick={generarSku}
                    className="btn-secondary btn-sm whitespace-nowrap" title="Generar código automático">
                    <MdAutoAwesome /> Generar
                  </button>
                </div>
              </div>

              {!isEdit && (
                <div>
                  <label className="label">Stock inicial <span className="text-xs font-normal text-slate-400">(opcional)</span></label>
                  <input type="number" min="0" step="1" className="input" placeholder="0"
                    value={form.stock_inicial} onChange={e => set('stock_inicial', e.target.value)} />
                </div>
              )}
            </div>

            <div className="pt-2">
              <label className="label">Imagen Principal</label>
              <ImageUpload
                value={form.imagen_principal}
                onChange={url => set('imagen_principal', url)}
                tipo="productos"
                label=""
              />
            </div>
          </div>

          {/* Acordeón: Más detalles opcionales */}
          <div className="card p-0 overflow-hidden">
            <button
              type="button"
              onClick={() => setMostrarDetalles(v => !v)}
              className="w-full px-4 sm:px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors"
            >
              <div className="min-w-0">
                <h2 className="font-semibold text-slate-800 text-base">
                  Más detalles opcionales
                </h2>
                <p className="text-xs text-slate-500">
                  Descripción, marca, unidad, peso, costo, oferta, impuesto ({impuestoPorcentaje}%) y opciones
                </p>
              </div>
              <span className="flex items-center gap-1 text-sm font-medium text-indigo-600 flex-shrink-0">
                {mostrarDetalles ? 'Ocultar' : 'Mostrar'}
                {mostrarDetalles ? <MdExpandLess className="text-xl" /> : <MdExpandMore className="text-xl" />}
              </span>
            </button>

            {mostrarDetalles && (
              <div className="px-4 sm:px-6 pb-6 pt-2 border-t border-slate-100 space-y-6">
                {/* Descripción */}
                <div className="space-y-4">
                  <div>
                    <label className="label">Descripción corta</label>
                    <input className="input" placeholder="Descripción breve para listados"
                      value={form.descripcion_corta} onChange={e => set('descripcion_corta', e.target.value)} />
                  </div>
                  <div>
                    <label className="label">Descripción completa</label>
                    <textarea className="input h-28 resize-none" placeholder="Descripción detallada..."
                      value={form.descripcion} onChange={e => set('descripcion', e.target.value)} />
                  </div>
                </div>

                {/* Precios adicionales */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="label">Precio de Costo ({simbolo})</label>
                    <input type="number" step="0.01" className="input" placeholder="0.00"
                      value={form.precio_costo} onChange={e => set('precio_costo', e.target.value)} />
                  </div>
                  <div>
                    <label className="label">Precio de Oferta ({simbolo})</label>
                    <input type="number" step="0.01" className="input" placeholder="0.00"
                      value={form.precio_oferta} onChange={e => set('precio_oferta', e.target.value)} />
                  </div>
                  <div>
                    <label className="label">Impuesto (%)</label>
                    <input type="number" step="0.01" className="input" placeholder={String(impuestoPorcentaje)}
                      value={form.impuesto_pct} onChange={e => set('impuesto_pct', e.target.value)} />
                  </div>
                </div>

                {/* Clasificación extra */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="label">Marca</label>
                    <select className="select" value={form.marca_id}
                      onChange={e => set('marca_id', e.target.value)}>
                      <option value="">Sin marca</option>
                      {marcas.map(m => <option key={m.id} value={m.id}>{m.nombre}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Unidad de medida</label>
                    <select className="select" value={form.unidad_id}
                      onChange={e => set('unidad_id', e.target.value)}>
                      {UNIDADES_DEFAULT.map(u => <option key={u.id} value={u.id}>{u.nombre}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Peso (kg)</label>
                    <input type="number" step="0.001" className="input" placeholder="0.000"
                      value={form.peso_kg} onChange={e => set('peso_kg', e.target.value)} />
                  </div>
                </div>

                {/* Opciones */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-6">
                  {[
                    ['activo',        'Producto activo'],
                    ['destacado',     'Producto destacado'],
                    ['es_perecedero', 'Es perecedero'],
                  ].map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" className="w-4 h-4 accent-indigo-600 rounded"
                        checked={Boolean(form[key])}
                        onChange={e => set(key, e.target.checked ? 1 : 0)}
                      />
                      <span className="text-sm font-medium text-slate-700">{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Variantes — solo si el producto ya fue guardado */}
          {isEdit ? (
            <div className="card">
              <h2 className="font-semibold text-slate-800 text-lg border-b pb-2 mb-4">
                Variantes del Producto
                <span className="ml-2 text-xs font-normal text-slate-500">(Color, Talla, Modelo, etc.)</span>
              </h2>
              <VariantesManager productoId={id} />
            </div>
          ) : (
            <div className="card bg-amber-50 border border-amber-200 py-4">
              <p className="text-amber-700 text-sm">
                💡 Si el producto tiene tallas o colores, créalo primero y luego podrás añadir sus variantes.
              </p>
            </div>
          )}

          {/* Barra de botones */}
          <div className="flex flex-wrap gap-3 justify-end pb-6">
            <button type="button" onClick={() => navigate('/admin/productos')}
              className="btn-secondary">
              Cancelar
            </button>
            {!isEdit && (
              <button
                type="button"
                disabled={loading}
                onClick={() => guardarProducto(true)}
                className="btn-secondary border-indigo-200 text-indigo-700 hover:bg-indigo-50"
              >
                <MdAddCircleOutline /> Guardar y crear otro
              </button>
            )}
            <button type="submit" disabled={loading} className="btn-primary px-6">
              {loading
                ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : <MdSave />
              }
              {isEdit ? 'Actualizar' : 'Crear Producto'}
            </button>
          </div>
        </div>

        {/* ── Columna Derecha: Vista Previa en Vivo ── */}
        <div className="lg:col-span-1 space-y-4 lg:sticky lg:top-6">
          <div className="card space-y-4">
            <div className="flex items-center gap-2 text-slate-700 border-b pb-2">
              <MdVisibility className="text-indigo-600 text-lg" />
              <h3 className="font-semibold text-sm">Vista previa en tienda</h3>
            </div>

            <div className="bg-white rounded-2xl overflow-hidden border border-slate-100 shadow-sm">
              <div className="relative bg-gray-50 aspect-square flex items-center justify-center overflow-hidden">
                {form.imagen_principal ? (
                  <img src={imgUrl(form.imagen_principal)} alt={form.nombre || 'Producto'}
                    className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xs text-slate-400">Sin imagen</span>
                )}
                {tieneOferta && (
                  <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                    OFERTA
                  </span>
                )}
                {Boolean(form.destacado) && (
                  <span className="absolute top-2 right-2 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5">
                    <MdStar className="text-xs" /> TOP
                  </span>
                )}
                <span className="absolute bottom-2 right-2 p-2.5 bg-indigo-600 text-white rounded-xl shadow">
                  <MdShoppingCart className="text-base" />
                </span>
              </div>
              <div className="p-4">
                <span className="text-xs text-indigo-600 font-medium block mb-1">{catNombre}</span>
                <p className="text-sm font-semibold text-gray-800 line-clamp-2 mb-2">
                  {form.nombre || 'Nombre del producto'}
                </p>
                <div className="flex items-end gap-2">
                  <span className="text-base font-extrabold text-indigo-600">
                    {fmt(precioFinal)}
                  </span>
                  {tieneOferta && (
                    <span className="text-xs text-gray-400 line-through">
                      {fmt(precioVenta)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {ganancia !== null && (
              <div className={`rounded-xl p-3 text-xs flex justify-between items-center ${
                ganancia >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
              }`}>
                <span className="font-medium">Ganancia estimada:</span>
                <span className="font-bold">{fmt(ganancia)} ({margenPct}%)</span>
              </div>
            )}
          </div>
        </div>
      </form>

      {modalCat && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 sm:p-6 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Nueva Categoría</h2>
              <button type="button" onClick={() => setModalCat(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100">
                <MdClose className="text-xl" />
              </button>
            </div>
            <form onSubmit={crearCategoriaRapida} className="space-y-4">
              <div>
                <label className="label">Nombre <span className="text-red-500">*</span></label>
                <input
                  className="input"
                  placeholder="Ej. Cuidado Personal"
                  value={catForm.nombre}
                  onChange={e => setCatForm(p => ({ ...p, nombre: e.target.value }))}
                  required
                  autoFocus
                />
              </div>
              <div>
                <label className="label">Categoría padre <span className="text-xs font-normal text-slate-400">(opcional)</span></label>
                <select
                  className="select"
                  value={catForm.parent_id}
                  onChange={e => setCatForm(p => ({ ...p, parent_id: e.target.value }))}
                >
                  <option value="">Ninguna (categoría principal)</option>
                  {categorias.filter(c => !c.parent_id).map(c => (
                    <option key={c.id} value={c.id}>{c.nombre}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Descripción <span className="text-xs font-normal text-slate-400">(opcional)</span></label>
                <input
                  className="input"
                  placeholder="Breve descripción"
                  value={catForm.descripcion}
                  onChange={e => setCatForm(p => ({ ...p, descripcion: e.target.value }))}
                />
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setModalCat(false)} className="btn-secondary">
                  Cancelar
                </button>
                <button type="submit" disabled={savingCat} className="btn-primary">
                  <MdSave /> {savingCat ? 'Creando...' : 'Crear y seleccionar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
