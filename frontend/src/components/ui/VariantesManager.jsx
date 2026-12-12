import { useEffect, useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { MdAdd, MdDelete, MdEdit, MdCheck, MdClose, MdExpandMore, MdExpandLess } from 'react-icons/md';
import { useStoreConfig } from '../../context/ThemeContext';

export default function VariantesManager({ productoId }) {
  const { simbolo } = useStoreConfig();
  const fmt = (n) => n ? `${simbolo} ${parseFloat(n).toFixed(2)}` : '—';
  const [variantes, setVariantes]   = useState([]);
  const [atributos, setAtributos]   = useState([]);
  const [valores, setValores]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [editando, setEditando]     = useState(null);
  const [expandido, setExpandido]   = useState(null);
  const [form, setForm] = useState({
    sku_variante: '', precio_costo: '', precio_venta: '', precio_oferta: '',
    atributo_valor_ids: [],
  });

  const cargar = async () => {
    setLoading(true);
    try {
      const [r1, r2] = await Promise.all([
        api.get(`/productos/${productoId}/variantes`),
        api.get('/atributos'),
      ]);
      setVariantes(r1.data.data);
      setAtributos(r2.data.data.atributos);
      setValores(r2.data.data.valores);
    } catch { toast.error('Error al cargar variantes'); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (productoId) cargar(); }, [productoId]);

  const resetForm = () => {
    setEditando(null);
    setForm({ sku_variante: '', precio_costo: '', precio_venta: '', precio_oferta: '', atributo_valor_ids: [] });
  };

  const toggleValor = (id) => {
    setForm(p => ({
      ...p,
      atributo_valor_ids: p.atributo_valor_ids.includes(id)
        ? p.atributo_valor_ids.filter(v => v !== id)
        : [...p.atributo_valor_ids, id],
    }));
  };

  const guardar = async (e) => {
    e.preventDefault();
    try {
      if (editando) {
        await api.put(`/productos/${productoId}/variantes/${editando}`, form);
        toast.success('Variante actualizada');
      } else {
        await api.post(`/productos/${productoId}/variantes`, form);
        toast.success('Variante creada');
      }
      resetForm();
      cargar();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al guardar variante');
    }
  };

  const eliminar = async (vid) => {
    if (!confirm('¿Desactivar esta variante?')) return;
    await api.delete(`/productos/${productoId}/variantes/${vid}`);
    toast.success('Variante desactivada');
    cargar();
  };

  const editar = (v) => {
    setEditando(v.id);
    let ids = [];
    try { ids = JSON.parse(v.atributos_json || '[]').map(a => a.id).filter(Boolean); } catch {}
    setForm({
      sku_variante: v.sku_variante, precio_costo: v.precio_costo || '',
      precio_venta: v.precio_venta || '', precio_oferta: v.precio_oferta || '',
      atributo_valor_ids: ids,
    });
  };

  if (loading) return <div className="flex justify-center py-6"><div className="w-6 h-6 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div></div>;

  const valorPorAtributo = atributos.reduce((acc, a) => {
    acc[a.id] = valores.filter(v => v.atributo_id === a.id);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      {/* Formulario nueva/editar variante */}
      <div className="bg-slate-50 rounded-xl p-3 sm:p-4 border border-slate-200">
        <h4 className="font-semibold text-slate-700 mb-3">
          {editando ? '✏️ Editar variante' : '➕ Nueva variante'}
        </h4>
        <form onSubmit={guardar} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="label">SKU de variante <span className="text-red-500">*</span></label>
              <input className="input" placeholder="Ej: LAPTOP-AZUL-16GB" required
                value={form.sku_variante}
                onChange={e => setForm(p => ({ ...p, sku_variante: e.target.value }))} />
            </div>
            <div>
              <label className="label">Precio Costo ({simbolo})</label>
              <input type="number" step="0.01" className="input" placeholder="0.00"
                value={form.precio_costo}
                onChange={e => setForm(p => ({ ...p, precio_costo: e.target.value }))} />
            </div>
            <div>
              <label className="label">Precio Venta ({simbolo})</label>
              <input type="number" step="0.01" className="input" placeholder="0.00"
                value={form.precio_venta}
                onChange={e => setForm(p => ({ ...p, precio_venta: e.target.value }))} />
            </div>
          </div>

          {/* Selección de atributos */}
          <div className="space-y-2">
            <label className="label">Atributos de esta variante</label>
            {atributos.map(atr => (
              <div key={atr.id}>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1">{atr.nombre}</p>
                <div className="flex flex-wrap gap-2">
                  {valorPorAtributo[atr.id]?.map(val => (
                    <button key={val.id} type="button"
                      onClick={() => toggleValor(val.id)}
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${
                        form.atributo_valor_ids.includes(val.id)
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-400'
                      }`}
                      style={atr.tipo === 'color' && val.codigo_hex ? {
                        backgroundColor: form.atributo_valor_ids.includes(val.id) ? val.codigo_hex : undefined,
                        borderColor: val.codigo_hex,
                      } : {}}>
                      {atr.tipo === 'color' && val.codigo_hex && (
                        <span className="inline-block w-3 h-3 rounded-full mr-1 border border-white/50"
                          style={{ backgroundColor: val.codigo_hex }}></span>
                      )}
                      {val.valor}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button type="submit" className="btn-primary btn-sm">
              <MdCheck /> {editando ? 'Actualizar' : 'Crear variante'}
            </button>
            {editando && (
              <button type="button" onClick={resetForm} className="btn-secondary btn-sm">
                <MdClose /> Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Lista de variantes */}
      {variantes.length === 0
        ? <p className="text-center text-slate-400 text-sm py-4">No hay variantes aún</p>
        : (
          <div className="space-y-2">
            {variantes.map(v => (
              <div key={v.id} className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 px-3 sm:px-4 py-3 bg-white">
                  <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
                    <button type="button" onClick={() => setExpandido(expandido === v.id ? null : v.id)}
                      className="text-slate-400 hover:text-slate-600 flex-shrink-0 mt-0.5 sm:mt-0">
                      {expandido === v.id ? <MdExpandLess /> : <MdExpandMore />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <code className="text-sm font-mono font-medium text-indigo-700 break-all sm:break-normal">{v.sku_variante}</code>
                      {v.atributos_texto && (
                        <p className="text-xs text-slate-500 mt-0.5">{v.atributos_texto}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 pl-7 sm:pl-0 flex-shrink-0">
                    <div className="text-left sm:text-right">
                      <p className="text-sm font-semibold">{fmt(v.precio_venta)}</p>
                      <p className="text-xs text-slate-400">Stock: {v.stock ?? 0}</p>
                    </div>
                    <span className={`badge ${v.activo ? 'badge-green' : 'badge-gray'}`}>
                      {v.activo ? 'Activa' : 'Inactiva'}
                    </span>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => editar(v)}
                        className="p-1.5 rounded hover:bg-indigo-50 text-indigo-600"><MdEdit /></button>
                      <button type="button" onClick={() => eliminar(v.id)}
                        className="p-1.5 rounded hover:bg-red-50 text-red-500"><MdDelete /></button>
                    </div>
                  </div>
                </div>
                {expandido === v.id && (
                  <div className="px-3 sm:px-4 py-3 bg-slate-50 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 text-sm">
                    <div><span className="text-slate-500">Precio costo:</span> <span className="font-medium">{fmt(v.precio_costo)}</span></div>
                    <div><span className="text-slate-500">Precio venta:</span> <span className="font-medium">{fmt(v.precio_venta)}</span></div>
                    <div><span className="text-slate-500">Precio oferta:</span> <span className="font-medium">{fmt(v.precio_oferta)}</span></div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      }
    </div>
  );
}
