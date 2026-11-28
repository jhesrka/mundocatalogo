import { NavLink } from 'react-router-dom';
import {
  MdDashboard, MdInventory, MdCategory, MdShoppingCart,
  MdPeople, MdBarChart, MdLocalOffer, MdStore,
  MdLocalShipping, MdShoppingBag, MdSettings, MdBrandingWatermark,
  MdTune, MdAdminPanelSettings, MdConfirmationNumber, MdOpenInNew,
  MdStar,
} from 'react-icons/md';
import { useStockAlert } from '../../context/StockAlertContext';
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
      { to: '/admin/pedidos',    icon: MdShoppingCart, label: 'Ventas' },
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

export default function Sidebar() {
  const { count: stockBajoCount } = useStockAlert();
  const { storeConfig } = useStoreConfig();

  /* Mapa de badges dinámicos por badgeKey */
  const badges = {
    stockBajo: stockBajoCount > 0 ? stockBajoCount : null,
  };

  return (
    <aside className="sidebar-gradient sidebar-scroll w-64 flex-shrink-0 flex flex-col h-full overflow-y-auto">

      {/* Logo */}
      <div className="px-5 py-4 border-b border-white/10">
        <StoreLogo
          logo={storeConfig?.tienda_logo}
          nombre={storeConfig?.tienda_nombre || 'TiendaOnline'}
          subtitulo="Panel Administrativo"
          modo={storeConfig?.tienda_logo_modo || 'auto'}
          fondo={storeConfig?.tienda_logo_fondo || 'auto'}
          variant="sidebar"
        />
      </div>

      {/* Navegación */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navGroups.map((group, gi) => (
          <div key={group.label} className={gi > 0 ? 'pt-3' : ''}>
            {/* Separador de sección */}
            <div className="flex items-center gap-2 px-3 mb-1">
              <span className="text-white/35 text-[10px] font-bold uppercase tracking-widest whitespace-nowrap">
                {group.label}
              </span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            <div className="space-y-0.5">
              {group.items.map(({ to, icon: Icon, label, exact, badgeKey }) => {
                const badgeVal = badgeKey ? badges[badgeKey] : null;
                return (
                  <NavLink key={to} to={to} end={exact}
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
      <div className="px-4 py-3 border-t border-white/10">
        <a href="/tienda" target="_blank" rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 w-full px-3 py-2 rounded-lg
                     text-white/60 hover:text-white hover:bg-white/10
                     text-xs font-medium transition-all duration-150 group">
          <MdStore className="text-sm group-hover:scale-110 transition-transform" />
          <span>Ver tienda online</span>
          <MdOpenInNew className="text-[10px] opacity-60" />
        </a>
        <p className="text-center text-white/25 text-[10px] mt-1">v1.0.0</p>
      </div>
    </aside>
  );
}
