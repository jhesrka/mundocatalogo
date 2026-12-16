import { useEffect, useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import {
  MdSave, MdAdd, MdPerson, MdStore, MdPalette, MdLock,
  MdCheck, MdWeb, MdTouchApp, MdShoppingCart, MdArrowForward,
  MdViewList, MdArrowUpward, MdArrowDownward, MdClose,
  MdViewCarousel, MdSearch, MdGavel, MdAttachMoney, MdInventory,
  MdInstallMobile, MdNotificationsActive, MdNotificationsOff, MdVolumeUp, MdVolumeOff,
} from 'react-icons/md';
import ImageUpload from '../../components/ui/ImageUpload';
import StoreLogo from '../../components/ui/StoreLogo';
import { imgUrl } from '../../utils/imgUrl';
import { PRESET_THEMES, BUTTON_PRESETS, BUTTON_STYLES } from '../../utils/theme';
import {
  BENEFICIO_ICONS, BENEFICIO_COLORS, DEFAULT_BENEFICIOS, parseBeneficios,
} from '../../utils/beneficios';
import { REDES_CATALOG, parseRedesSociales } from '../../utils/redesSociales';
import { POLITICAS_DEFAULT, parsePoliticas } from '../../utils/politicas';
import { useTheme } from '../../context/ThemeContext';
import { useOrderAlert } from '../../context/OrderAlertContext';
import { playOrderChime } from '../../utils/pwaAdmin';

export default function ConfiguracionPage() {
  const { setThemePreview, refreshTheme } = useTheme();
  const {
    canInstall,
    isStandalone,
    isIos,
    promptInstall,
    pushSupported,
    pushSubscribed,
    pushLoading,
    enablePush,
    disablePush,
    sendTestPush,
    soundMuted,
    toggleSound,
  } = useOrderAlert() || {};
  const [tab, setTab]           = useState('tienda');
  const [config, setConfig]     = useState({});
  const [usuarios, setUsuarios] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [productos, setProductos]   = useState([]);
  const [heroKnownProds, setHeroKnownProds] = useState({});
  const [heroSearch, setHeroSearch] = useState('');
  const [heroSearchResults, setHeroSearchResults] = useState(null);
  const [heroSearchLoading, setHeroSearchLoading] = useState(false);
  const [politicaTab, setPoliticaTab] = useState('privacidad');
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [modalUser, setModalUser] = useState(false);
  const [userForm, setUserForm] = useState({ nombre: '', email: '', password: '', rol: 'vendedor' });
  const [userSearch, setUserSearch] = useState('');
  const { usuario: currentUser, updateUsuario } = useAuth();
  const [userRolFilter, setUserRolFilter] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [editUserModal, setEditUserModal] = useState(null);
  const [savingEditUser, setSavingEditUser] = useState(false);

  const guardarEditUser = async (e) => {
    e.preventDefault();
    if (!editUserModal) return;
    setSavingEditUser(true);
    try {
      await api.put(`/usuarios/${editUserModal.id}`, {
        nombre: editUserModal.nombre,
        email: editUserModal.email,
        rol: editUserModal.rol,
        activo: editUserModal.activo,
        password: editUserModal.password || undefined,
      });
      if (currentUser && Number(currentUser.id) === Number(editUserModal.id)) {
        updateUsuario({
          ...currentUser,
          nombre: editUserModal.nombre,
          email: editUserModal.email,
          rol: editUserModal.rol,
        });
      }
      toast.success('Usuario actualizado');
      setEditUserModal(null);
      const { data } = await api.get('/usuarios');
      setUsuarios(data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al actualizar usuario');
    } finally {
      setSavingEditUser(false);
    }
  };

  useEffect(() => {
    Promise.allSettled([
      api.get('/configuracion'),
      api.get('/usuarios'),
      api.get('/categorias'),
      api.get('/productos?limit=15'),
    ])
      .then(async ([res1, res2, res3, res4]) => {
        const cfgData = res1.status === 'fulfilled' ? (res1.value.data.data || {}) : {};
        const usersData = res2.status === 'fulfilled' ? (res2.value.data.data || []) : [];
        const catsData = res3.status === 'fulfilled' ? (res3.value.data.data || []) : [];
        const prodsData = res4.status === 'fulfilled' ? (res4.value.data.data || []) : [];
        const recentProds = prodsData.filter(p => p.activo).slice(0, 15);
        const knownMap = {};
        recentProds.forEach(p => { knownMap[Number(p.id)] = p; });

        // Cargar productos ya fijados en el Hero que no estén entre los 15 más recientes
        try {
          const rawHero = cfgData?.tienda_hero_productos;
          const savedIds = Array.isArray(rawHero) ? rawHero : JSON.parse(rawHero || '[]');
          const missingIds = (Array.isArray(savedIds) ? savedIds.map(Number) : [])
            .filter(id => id && !knownMap[id]);
          if (missingIds.length > 0) {
            const extraRes = await Promise.allSettled(
              missingIds.map(id => api.get(`/productos/${id}`))
            );
            extraRes.forEach(res => {
              if (res.status === 'fulfilled') {
                const prod = res.value?.data?.data;
                if (prod && prod.activo) knownMap[Number(prod.id)] = prod;
              }
            });
          }
        } catch {}

        setConfig(cfgData);
        setUsuarios(usersData);
        setCategorias(catsData.filter(c => c.activo));
        setProductos(recentProds);
        setHeroKnownProds(knownMap);
      })
      .catch(() => toast.error('Error al cargar'))
      .finally(() => setLoading(false));
  }, []);

  // Búsqueda en todo el catálogo para Productos del Hero
  useEffect(() => {
    const q = heroSearch.trim();
    if (!q) {
      setHeroSearchResults(null);
      setHeroSearchLoading(false);
      return;
    }

    let cancelled = false;
    setHeroSearchLoading(true);
    const timer = setTimeout(() => {
      api.get('/productos', { params: { busqueda: q, limit: 100 } })
        .then(res => {
          if (cancelled) return;
          const found = (res.data?.data || []).filter(p => p.activo);
          setHeroSearchResults(found);
          if (found.length > 0) {
            setHeroKnownProds(prev => {
              const next = { ...prev };
              found.forEach(p => { next[Number(p.id)] = p; });
              return next;
            });
          }
        })
        .catch(() => {
          if (!cancelled) setHeroSearchResults([]);
        })
        .finally(() => {
          if (!cancelled) setHeroSearchLoading(false);
        });
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [heroSearch]);

  const setCfg = (k, v) => setConfig(p => ({ ...p, [k]: v }));

  const validCatIdSet = new Set(categorias.map(c => Number(c.id)));
  const navCatIds = (() => {
    try {
      const raw = config.tienda_nav_categorias;
      const arr = Array.isArray(raw) ? raw : JSON.parse(raw || '[]');
      return Array.isArray(arr)
        ? arr.map(Number).filter(id => validCatIdSet.has(id))
        : [];
    } catch { return []; }
  })();

  const setNavCatIds = (ids) => setCfg('tienda_nav_categorias', JSON.stringify(ids.slice(0, 7)));

  const toggleNavCat = (catId) => {
    const idNum = Number(catId);
    if (navCatIds.includes(idNum)) {
      setNavCatIds(navCatIds.filter(id => id !== idNum));
    } else {
      if (navCatIds.length >= 7) {
        toast.error('Máximo 7 categorías en la barra superior');
        return;
      }
      setNavCatIds([...navCatIds, idNum]);
    }
  };

  const moveNavCat = (idx, dir) => {
    const next = [...navCatIds];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setNavCatIds(next);
  };

  const validProdIdSet = new Set(Object.keys(heroKnownProds).map(Number));
  const heroProdIds = (() => {
    try {
      const raw = config.tienda_hero_productos;
      const arr = Array.isArray(raw) ? raw : JSON.parse(raw || '[]');
      return Array.isArray(arr)
        ? arr.map(Number).filter(id => validProdIdSet.has(id))
        : [];
    } catch { return []; }
  })();

  const setHeroProdIds = (ids) => setCfg('tienda_hero_productos', JSON.stringify(ids.slice(0, 5)));

  const toggleHeroProd = (prodId) => {
    const idNum = Number(prodId);
    if (heroProdIds.includes(idNum)) {
      setHeroProdIds(heroProdIds.filter(id => id !== idNum));
    } else {
      if (heroProdIds.length >= 5) {
        toast.error('Máximo 5 productos en el Hero');
        return;
      }
      setHeroProdIds([...heroProdIds, idNum]);
    }
  };

  const moveHeroProd = (idx, dir) => {
    const next = [...heroProdIds];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setHeroProdIds(next);
  };

  const beneficiosList = parseBeneficios(config.tienda_beneficios);

  const setBeneficiosList = (list) => setCfg('tienda_beneficios', JSON.stringify(list.slice(0, 8)));

  const updateBeneficio = (idx, field, val) => {
    const next = beneficiosList.map((b, i) => (i === idx ? { ...b, [field]: val } : b));
    setBeneficiosList(next);
  };

  const addBeneficio = () => {
    if (beneficiosList.length >= 8) return;
    setBeneficiosList([
      ...beneficiosList,
      { icon: 'verified', label: 'Nuevo beneficio', sub: 'Descripción corta', color: 'text-indigo-500' },
    ]);
  };

  const removeBeneficio = (idx) => {
    if (beneficiosList.length <= 1) return;
    setBeneficiosList(beneficiosList.filter((_, i) => i !== idx));
  };

  const redesList = parseRedesSociales(config.tienda_redes_sociales);

  const setRedesList = (list) => setCfg('tienda_redes_sociales', JSON.stringify(list));

  const addRed = () => {
    setRedesList([...redesList, { red: 'instagram', url: '' }]);
  };

  const updateRed = (idx, field, val) => {
    const next = redesList.map((r, i) => (i === idx ? { ...r, [field]: val } : r));
    setRedesList(next);
  };

  const removeRed = (idx) => {
    setRedesList(redesList.filter((_, i) => i !== idx));
  };

  const politicasList = parsePoliticas(config.tienda_politicas);
  const setPoliticasList = (list) => setCfg('tienda_politicas', JSON.stringify(list));
  const updatePolitica = (id, field, val) => {
    setPoliticasList(politicasList.map((p) => (p.id === id ? { ...p, [field]: val } : p)));
  };
  const restorePoliticaDefault = (id) => {
    const def = POLITICAS_DEFAULT.find((d) => d.id === id);
    if (!def) return;
    setPoliticasList(politicasList.map((p) => (p.id === id ? { ...def } : p)));
  };

  const guardarConfig = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/configuracion', config);
      await refreshTheme();
      toast.success('Configuración guardada');
    } catch { toast.error('Error al guardar'); }
    finally { setSaving(false); }
  };

  const crearUsuario = async (e) => {
    e.preventDefault();
    try {
      await api.post('/usuarios', userForm);
      toast.success('Usuario creado');
      setModalUser(false);
      setUserForm({ nombre: '', email: '', password: '', rol: 'vendedor' });
      const { data } = await api.get('/usuarios');
      setUsuarios(data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
    }
  };

  const toggleUsuario = async (user) => {
    try {
      await api.put(`/usuarios/${user.id}`, { ...user, activo: user.activo ? 0 : 1 });
      toast.success(user.activo ? 'Usuario desactivado' : 'Usuario activado');
      const { data } = await api.get('/usuarios');
      setUsuarios(data.data);
    } catch { toast.error('Error'); }
  };

  const rolBadge = (rol) => {
    const m = {
      admin: 'bg-purple-50 text-purple-700',
      supervisor: 'bg-sky-50 text-sky-700',
      vendedor: 'bg-emerald-50 text-emerald-700',
      almacenero: 'bg-amber-50 text-amber-700',
    };
    return `text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize ${m[rol] || 'bg-slate-100 text-slate-600'}`;
  };

  const usuariosFiltrados = usuarios.filter(u => {
    const q = userSearch.trim().toLowerCase();
    const matchQ = !q || u.nombre?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
    const matchRol = !userRolFilter || u.rol === userRolFilter;
    return matchQ && matchRol;
  });
  const USER_PAGE_SIZE = 10;
  const userTotalPages = Math.max(1, Math.ceil(usuariosFiltrados.length / USER_PAGE_SIZE));
  const usuariosPaginados = usuariosFiltrados.slice((userPage - 1) * USER_PAGE_SIZE, userPage * USER_PAGE_SIZE);

  if (loading) return (
    <div className="space-y-5 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-7 w-40 bg-slate-200 rounded-lg" />
          <div className="h-4 w-64 bg-slate-200 rounded-lg" />
        </div>
        <div className="h-10 w-44 bg-slate-200 rounded-xl" />
      </div>
      <div className="h-10 w-72 bg-slate-200 rounded-xl" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-5">
          <div className="h-48 bg-white rounded-2xl border border-slate-100" />
          <div className="h-48 bg-white rounded-2xl border border-slate-100" />
        </div>
        <div className="lg:col-span-6 space-y-5">
          <div className="h-72 bg-white rounded-2xl border border-slate-100" />
          <div className="h-48 bg-white rounded-2xl border border-slate-100" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Configuración</h1>
          <p className="text-slate-500 text-sm">Parámetros generales de tu tienda, diseño web y accesos</p>
        </div>
        {tab === 'usuarios' ? (
          <button
            type="button"
            onClick={() => setModalUser(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition"
          >
            <MdAdd className="text-lg" /> Nuevo Usuario
          </button>
        ) : (
          <button
            type="button"
            onClick={guardarConfig}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition"
          >
            <MdSave className="text-base" /> {saving ? 'Guardando...' : 'Guardar configuración'}
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 border-b border-slate-200 overflow-x-auto">
        {[
          ['tienda', MdStore, 'Tienda'],
          ['web', MdWeb, 'Página Web'],
          ['usuarios', MdPerson, 'Usuarios'],
        ].map(([key, Icon, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap flex-shrink-0 ${
              tab === key
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Icon className="text-base" /> {label}
          </button>
        ))}
      </div>

      {/* Pestaña Tienda */}
      {tab === 'tienda' && (
        <form onSubmit={guardarConfig} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Columna izquierda */}
            <div className="lg:col-span-6 space-y-5">
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                  <span className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center">
                    <MdStore className="text-indigo-600 text-lg" />
                  </span>
                  <h2 className="font-bold text-slate-800">Información General</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Nombre de la tienda</label>
                    <input className="input" value={config.tienda_nombre || ''}
                      onChange={e => setCfg('tienda_nombre', e.target.value)} />
                  </div>
                  <div>
                    <label className="label">Email de contacto</label>
                    <input type="email" className="input" value={config.tienda_email || ''}
                      onChange={e => setCfg('tienda_email', e.target.value)} />
                  </div>
                  <div>
                    <label className="label">Teléfono</label>
                    <input className="input" value={config.tienda_telefono || ''}
                      onChange={e => setCfg('tienda_telefono', e.target.value)} />
                  </div>
                  <div>
                    <label className="label">País</label>
                    <input className="input" value={config.tienda_pais || ''}
                      onChange={e => setCfg('tienda_pais', e.target.value)} />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                  <span className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center">
                    <MdAttachMoney className="text-amber-600 text-lg" />
                  </span>
                  <h2 className="font-bold text-slate-800">Moneda e Impuestos</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Moneda (ISO)</label>
                    <select className="select" value={config.tienda_moneda || 'USD'}
                      onChange={e => setCfg('tienda_moneda', e.target.value)}>
                      <option value="PEN">PEN — Sol Peruano</option>
                      <option value="USD">USD — Dólar</option>
                      <option value="EUR">EUR — Euro</option>
                      <option value="COP">COP — Peso Colombiano</option>
                      <option value="MXN">MXN — Peso Mexicano</option>
                      <option value="ARS">ARS — Peso Argentino</option>
                      <option value="BOB">BOB — Boliviano</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Símbolo de moneda</label>
                    <input className="input" value={config.tienda_moneda_simbolo || ''}
                      onChange={e => setCfg('tienda_moneda_simbolo', e.target.value)} />
                  </div>
                  <div>
                    <label className="label">Nombre del impuesto</label>
                    <input className="input" placeholder="IVA, IGV, VAT..."
                      value={config.impuesto_nombre || ''}
                      onChange={e => setCfg('impuesto_nombre', e.target.value)} />
                  </div>
                  <div>
                    <label className="label">Porcentaje de impuesto (%)</label>
                    <input type="number" step="0.01" className="input"
                      value={config.impuesto_porcentaje || ''}
                      onChange={e => setCfg('impuesto_porcentaje', e.target.value)} />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                  <span className="w-8 h-8 rounded-xl bg-sky-50 flex items-center justify-center">
                    <MdInventory className="text-sky-600 text-lg" />
                  </span>
                  <h2 className="font-bold text-slate-800">Inventario y Numeración</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="label">Stock mínimo alerta</label>
                    <input type="number" min="0" className="input"
                      value={config.stock_alerta_minimo || ''}
                      onChange={e => setCfg('stock_alerta_minimo', e.target.value)} />
                  </div>
                  <div>
                    <label className="label">Prefijo pedidos</label>
                    <input className="input" placeholder="PED"
                      value={config.pedido_prefijo || ''}
                      onChange={e => setCfg('pedido_prefijo', e.target.value)} />
                  </div>
                  <div>
                    <label className="label">Prefijo compras</label>
                    <input className="input" placeholder="OC"
                      value={config.compra_prefijo || ''}
                      onChange={e => setCfg('compra_prefijo', e.target.value)} />
                  </div>
                </div>
              </div>
            </div>

            {/* Columna derecha */}
            <div className="lg:col-span-6 space-y-5">
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h2 className="font-bold text-slate-800">Logo de la tienda</h2>
                  <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                    Adaptación inteligente
                  </span>
                </div>
                <ImageUpload
                  value={config.tienda_logo}
                  onChange={url => setCfg('tienda_logo', url)}
                  tipo="general"
                  label=""
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="label text-xs">Modo de visualización</label>
                    <select
                      className="select text-sm"
                      value={config.tienda_logo_modo || 'auto'}
                      onChange={e => setCfg('tienda_logo_modo', e.target.value)}
                    >
                      <option value="auto">Automático (recomendado)</option>
                      <option value="con_nombre">Siempre Logo + Nombre</option>
                      <option value="solo_logo">Solo Logo</option>
                    </select>
                  </div>
                  <div>
                    <label className="label text-xs">Fondo en Footer / Sidebar oscuro</label>
                    <select
                      className="select text-sm"
                      value={config.tienda_logo_fondo || 'auto'}
                      onChange={e => setCfg('tienda_logo_fondo', e.target.value)}
                    >
                      <option value="auto">Automático (cápsula clara)</option>
                      <option value="claro">Tarjeta clara</option>
                      <option value="transparente">Transparente</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold text-slate-500">Vista previa en tiempo real</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 flex flex-col gap-1.5 overflow-hidden">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Header (claro)</span>
                      <StoreLogo
                        logo={config.tienda_logo}
                        nombre={config.tienda_nombre || 'Mi Tienda Online'}
                        modo={config.tienda_logo_modo || 'auto'}
                        fondo={config.tienda_logo_fondo || 'auto'}
                        variant="header"
                        accent={config.tienda_color_primario || '#059669'}
                        className="max-w-full"
                      />
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#080f1d] px-3.5 py-3 flex flex-col gap-1.5 overflow-hidden">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Footer (oscuro)</span>
                      <StoreLogo
                        logo={config.tienda_logo}
                        nombre={config.tienda_nombre || 'Mi Tienda Online'}
                        modo={config.tienda_logo_modo || 'auto'}
                        fondo={config.tienda_logo_fondo || 'auto'}
                        variant="footer"
                        accent={config.tienda_color_primario || '#059669'}
                        className="max-w-full"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h2 className="font-bold text-slate-800">Favicon (ícono de pestaña)</h2>
                    <p className="text-xs text-slate-400">Imagen independiente del logo. Recomendado: isotipo 1:1.</p>
                  </div>
                  <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full flex-shrink-0">
                    256×256px WebP
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <ImageUpload
                    value={config.tienda_favicon}
                    onChange={url => setCfg('tienda_favicon', url)}
                    tipo="general"
                    label=""
                    maxDim={256}
                  />
                  <div className="flex-1 space-y-1.5">
                    <p className="text-xs font-semibold text-slate-500">Vista previa en pestaña</p>
                    <div className="rounded-xl bg-slate-100 p-3 border border-slate-200">
                      <div className="inline-flex items-center gap-2 bg-white rounded-t-lg px-3 py-1.5 shadow-xs border border-slate-200/80 max-w-[230px]">
                        <img
                          src={config.tienda_favicon ? imgUrl(config.tienda_favicon) : '/favicon.svg'}
                          alt="Favicon preview"
                          className="w-4 h-4 rounded-xs object-contain flex-shrink-0"
                        />
                        <span className="text-xs font-medium text-slate-700 truncate">
                          {config.tienda_nombre || 'Mi Tienda Online'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tarjeta PWA Admin y Alertas de Pedidos */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center flex-shrink-0">
                      <MdInstallMobile className="text-indigo-600 text-lg" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-bold text-slate-800 truncate">App Móvil Admin (PWA)</h2>
                      <p className="text-[11px] text-slate-400">Exclusiva para /admin · Alertas de pedidos</p>
                    </div>
                  </div>
                  {isStandalone && (
                    <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full flex-shrink-0">
                      App Instalada
                    </span>
                  )}
                </div>

                <div className="space-y-3 text-xs text-slate-600">
                  {canInstall && (
                    <button
                      type="button"
                      onClick={promptInstall}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-sm transition"
                    >
                      <MdInstallMobile className="text-base" /> Instalar App Admin en este dispositivo
                    </button>
                  )}

                  {!canInstall && !isStandalone && isIos && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-slate-600">
                      En iPhone/iPad: toca <strong>Compartir</strong> y luego <strong>&ldquo;Agregar a pantalla de inicio&rdquo;</strong> para instalar solo el panel Admin y recibir avisos.
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800">Notificaciones Push (segundo plano)</p>
                      <p className="text-[11px] text-slate-400">
                        {!pushSupported
                          ? 'No disponible en este navegador'
                          : pushSubscribed
                          ? 'Activas: te avisará incluso con la app cerrada'
                          : 'Actívalas para enterarte al instante cuando llegue un pedido'}
                      </p>
                    </div>
                    {pushSupported && (
                      <button
                        type="button"
                        disabled={pushLoading}
                        onClick={() => (pushSubscribed ? disablePush() : enablePush())}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition flex-shrink-0 ${
                          pushSubscribed
                            ? 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        }`}
                      >
                        {pushSubscribed ? <MdNotificationsOff className="text-sm" /> : <MdNotificationsActive className="text-sm" />}
                        {pushLoading ? 'Procesando...' : pushSubscribed ? 'Desactivar' : 'Activar Push'}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {pushSupported && pushSubscribed && (
                      <button
                        type="button"
                        disabled={pushLoading}
                        onClick={sendTestPush}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 font-semibold transition"
                      >
                        <MdNotificationsActive className="text-sm" /> Enviar notificación de prueba
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        toggleSound?.();
                        if (soundMuted) playOrderChime();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold transition"
                    >
                      {soundMuted ? <MdVolumeOff className="text-sm" /> : <MdVolumeUp className="text-sm" />}
                      {soundMuted ? 'Timbre silenciado (activar)' : 'Timbre en vivo activo'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition"
            >
              <MdSave className="text-base" /> {saving ? 'Guardando...' : 'Guardar configuración'}
            </button>
          </div>
        </form>
      )}

      {/* Pestaña Página Web */}
      {tab === 'web' && (
        <form onSubmit={guardarConfig} className="space-y-5">
          {/* Paleta general */}
          <div className="card space-y-5">
            <div className="flex items-center justify-between border-b pb-2">
              <div className="flex items-center gap-2">
                <MdPalette className="text-xl text-indigo-600" />
                <h2 className="font-semibold text-lg text-slate-800">Paleta de Colores del Sistema</h2>
              </div>
              <span className="text-xs text-slate-400">Vista previa en vivo</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
              {Object.values(PRESET_THEMES).map((p) => {
                const active = (config.tienda_tema || 'esmeralda') === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setConfig(prev => ({ ...prev, tienda_tema: p.id, tienda_color_primario: p.preview }));
                      setThemePreview(p.id, p.preview);
                    }}
                    className={`flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-all ${
                      active ? 'border-indigo-600 bg-indigo-50/60 shadow-sm' : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-lg flex-shrink-0 flex items-center justify-center shadow-inner"
                      style={{ background: `linear-gradient(135deg, ${p.sidebar[1]}, ${p.preview})` }}>
                      {active && <MdCheck className="text-white text-lg" />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-slate-800 truncate">{p.nombre}</p>
                      <p className="text-xs text-slate-500 truncate">{p.descripcion}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-4">
              <label className="text-sm font-medium text-slate-700">Color general personalizado:</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={config.tienda_color_primario || '#059669'}
                  onChange={(e) => {
                    const hex = e.target.value;
                    setConfig(prev => ({ ...prev, tienda_tema: 'personalizado', tienda_color_primario: hex }));
                    setThemePreview('personalizado', hex);
                  }}
                  className="w-10 h-9 p-0.5 rounded-lg border border-slate-300 cursor-pointer bg-white"
                />
                <input
                  type="text"
                  value={config.tienda_color_primario || '#059669'}
                  onChange={(e) => {
                    const hex = e.target.value;
                    setConfig(prev => ({ ...prev, tienda_tema: 'personalizado', tienda_color_primario: hex }));
                    if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
                      setThemePreview('personalizado', hex);
                    }
                  }}
                  placeholder="#059669"
                  className="input w-28 font-mono text-xs"
                />
                {config.tienda_tema === 'personalizado' && (
                  <span className="badge badge-purple">Activo</span>
                )}
              </div>

              {/* Tarjeta PWA Admin y Alertas de Pedidos */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center flex-shrink-0">
                      <MdInstallMobile className="text-indigo-600 text-lg" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-bold text-slate-800 truncate">App Móvil Admin (PWA)</h2>
                      <p className="text-[11px] text-slate-400">Exclusiva para /admin · Alertas de pedidos</p>
                    </div>
                  </div>
                  {isStandalone && (
                    <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full flex-shrink-0">
                      App Instalada
                    </span>
                  )}
                </div>

                <div className="space-y-3 text-xs text-slate-600">
                  {canInstall && (
                    <button
                      type="button"
                      onClick={promptInstall}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-sm transition"
                    >
                      <MdInstallMobile className="text-base" /> Instalar App Admin en este dispositivo
                    </button>
                  )}

                  {!canInstall && !isStandalone && isIos && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-slate-600">
                      En iPhone/iPad: toca <strong>Compartir</strong> y luego <strong>&ldquo;Agregar a pantalla de inicio&rdquo;</strong> para instalar solo el panel Admin y recibir avisos.
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800">Notificaciones Push (segundo plano)</p>
                      <p className="text-[11px] text-slate-400">
                        {!pushSupported
                          ? 'No disponible en este navegador'
                          : pushSubscribed
                          ? 'Activas: te avisará incluso con la app cerrada'
                          : 'Actívalas para enterarte al instante cuando llegue un pedido'}
                      </p>
                    </div>
                    {pushSupported && (
                      <button
                        type="button"
                        disabled={pushLoading}
                        onClick={() => (pushSubscribed ? disablePush() : enablePush())}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition flex-shrink-0 ${
                          pushSubscribed
                            ? 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        }`}
                      >
                        {pushSubscribed ? <MdNotificationsOff className="text-sm" /> : <MdNotificationsActive className="text-sm" />}
                        {pushLoading ? 'Procesando...' : pushSubscribed ? 'Desactivar' : 'Activar Push'}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {pushSupported && pushSubscribed && (
                      <button
                        type="button"
                        disabled={pushLoading}
                        onClick={sendTestPush}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 font-semibold transition"
                      >
                        <MdNotificationsActive className="text-sm" /> Enviar notificación de prueba
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        toggleSound?.();
                        if (soundMuted) playOrderChime();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold transition"
                    >
                      {soundMuted ? <MdVolumeOff className="text-sm" /> : <MdVolumeUp className="text-sm" />}
                      {soundMuted ? 'Timbre silenciado (activar)' : 'Timbre en vivo activo'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Botones de la tienda */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <div className="card space-y-5">
              <div className="flex items-center gap-2 border-b pb-2">
                <MdTouchApp className="text-xl text-indigo-600" />
                <h2 className="font-semibold text-lg text-slate-800">Botones de Compra</h2>
              </div>

              <div>
                <label className="label mb-2">Color de botones (Agregar al carrito, Finalizar compra)</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {BUTTON_PRESETS.map((bp) => {
                    const active = (config.tienda_color_boton || '#059669').toLowerCase() === bp.hex.toLowerCase();
                    return (
                      <button
                        key={bp.id}
                        type="button"
                        onClick={() => {
                          setCfg('tienda_color_boton', bp.hex);
                          setThemePreview(undefined, undefined, bp.hex, undefined);
                        }}
                        className={`flex items-center gap-2.5 p-2.5 rounded-xl border-2 text-left transition ${
                          active ? 'border-slate-900 bg-slate-50' : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <span className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center shadow-sm"
                          style={{ backgroundColor: bp.hex }}>
                          {active && <MdCheck className="text-white text-xs" />}
                        </span>
                        <span className="text-xs font-semibold text-slate-700 truncate">{bp.nombre}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <label className="text-xs font-medium text-slate-600">Color libre:</label>
                  <input
                    type="color"
                    value={config.tienda_color_boton || '#059669'}
                    onChange={(e) => {
                      const hex = e.target.value;
                      setCfg('tienda_color_boton', hex);
                      setThemePreview(undefined, undefined, hex, undefined);
                    }}
                    className="w-9 h-8 p-0.5 rounded-lg border border-slate-300 cursor-pointer bg-white"
                  />
                  <input
                    type="text"
                    value={config.tienda_color_boton || '#059669'}
                    onChange={(e) => {
                      const hex = e.target.value;
                      setCfg('tienda_color_boton', hex);
                      if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
                        setThemePreview(undefined, undefined, hex, undefined);
                      }
                    }}
                    className="input w-28 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <label className="label mb-2">Estilo / Forma de los botones</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {Object.values(BUTTON_STYLES).map((st) => {
                    const active = (config.tienda_estilo_boton || 'redondeado') === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setCfg('tienda_estilo_boton', st.id);
                          setThemePreview(undefined, undefined, undefined, st.id);
                        }}
                        className={`py-2.5 px-3 border-2 text-xs font-semibold transition ${st.radiusClass} ${
                          active
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                            : 'border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        {st.nombre}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Vista previa de botones */}
            <div className="card space-y-5 flex flex-col justify-between">
              <div>
                <h2 className="font-semibold text-lg text-slate-800 border-b pb-2 mb-4">Vista Previa en Tienda</h2>
                <p className="text-xs text-slate-500 mb-5">
                  Así se verán los botones principales en el catálogo y en el modal de detalle del producto:
                </p>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
                  <button
                    type="button"
                    className="btn-store w-full py-3.5 px-6 font-bold flex items-center justify-center gap-2 shadow-md"
                  >
                    <MdShoppingCart className="text-xl" /> Agregar al carrito
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
                    <button
                      type="button"
                      className="btn-store-outline px-4 py-2 text-xs font-semibold bg-white text-slate-700 border border-slate-300"
                    >
                      Seguir comprando
                    </button>
                    <button
                      type="button"
                      className="btn-store px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                    >
                      Finalizar compra <MdArrowForward />
                    </button>
                  </div>
                </div>
              </div>

              {/* Tarjeta PWA Admin y Alertas de Pedidos */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center flex-shrink-0">
                      <MdInstallMobile className="text-indigo-600 text-lg" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-bold text-slate-800 truncate">App Móvil Admin (PWA)</h2>
                      <p className="text-[11px] text-slate-400">Exclusiva para /admin · Alertas de pedidos</p>
                    </div>
                  </div>
                  {isStandalone && (
                    <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full flex-shrink-0">
                      App Instalada
                    </span>
                  )}
                </div>

                <div className="space-y-3 text-xs text-slate-600">
                  {canInstall && (
                    <button
                      type="button"
                      onClick={promptInstall}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-sm transition"
                    >
                      <MdInstallMobile className="text-base" /> Instalar App Admin en este dispositivo
                    </button>
                  )}

                  {!canInstall && !isStandalone && isIos && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-slate-600">
                      En iPhone/iPad: toca <strong>Compartir</strong> y luego <strong>&ldquo;Agregar a pantalla de inicio&rdquo;</strong> para instalar solo el panel Admin y recibir avisos.
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800">Notificaciones Push (segundo plano)</p>
                      <p className="text-[11px] text-slate-400">
                        {!pushSupported
                          ? 'No disponible en este navegador'
                          : pushSubscribed
                          ? 'Activas: te avisará incluso con la app cerrada'
                          : 'Actívalas para enterarte al instante cuando llegue un pedido'}
                      </p>
                    </div>
                    {pushSupported && (
                      <button
                        type="button"
                        disabled={pushLoading}
                        onClick={() => (pushSubscribed ? disablePush() : enablePush())}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition flex-shrink-0 ${
                          pushSubscribed
                            ? 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        }`}
                      >
                        {pushSubscribed ? <MdNotificationsOff className="text-sm" /> : <MdNotificationsActive className="text-sm" />}
                        {pushLoading ? 'Procesando...' : pushSubscribed ? 'Desactivar' : 'Activar Push'}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {pushSupported && pushSubscribed && (
                      <button
                        type="button"
                        disabled={pushLoading}
                        onClick={sendTestPush}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 font-semibold transition"
                      >
                        <MdNotificationsActive className="text-sm" /> Enviar notificación de prueba
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        toggleSound?.();
                        if (soundMuted) playOrderChime();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold transition"
                    >
                      {soundMuted ? <MdVolumeOff className="text-sm" /> : <MdVolumeUp className="text-sm" />}
                      {soundMuted ? 'Timbre silenciado (activar)' : 'Timbre en vivo activo'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Barra de Navegación (Máx. 7 categorías o subcategorías) */}
          <div className="card space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
              <div className="flex items-center gap-2">
                <MdViewList className="text-xl text-indigo-600" />
                <h2 className="font-semibold text-lg text-slate-800">Barra de Navegación de la Tienda</h2>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  navCatIds.length >= 7 ? 'bg-amber-100 text-amber-800' : 'bg-indigo-50 text-indigo-700'
                }`}>
                  Seleccionadas: {navCatIds.length} / 7
                </span>
                {navCatIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setNavCatIds([])}
                    className="text-xs text-slate-500 hover:text-red-600 underline"
                  >
                    Limpiar selección
                  </button>
                )}
              </div>
            </div>

            <p className="text-xs text-slate-500">
              Elige hasta <strong>7 categorías o subcategorías</strong> para mostrar después de <em>"Todo"</em> en la barra superior. Si no seleccionas ninguna, solo se mostrará <em>"Todo"</em>.
            </p>

            {/* Vista previa en vivo de la barra */}
            <div className="bg-indigo-700 rounded-xl px-4 py-2.5 flex items-center gap-4 overflow-x-auto text-xs font-medium text-indigo-100">
              <span className="text-white border-b-2 border-yellow-400 pb-0.5 flex-shrink-0">Todo</span>
              {navCatIds
                .map(id => categorias.find(c => Number(c.id) === id))
                .filter(Boolean)
                .map(c => (
                  <span key={c.id} className="whitespace-nowrap flex-shrink-0">{c.nombre}</span>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Lista seleccionable */}
              <div className="lg:col-span-7 border border-slate-200 rounded-xl p-3 max-h-72 overflow-y-auto space-y-1.5">
                {categorias.map(c => {
                  const checked = navCatIds.includes(Number(c.id));
                  return (
                    <label
                      key={c.id}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg cursor-pointer transition text-sm ${
                        checked ? 'bg-indigo-50 text-indigo-900 font-medium' : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleNavCat(c.id)}
                          className="w-4 h-4 accent-indigo-600 rounded"
                        />
                        <span className="truncate">{c.nombre}</span>
                        {c.parent_nombre && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 flex-shrink-0">
                            en {c.parent_nombre}
                          </span>
                        )}
                      </div>
                      {!c.parent_id && (
                        <span className="text-[10px] uppercase tracking-wider text-slate-400 flex-shrink-0">Principal</span>
                      )}
                    </label>
                  );
                })}
              </div>

              {/* Orden de las seleccionadas */}
              <div className="lg:col-span-5 border border-slate-200 rounded-xl p-3 bg-slate-50/60">
                <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2.5">
                  Orden en la barra
                </p>
                {navCatIds.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center">
                    Sin categorías seleccionadas (solo aparecerá "Todo" en la barra).
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {navCatIds.map((id, idx) => {
                      const cat = categorias.find(c => Number(c.id) === id);
                      if (!cat) return null;
                      return (
                        <div key={id} className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs">
                          <span className="font-medium text-slate-800 truncate">
                            <span className="text-slate-400 mr-1.5">{idx + 1}.</span>
                            {cat.nombre}
                          </span>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <button type="button" onClick={() => moveNavCat(idx, -1)} disabled={idx === 0}
                              className="p-1 text-slate-500 hover:text-indigo-600 disabled:opacity-30" title="Subir">
                              <MdArrowUpward />
                            </button>
                            <button type="button" onClick={() => moveNavCat(idx, 1)} disabled={idx === navCatIds.length - 1}
                              className="p-1 text-slate-500 hover:text-indigo-600 disabled:opacity-30" title="Bajar">
                              <MdArrowDownward />
                            </button>
                            <button type="button" onClick={() => toggleNavCat(id)}
                              className="p-1 text-slate-400 hover:text-red-500" title="Quitar">
                              <MdClose />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Tarjeta PWA Admin y Alertas de Pedidos */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center flex-shrink-0">
                      <MdInstallMobile className="text-indigo-600 text-lg" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-bold text-slate-800 truncate">App Móvil Admin (PWA)</h2>
                      <p className="text-[11px] text-slate-400">Exclusiva para /admin · Alertas de pedidos</p>
                    </div>
                  </div>
                  {isStandalone && (
                    <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full flex-shrink-0">
                      App Instalada
                    </span>
                  )}
                </div>

                <div className="space-y-3 text-xs text-slate-600">
                  {canInstall && (
                    <button
                      type="button"
                      onClick={promptInstall}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-sm transition"
                    >
                      <MdInstallMobile className="text-base" /> Instalar App Admin en este dispositivo
                    </button>
                  )}

                  {!canInstall && !isStandalone && isIos && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-slate-600">
                      En iPhone/iPad: toca <strong>Compartir</strong> y luego <strong>&ldquo;Agregar a pantalla de inicio&rdquo;</strong> para instalar solo el panel Admin y recibir avisos.
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800">Notificaciones Push (segundo plano)</p>
                      <p className="text-[11px] text-slate-400">
                        {!pushSupported
                          ? 'No disponible en este navegador'
                          : pushSubscribed
                          ? 'Activas: te avisará incluso con la app cerrada'
                          : 'Actívalas para enterarte al instante cuando llegue un pedido'}
                      </p>
                    </div>
                    {pushSupported && (
                      <button
                        type="button"
                        disabled={pushLoading}
                        onClick={() => (pushSubscribed ? disablePush() : enablePush())}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition flex-shrink-0 ${
                          pushSubscribed
                            ? 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        }`}
                      >
                        {pushSubscribed ? <MdNotificationsOff className="text-sm" /> : <MdNotificationsActive className="text-sm" />}
                        {pushLoading ? 'Procesando...' : pushSubscribed ? 'Desactivar' : 'Activar Push'}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {pushSupported && pushSubscribed && (
                      <button
                        type="button"
                        disabled={pushLoading}
                        onClick={sendTestPush}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 font-semibold transition"
                      >
                        <MdNotificationsActive className="text-sm" /> Enviar notificación de prueba
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        toggleSound?.();
                        if (soundMuted) playOrderChime();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold transition"
                    >
                      {soundMuted ? <MdVolumeOff className="text-sm" /> : <MdVolumeUp className="text-sm" />}
                      {soundMuted ? 'Timbre silenciado (activar)' : 'Timbre en vivo activo'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Productos del Hero */}
          <div className="card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
              <div className="flex items-center gap-2">
                <MdViewCarousel className="text-xl text-indigo-600" />
                <div>
                  <h2 className="font-semibold text-lg text-slate-800">Productos del Hero (máx. 5)</h2>
                  <p className="text-xs text-slate-500">
                    Elige qué productos se destacan en el banner principal de la tienda y su orden. Si no eliges ninguno, se mostrarán ofertas automáticamente.
                  </p>
                </div>
              </div>
              <span className="badge badge-purple">{heroProdIds.length} / 5 seleccionados</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Lista buscable de productos */}
              <div className="lg:col-span-7 space-y-2">
                <div className="relative">
                  <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
                  <input
                    type="text"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder="Buscar producto por nombre o SKU..."
                    className="input pl-9 text-sm"
                  />
                </div>
                <div className="border border-slate-200 rounded-xl p-2.5 max-h-72 overflow-y-auto space-y-1">
                  {heroSearchLoading ? (
                    <p className="text-xs text-slate-400 py-8 text-center">Buscando en todo el catálogo...</p>
                  ) : (() => {
                    const heroList = heroSearch.trim() ? (heroSearchResults ?? []) : productos;
                    if (heroList.length === 0) {
                      return (
                        <p className="text-xs text-slate-400 py-8 text-center">
                          {heroSearch.trim()
                            ? 'No se encontraron productos para esa búsqueda.'
                            : 'No hay productos activos.'}
                        </p>
                      );
                    }
                    return heroList.map((p) => {
                      const checked = heroProdIds.includes(Number(p.id));
                      return (
                        <label
                          key={p.id}
                          className={`flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer transition text-sm ${
                            checked ? 'bg-indigo-50 text-indigo-900 font-medium' : 'hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleHeroProd(p.id)}
                              className="w-4 h-4 accent-indigo-600 rounded flex-shrink-0"
                            />
                            <img
                              src={imgUrl(p.imagen_principal)}
                              alt={p.nombre}
                              className="w-9 h-9 rounded-lg object-cover bg-slate-100 flex-shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm">{p.nombre}</p>
                              <p className="text-[11px] text-slate-400">
                                {config.tienda_moneda_simbolo || '$'} {parseFloat(p.precio_oferta || p.precio_venta || 0).toFixed(2)}
                                {p.precio_oferta ? ' (Oferta)' : ''}
                              </p>
                            </div>
                          </div>
                        </label>
                      );
                    });
                  })()}
                </div>
                {!heroSearch.trim() && (
                  <p className="text-[11px] text-slate-400 px-1">
                    Mostrando los 15 productos más recientes. Usa el buscador para encontrar cualquier producto del catálogo.
                  </p>
                )}
              </div>

              {/* Orden en el Hero */}
              <div className="lg:col-span-5 border border-slate-200 rounded-xl p-3 bg-slate-50/60">
                <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2.5">
                  Orden en el Hero
                </p>
                {heroProdIds.length === 0 ? (
                  <p className="text-xs text-slate-400 py-10 text-center">
                    Sin productos fijados (se mostrarán ofertas automáticamente).
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {heroProdIds.map((id, idx) => {
                      const prod = heroKnownProds[id];
                      if (!prod) return null;
                      return (
                        <div key={id} className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-slate-400 font-bold">{idx + 1}.</span>
                            <img
                              src={imgUrl(prod.imagen_principal)}
                              alt={prod.nombre}
                              className="w-7 h-7 rounded object-cover bg-slate-100 flex-shrink-0"
                            />
                            <span className="font-medium text-slate-800 truncate">{prod.nombre}</span>
                          </div>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <button type="button" onClick={() => moveHeroProd(idx, -1)} disabled={idx === 0}
                              className="p-1 text-slate-500 hover:text-indigo-600 disabled:opacity-30" title="Subir">
                              <MdArrowUpward />
                            </button>
                            <button type="button" onClick={() => moveHeroProd(idx, 1)} disabled={idx === heroProdIds.length - 1}
                              className="p-1 text-slate-500 hover:text-indigo-600 disabled:opacity-30" title="Bajar">
                              <MdArrowDownward />
                            </button>
                            <button type="button" onClick={() => toggleHeroProd(id)}
                              className="p-1 text-slate-400 hover:text-red-500" title="Quitar">
                              <MdClose />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Fondo del Hero (Color o Imagen optimizada) */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">Fondo del Hero</h3>
                  <p className="text-xs text-slate-500">Elige un color sólido o sube una imagen de fondo (se optimiza automáticamente a WebP).</p>
                </div>
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setCfg('tienda_hero_bg_tipo', 'color')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      (config.tienda_hero_bg_tipo || 'color') === 'color'
                        ? 'bg-white text-indigo-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-800'
                    }`}
                  >
                    Color de fondo
                  </button>
                  <button
                    type="button"
                    onClick={() => setCfg('tienda_hero_bg_tipo', 'imagen')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      config.tienda_hero_bg_tipo === 'imagen'
                        ? 'bg-white text-indigo-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-800'
                    }`}
                  >
                    Imagen de fondo
                  </button>
                </div>
              </div>

              {(config.tienda_hero_bg_tipo || 'color') === 'color' ? (
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="color"
                    value={config.tienda_hero_bg_color || '#090d16'}
                    onChange={(e) => setCfg('tienda_hero_bg_color', e.target.value)}
                    className="w-11 h-10 p-0.5 rounded-lg border border-slate-300 cursor-pointer bg-white"
                  />
                  <input
                    type="text"
                    value={config.tienda_hero_bg_color || '#090d16'}
                    onChange={(e) => setCfg('tienda_hero_bg_color', e.target.value)}
                    placeholder="#090d16"
                    className="input w-28 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setCfg('tienda_hero_bg_color', '#090d16')}
                    className="text-xs text-indigo-600 hover:underline font-medium"
                  >
                    Restaurar oscuro por defecto
                  </button>
                </div>
              ) : (
                <div className="max-w-sm">
                  <ImageUpload
                    value={config.tienda_hero_bg_imagen || ''}
                    onChange={(url) => setCfg('tienda_hero_bg_imagen', url)}
                    tipo="general"
                    label=""
                  />
                </div>
              )}
            </div>
          </div>

          {/* Barra de Beneficios */}
          <div className="card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-3">
              <div>
                <h2 className="font-semibold text-lg text-slate-800">Barra de Beneficios</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Personaliza los mensajes destacados del carrusel justo debajo del Hero (máx. 8).
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setBeneficiosList(DEFAULT_BENEFICIOS)}
                  className="text-xs text-indigo-600 hover:underline font-medium"
                >
                  Restaurar por defecto
                </button>
                <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                  <input
                    type="checkbox"
                    checked={String(config.tienda_beneficios_activo ?? '1') === '1'}
                    onChange={(e) => setCfg('tienda_beneficios_activo', e.target.checked ? '1' : '0')}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600" />
                </label>
              </div>
            </div>

            {String(config.tienda_beneficios_activo ?? '1') === '1' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {beneficiosList.map((b, idx) => {
                    const iconEntry = BENEFICIO_ICONS[b.icon] || BENEFICIO_ICONS.shipping;
                    const IconComp = iconEntry.Icon;
                    return (
                      <div key={idx} className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/50 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <IconComp className={`text-2xl ${b.color}`} />
                            <span className="text-xs font-bold text-slate-500 uppercase">Beneficio {idx + 1}</span>
                          </div>
                          {beneficiosList.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeBeneficio(idx)}
                              className="p-1 text-slate-400 hover:text-red-500 transition"
                              title="Quitar"
                            >
                              <MdClose />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={b.label}
                            onChange={(e) => updateBeneficio(idx, 'label', e.target.value)}
                            placeholder="Título (ej. Envío rápido)"
                            className="input text-sm"
                          />
                          <input
                            type="text"
                            value={b.sub}
                            onChange={(e) => updateBeneficio(idx, 'sub', e.target.value)}
                            placeholder="Subtítulo (ej. Entrega a domicilio)"
                            className="input text-sm"
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex items-center gap-1 flex-wrap">
                            {Object.values(BENEFICIO_ICONS).map((ic) => {
                              const Ic = ic.Icon;
                              const sel = b.icon === ic.id;
                              return (
                                <button
                                  key={ic.id}
                                  type="button"
                                  onClick={() => updateBeneficio(idx, 'icon', ic.id)}
                                  title={ic.label}
                                  className={`p-1.5 rounded-lg border text-base transition ${
                                    sel ? 'border-indigo-600 bg-indigo-50 text-indigo-600' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                                  }`}
                                >
                                  <Ic />
                                </button>
                              );
                            })}
                          </div>
                          <div className="flex items-center gap-1.5">
                            {BENEFICIO_COLORS.map((col) => (
                              <button
                                key={col.id}
                                type="button"
                                onClick={() => updateBeneficio(idx, 'color', col.id)}
                                title={col.label}
                                className={`w-5 h-5 rounded-full ${col.dot} transition ${
                                  b.color === col.id ? 'ring-2 ring-offset-2 ring-slate-700 scale-110' : 'opacity-70 hover:opacity-100'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {beneficiosList.length < 8 && (
                  <button
                    type="button"
                    onClick={addBeneficio}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 px-3 py-2 rounded-xl border border-dashed border-indigo-300 hover:bg-indigo-50 transition"
                  >
                    <MdAdd /> Agregar beneficio ({beneficiosList.length}/8)
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Productos sin stock + WhatsApp lado a lado */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
          {/* Productos sin stock */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
            <div className="border-b pb-2">
              <h2 className="font-semibold text-lg text-slate-800">Productos sin stock</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Elige cómo se comportará la tienda pública cuando un producto llegue a stock 0 (en el panel admin siempre seguirá visible).
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  val: 'agotado',
                  titulo: 'Mostrar como "Agotado"',
                  desc: 'El producto sigue visible en la tienda con etiqueta Agotado y sin permitir agregar al carrito.',
                },
                {
                  val: 'ocultar',
                  titulo: 'Ocultar de la tienda',
                  desc: 'El producto desaparece del catálogo, inicio y buscador hasta que vuelva a tener stock.',
                },
              ].map((opt) => {
                const active = (config.tienda_sin_stock_modo || 'agotado') === opt.val;
                return (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setCfg('tienda_sin_stock_modo', opt.val)}
                    className={`flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all ${
                      active ? 'border-indigo-600 bg-indigo-50/60 shadow-sm' : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className={`w-5 h-5 mt-0.5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                      active ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300'
                    }`}>
                      {active && <MdCheck className="text-xs" />}
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-slate-800">{opt.titulo}</p>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{opt.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pedidos por WhatsApp */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between gap-4 border-b pb-3">
              <div>
                <h2 className="font-semibold text-lg text-slate-800">Pedidos por WhatsApp</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Si está activo, al finalizar una compra el cliente será redirigido automáticamente a WhatsApp con el resumen del pedido y la ubicación del mapa (además de guardarse en el sistema).
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                <input
                  type="checkbox"
                  checked={String(config.tienda_whatsapp_activo || '0') === '1'}
                  onChange={(e) => setCfg('tienda_whatsapp_activo', e.target.checked ? '1' : '0')}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600" />
              </label>
            </div>

            {String(config.tienda_whatsapp_activo || '0') === '1' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Número de WhatsApp de ventas (con código de país)</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Ej: 593999999999"
                    value={config.tienda_whatsapp_numero || ''}
                    onChange={(e) => setCfg('tienda_whatsapp_numero', e.target.value)}
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Si lo dejas vacío, se usará el teléfono general de la tienda ({config.tienda_telefono || 'no configurado'}).
                  </p>
                </div>
              </div>
            )}
          </div>

          </div>

          {/* Footer y Redes Sociales */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
            <div className="border-b pb-3">
              <h2 className="font-semibold text-lg text-slate-800">Footer y Redes Sociales</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Personaliza la descripción del pie de página y agrega los enlaces a tus redes sociales oficiales.
              </p>
            </div>

            <div>
              <label className="label">Descripción corta de la tienda (opcional)</label>
              <input
                type="text"
                className="input text-sm"
                placeholder="Tu tienda de confianza. Encuentras los mejores productos al mejor precio."
                value={config.tienda_footer_descripcion || ''}
                onChange={(e) => setCfg('tienda_footer_descripcion', e.target.value)}
              />
            </div>

            <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-4 space-y-3">
              <div>
                <p className="text-sm font-semibold text-slate-700">Contacto visible en el Footer</p>
                <p className="text-xs text-slate-400">
                  Estos datos aparecen en la columna Contacto del pie de página. Si dejas alguno vacío, se ocultará automáticamente.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label">Correo de contacto</label>
                  <input
                    type="email"
                    className="input text-sm"
                    placeholder="info@tutienda.com"
                    value={config.tienda_email || ''}
                    onChange={(e) => setCfg('tienda_email', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Teléfono</label>
                  <input
                    type="text"
                    className="input text-sm"
                    placeholder="+593 99 999 9999"
                    value={config.tienda_telefono || ''}
                    onChange={(e) => setCfg('tienda_telefono', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Ubicación / País</label>
                  <input
                    type="text"
                    className="input text-sm"
                    placeholder="Quito, Ecuador"
                    value={config.tienda_pais || ''}
                    onChange={(e) => setCfg('tienda_pais', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Horario de atención (opcional)</label>
                  <input
                    type="text"
                    className="input text-sm"
                    placeholder="Lun–Sáb 9:00 – 19:00"
                    value={config.tienda_horario || ''}
                    onChange={(e) => setCfg('tienda_horario', e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="label mb-0">Redes sociales ({redesList.length})</label>
                <button
                  type="button"
                  onClick={addRed}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 px-3 py-1.5 rounded-xl border border-indigo-200 hover:bg-indigo-50 transition"
                >
                  <MdAdd /> Agregar red social
                </button>
              </div>

              {redesList.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center border border-dashed border-slate-200 rounded-xl">
                  No hay redes sociales agregadas. Haz clic en "+ Agregar red social" para añadir tus enlaces.
                </p>
              ) : (
                <div className="space-y-2">
                  {redesList.map((item, idx) => {
                    const meta = REDES_CATALOG[item.red] || REDES_CATALOG.instagram;
                    const IconComp = meta.Icon;
                    return (
                      <div key={idx} className="flex flex-wrap sm:flex-nowrap items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                        <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 flex-shrink-0">
                          <IconComp />
                        </div>
                        <select
                          value={item.red}
                          onChange={(e) => updateRed(idx, 'red', e.target.value)}
                          className="select sm:w-40 text-sm"
                        >
                          {Object.values(REDES_CATALOG).map((r) => (
                            <option key={r.id} value={r.id}>{r.label}</option>
                          ))}
                        </select>
                        <input
                          type="url"
                          value={item.url}
                          onChange={(e) => updateRed(idx, 'url', e.target.value)}
                          placeholder={meta.placeholder}
                          className="input flex-1 min-w-[180px] text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => removeRed(idx)}
                          className="p-2 text-slate-400 hover:text-red-500 transition flex-shrink-0"
                          title="Quitar red social"
                        >
                          <MdClose />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ── Políticas Legales Editables ───────────────────────── */}
          {(() => {
            const polActual = politicasList.find((p) => p.id === politicaTab) || politicasList[0];
            return (
              <div className="card space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-semibold text-gray-800 flex items-center gap-2">
                      <MdGavel className="text-indigo-500" /> Políticas Legales de la Tienda
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Edita el texto de cada política que se muestra en el footer de tu tienda. Puedes activar o ocultar las que necesites.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {politicasList.map((pol) => {
                    const active = pol.id === politicaTab;
                    return (
                      <button
                        key={pol.id}
                        type="button"
                        onClick={() => setPoliticaTab(pol.id)}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            pol.activo
                              ? active ? 'bg-emerald-300' : 'bg-emerald-500'
                              : 'bg-slate-400'
                          }`}
                        />
                        <span>{pol.titulo}</span>
                      </button>
                    );
                  })}
                </div>

                {polActual && (
                  <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={polActual.activo}
                          onChange={(e) => updatePolitica(polActual.id, 'activo', e.target.checked)}
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="text-sm font-semibold text-slate-700">
                          Mostrar en el footer
                        </span>
                      </label>

                      <button
                        type="button"
                        onClick={() => restorePoliticaDefault(polActual.id)}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 px-3 py-1.5 rounded-lg border border-indigo-200 hover:bg-indigo-50 transition"
                      >
                        Restaurar texto sugerido
                      </button>
                    </div>

                    <div>
                      <label className="label">Título visible</label>
                      <input
                        type="text"
                        className="input text-sm"
                        value={polActual.titulo}
                        onChange={(e) => updatePolitica(polActual.id, 'titulo', e.target.value)}
                      />
                    </div>

                    <div>
                      <label className="label">Contenido de la política</label>
                      <textarea
                        rows={8}
                        className="input text-sm leading-relaxed"
                        placeholder="Escribe aquí el contenido legal que verán tus clientes..."
                        value={polActual.contenido}
                        onChange={(e) => updatePolitica(polActual.id, 'contenido', e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary px-8">
              <MdSave /> {saving ? 'Guardando...' : 'Guardar Página Web'}
            </button>
          </div>
        </form>
      )}

      {/* Pestaña Usuarios */}
      {tab === 'usuarios' && (
        <div className="space-y-4">
          {/* Barra de búsqueda y filtro */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
              <input
                value={userSearch}
                onChange={e => { setUserSearch(e.target.value); setUserPage(1); }}
                placeholder="Buscar usuario por nombre o email..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-400 transition"
              />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {[
                ['', 'Todos'],
                ['admin', 'Admin'],
                ['supervisor', 'Supervisor'],
                ['vendedor', 'Vendedor'],
                ['almacenero', 'Almacenero'],
              ].map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => { setUserRolFilter(val); setUserPage(1); }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    userRolFilter === val
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            {usuariosPaginados.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                <MdPerson className="text-4xl text-slate-300 mb-2" />
                <p className="text-sm font-medium">No se encontraron usuarios</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-100 bg-slate-50/70">
                      <th className="text-left py-3 px-3 sm:px-5 font-semibold">Usuario</th>
                      <th className="text-left py-3 px-4 font-semibold hidden sm:table-cell">Email</th>
                      <th className="text-left py-3 px-3 sm:px-4 font-semibold">Rol</th>
                      <th className="text-left py-3 px-4 font-semibold hidden md:table-cell">Último acceso</th>
                      <th className="text-left py-3 px-3 sm:px-4 font-semibold">Estado</th>
                      <th className="text-right py-3 px-3 sm:px-5 font-semibold">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {usuariosPaginados.map(u => (
                      <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-3 sm:px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-indigo-100 text-indigo-700 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0">
                              {u.nombre.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-800 block truncate">{u.nombre}</span>
                              <span className="sm:hidden text-xs text-slate-400 block truncate">{u.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 hidden sm:table-cell">{u.email}</td>
                        <td className="py-3.5 px-3 sm:px-4"><span className={rolBadge(u.rol)}>{u.rol}</span></td>
                        <td className="py-3.5 px-4 text-slate-400 text-xs tabular-nums hidden md:table-cell">
                          {u.ultimo_acceso
                            ? new Date(u.ultimo_acceso).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                            : '—'}
                        </td>
                        <td className="py-3.5 px-3 sm:px-4">
                          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                            u.activo ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {u.activo ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 sm:px-5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditUserModal({
                                id: u.id,
                                nombre: u.nombre,
                                email: u.email,
                                rol: u.rol,
                                activo: u.activo ?? 1,
                                password: '',
                              })}
                              className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition inline-flex items-center gap-1"
                            >
                              <MdLock className="text-sm text-slate-500" />
                              Editar / Clave
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleUsuario(u)}
                            className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition ${
                              u.activo
                                ? 'border-red-200 text-red-600 hover:bg-red-50'
                                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {u.activo ? 'Desactivar' : 'Activar'}
                          </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {userTotalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 border-t border-slate-100 text-xs text-slate-500">
                <span>Mostrando {(userPage - 1) * USER_PAGE_SIZE + 1}–{Math.min(userPage * USER_PAGE_SIZE, usuariosFiltrados.length)} de {usuariosFiltrados.length}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={userPage === 1}
                    onClick={() => setUserPage(p => Math.max(1, p - 1))}
                    className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Anterior
                  </button>
                  <button
                    type="button"
                    disabled={userPage === userTotalPages}
                    onClick={() => setUserPage(p => Math.min(userTotalPages, p + 1))}
                    className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            )}
          </div>

          {modalUser && (
            <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl p-5 sm:p-6 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-100 animate-fade-in">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center">
                      <MdPerson className="text-indigo-600" />
                    </span>
                    Nuevo Usuario
                  </h2>
                  <button
                    type="button"
                    onClick={() => setModalUser(false)}
                    className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center"
                  >
                    <MdClose />
                  </button>
                </div>
                <form onSubmit={crearUsuario} className="space-y-4">
                  <div>
                    <label className="label">Nombre completo <span className="text-red-500">*</span></label>
                    <input className="input" required value={userForm.nombre}
                      onChange={e => setUserForm(p => ({ ...p, nombre: e.target.value }))} />
                  </div>
                  <div>
                    <label className="label">Email <span className="text-red-500">*</span></label>
                    <input type="email" className="input" required value={userForm.email}
                      onChange={e => setUserForm(p => ({ ...p, email: e.target.value }))} />
                  </div>
                  <div>
                    <label className="label">Contraseña <span className="text-red-500">*</span></label>
                    <input type="password" className="input" required minLength={6} value={userForm.password}
                      onChange={e => setUserForm(p => ({ ...p, password: e.target.value }))} />
                  </div>
                  <div>
                    <label className="label">Rol</label>
                    <select className="select" value={userForm.rol}
                      onChange={e => setUserForm(p => ({ ...p, rol: e.target.value }))}>
                      <option value="vendedor">Vendedor</option>
                      <option value="almacenero">Almacenero</option>
                      <option value="supervisor">Supervisor</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </div>
                  <div className="flex gap-2.5 justify-end pt-2">
                    <button type="button" onClick={() => setModalUser(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50">
                      Cancelar
                    </button>
                    <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm">
                      Crear Usuario
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Modal Editar Usuario / Cambiar Clave */}
          {editUserModal && (
            <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-100">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <MdLock className="text-emerald-600 text-lg" />
                    Editar Usuario / Contraseña
                  </h3>
                  <button type="button" onClick={() => setEditUserModal(null)} className="text-slate-400 hover:text-slate-600">
                    <MdClose className="text-xl" />
                  </button>
                </div>
                <form onSubmit={guardarEditUser} className="p-6 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre</label>
                    <input
                      type="text"
                      required
                      value={editUserModal.nombre}
                      onChange={e => setEditUserModal(m => ({ ...m, nombre: e.target.value }))}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Correo (usuario)</label>
                    <input
                      type="email"
                      required
                      value={editUserModal.email}
                      onChange={e => setEditUserModal(m => ({ ...m, email: e.target.value }))}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Rol</label>
                    <select
                      value={editUserModal.rol}
                      onChange={e => setEditUserModal(m => ({ ...m, rol: e.target.value }))}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                    >
                      <option value="admin">Admin</option>
                      <option value="supervisor">Supervisor</option>
                      <option value="vendedor">Vendedor</option>
                      <option value="almacen">Almacenero</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Nueva contraseña (opcional)</label>
                    <input
                      type="password"
                      placeholder="Déjalo vacío para mantener la actual"
                      value={editUserModal.password}
                      onChange={e => setEditUserModal(m => ({ ...m, password: e.target.value }))}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                  <div className="flex gap-2.5 justify-end pt-2">
                    <button type="button" onClick={() => setEditUserModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50">
                      Cancelar
                    </button>
                    <button type="submit" disabled={savingEditUser} className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm disabled:opacity-50">
                      {savingEditUser ? 'Guardando...' : 'Guardar cambios'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
