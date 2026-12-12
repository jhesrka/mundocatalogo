import { NavLink } from 'react-router-dom';
import {
  MdDashboard, MdInventory, MdCategory, MdShoppingCart,
  MdPeople, MdBarChart, MdLocalOffer, MdStore,
  MdLocalShipping, MdShoppingBag, MdSettings, MdBrandingWatermark,
  MdTune, MdAdminPanelSettings, MdConfirmationNumber, MdOpenInNew,
  MdStar, MdClose, MdInstallMobile,
} from 'react-icons/md';
import { useStockAlert } from '../../context/StockAlertContext';
import { useOrderAlert } from '../../context/OrderAlertContext';
import { useStoreConfig } from '../../context/ThemeContext';
import StoreLogo from '../ui/StoreLogo';

/* Ítems que pueden tener badge dinámico — se asigna en el componente */
const navGroups = [
  {
    label: 'Principal',
    items: [
      { to: '/admin',          icon: MdDashboard,    label: 'Dashboard',    exact: true },
      { to: '/admin/reportes', icon: MdBarChart,     label: 'Reportes' },
    ]
  },
  {
    label: 'Catálogo',
    items: [
      { to: '/admin/productos',  icon: MdInventory,         label: 'Productos' },
      { to: '/admin/categorias', icon: MdCategory,          label: 'Categorías' },
      { to: '/admin/marcas',     icon: MdBrandingWatermark, label: 'Marcas' },
      { to: '/admin/atributos',  icon: MdTune,              label: 'Atributos' },
    ]
  },
  {
    label: 'Operaciones',
    items: [
      { to: '/admin/inventario', icon: MdStore,        label: 'Inventario', badgeKey: 'stockBajo' },
      { to: '/admin/pedidos',    icon: MdShoppingCart, label: 'Ventas',     badgeKey: 'pedidosPendientes' },
      { to: '/admin/clientes',   icon: MdPeople,       label: 'Clientes' },
    ]
  },
  {
    label: 'Compras',
    items: [
      { to: '/admin/proveedores', icon: MdLocalShipping, label: 'Proveedores' },
      { to: '/admin/compras',     icon: MdShoppingBag,   label: 'Órdenes de Compra' },
    ]
  },
  {
    label: 'Marketing',
    items: [
      { to: '/admin/cupones',       icon: MdConfirmationNumber, label: 'Cupones' },
      { to: '/admin/valoraciones',  icon: MdStar,               label: 'Valoraciones' },
    ]
  },
  {
    label: 'Sistema',
    items: [
      { to: '/admin/usuarios',      icon: MdAdminPanelSettings, label: 'Usuarios' },
      { to: '/admin/configuracion', icon: MdSettings,           label: 'Configuración' },
    ]
  },
];

export default function Sidebar({ open = false, onClose }) {
  const { count: stockBajoCount } = useStockAlert();
  const { pendingCount = 0, canInstall, promptInstall } = useOrderAlert() || {};
  const { storeConfig } = useStoreConfig();

  /* Mapa de badges dinámicos por badgeKey */
  const badges = {
    stockBajo: stockBajoCount > 0 ? stockBajoCount : null,
    pedidosPendientes: pendingCount > 0 ? pendingCount : null,
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-[1px] z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={`sidebar-gradient sidebar-scroll fixed inset-y-0 left-0 z-50 lg:static lg:z-auto w-64 max-w-[85vw] lg:max-w-none flex-shrink-0 flex flex-col h-full overflow-y-auto border-r transform transition-transform duration-200 ease-out ${
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        style={{ borderColor: 'rgb(var(--color-primary-400) / 0.16)' }}
      >

      {/* Logo */}
      <div className="px-4 lg:px-5 py-4 relative flex items-center justify-between gap-2">
        <StoreLogo
          logo={storeConfig?.tienda_logo}
          nombre={storeConfig?.tienda_nombre || 'TiendaOnline'}
          subtitulo="Panel Administrativo"
          modo={storeConfig?.tienda_logo_modo || 'auto'}
          fondo={storeConfig?.tienda_logo_fondo || 'auto'}
          variant="sidebar"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar menú"
          className="lg:hidden p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 flex-shrink-0"
        >
          <MdClose className="text-xl" />
        </button>
        <div
          className="absolute bottom-0 inset-x-4 h-px"
          style={{ background: 'linear-gradient(90deg, transparent, rgb(var(--color-primary-400) / 0.45), transparent)' }}
        />
      </div>

      {/* Navegación */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navGroups.map((group, gi) => (
          <div key={group.label} className={gi > 0 ? 'pt-3.5' : ''}>
            {/* Separador de sección */}
            <div className="flex items-center gap-2 px-3 mb-1.5">
              <span
                className="text-[10px] font-bold uppercase tracking-widest whitespace-nowrap"
                style={{ color: 'rgb(var(--color-primary-300) / 0.6)' }}
              >
                {group.label}
              </span>
              <div
                className="flex-1 h-px"
                style={{ background: 'linear-gradient(90deg, rgb(var(--color-primary-400) / 0.25), transparent)' }}
              />
            </div>

            <div className="space-y-0.5">
              {group.items.map(({ to, icon: Icon, label, exact, badgeKey }) => {
                const badgeVal = badgeKey ? badges[badgeKey] : null;
                return (
                  <NavLink key={to} to={to} end={exact} onClick={() => onClose?.()}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                    <Icon className="text-[18px] flex-shrink-0" />
                    <span className="flex-1">{label}</span>
                    {badgeVal && (
                      <span className="ml-auto min-w-[20px] h-5 px-1.5 flex items-center justify-center
                                       rounded-full bg-red-500 text-white text-[10px] font-bold leading-none
                                       animate-pulse">
                        {badgeVal > 99 ? '99+' : badgeVal}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div
        className="px-4 py-3.5 border-t"
        style={{ borderColor: 'rgb(var(--color-primary-400) / 0.16)' }}
      >
        {canInstall && (
          <button
            type="button"
            onClick={promptInstall}
            className="mb-2 flex items-center justify-center gap-2 w-full px-4 py-2 rounded-full
                       bg-indigo-500/25 hover:bg-indigo-500/40 border border-indigo-400/35
                       text-white text-xs font-semibold transition-all duration-150"
          >
            <MdInstallMobile className="text-sm text-indigo-200" />
            <span>Instalar App Admin</span>
          </button>
        )}
        <a
          href="/tienda"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full px-4 py-2 rounded-full
                     border border-white/20 bg-white/[0.05] hover:bg-white/[0.12]
                     text-white/85 hover:text-white text-xs font-semibold transition-all duration-150 group"
        >
          <MdStore
            className="text-sm group-hover:scale-110 transition-transform"
            style={{ color: 'rgb(var(--color-primary-300))' }}
          />
          <span>Ver tienda online</span>
          <MdOpenInNew className="text-[11px] opacity-65" />
        </a>
        <p className="text-center text-white/30 text-[10px] mt-1.5">v1.0.0</p>
      </div>
    </aside>
    </>
  );
}
