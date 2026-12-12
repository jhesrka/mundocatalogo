import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth }         from './context/AuthContext';
import { ClienteAuthProvider }           from './context/ClienteAuthContext';
import { CartProvider }                  from './context/CartContext';
import { CartModalProvider }             from './context/CartModalContext';
import { StockAlertProvider }            from './context/StockAlertContext';
import { OrderAlertProvider }            from './context/OrderAlertContext';
import { ThemeProvider }                 from './context/ThemeContext';

// ─── Admin layout & páginas ───────────────────────────────
import AdminLayout       from './components/layout/Layout';
import DashboardPage     from './pages/admin/DashboardPage';
import ProductosPage     from './pages/admin/ProductosPage';
import ProductoForm      from './pages/admin/ProductoForm';
import CategoriasPage    from './pages/admin/CategoriasPage';
import InventarioPage    from './pages/admin/InventarioPage';
import PedidosPage       from './pages/admin/PedidosPage';
import PedidoForm        from './pages/admin/PedidoForm';
import ClientesPage      from './pages/admin/ClientesPage';
import ReportesPage      from './pages/admin/ReportesPage';
import ProveedoresPage   from './pages/admin/ProveedoresPage';
import ComprasPage       from './pages/admin/ComprasPage';
import ConfiguracionPage from './pages/admin/ConfiguracionPage';
import MarcasPage        from './pages/admin/MarcasPage';
import UsuariosPage      from './pages/admin/UsuariosPage';
import AtributosPage     from './pages/admin/AtributosPage';
import CuponesPage       from './pages/admin/CuponesPage';
import ValoracionesPage  from './pages/admin/ValoracionesPage';
import AdminLoginPage    from './pages/admin/LoginPage';

// ─── Tienda pública layout & páginas ─────────────────────
import TiendaLayout      from './components/tienda/TiendaLayout';
import TiendaHome        from './pages/tienda/TiendaHome';
import TiendaCatalogo    from './pages/tienda/TiendaCatalogo';
import TiendaProducto    from './pages/tienda/TiendaProducto';
import TiendaCarrito     from './pages/tienda/TiendaCarrito';
import TiendaCheckout    from './pages/tienda/TiendaCheckout';
import TiendaConfirmacion from './pages/tienda/TiendaConfirmacion';
import TiendaLogin       from './pages/tienda/TiendaLogin';
import TiendaMiCuenta    from './pages/tienda/TiendaMiCuenta';

// ─── Guards ───────────────────────────────────────────────
const AdminPrivate = ({ children }) => {
  const { usuario } = useAuth();
  return usuario ? children : <Navigate to="/admin/login" replace />;
};

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ClienteAuthProvider>
        <CartProvider>
          <CartModalProvider>
            <BrowserRouter>
            <Toaster
              position="bottom-right"
              toastOptions={{
                duration: 3000,
                style: { background: '#1e293b', color: '#f8fafc', borderRadius: '12px', fontSize: '14px' },
                success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
                error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
              }}
            />
            <Routes>
              {/* ── Raíz → tienda ── */}
              <Route path="/" element={<Navigate to="/tienda" replace />} />

              {/* ══════════════════════════════════════════
                  TIENDA PÚBLICA
              ══════════════════════════════════════════ */}
              <Route path="/tienda" element={<TiendaLayout />}>
                <Route index                       element={<TiendaHome />} />
                <Route path="catalogo"             element={<TiendaCatalogo />} />
                <Route path="catalogo/:categoriaSlug" element={<TiendaCatalogo />} />
                <Route path="producto/:slug"       element={<TiendaProducto />} />
                <Route path="carrito"              element={<Navigate to="/tienda/checkout" replace />} />
                <Route path="checkout"             element={<TiendaCheckout />} />
                <Route path="confirmacion/:numero" element={<TiendaConfirmacion />} />
                <Route path="login"                element={<TiendaLogin />} />
                <Route path="mi-cuenta"            element={<TiendaMiCuenta />} />
              </Route>

              {/* ══════════════════════════════════════════
                  ADMIN PANEL
              ══════════════════════════════════════════ */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route
                path="/admin"
                element={
                  <AdminPrivate>
                    <StockAlertProvider>
                      <OrderAlertProvider>
                        <AdminLayout />
                      </OrderAlertProvider>
                    </StockAlertProvider>
                  </AdminPrivate>
                }
              >
                <Route index                          element={<DashboardPage />} />
                <Route path="productos"               element={<ProductosPage />} />
                <Route path="productos/nuevo"         element={<ProductoForm />} />
                <Route path="productos/:id/editar"    element={<ProductoForm />} />
                <Route path="categorias"              element={<CategoriasPage />} />
                <Route path="marcas"                  element={<MarcasPage />} />
                <Route path="inventario"              element={<InventarioPage />} />
                <Route path="pedidos"                 element={<PedidosPage />} />
                <Route path="pedidos/nuevo"           element={<PedidoForm />} />
                <Route path="clientes"                element={<ClientesPage />} />
                <Route path="reportes"                element={<ReportesPage />} />
                <Route path="proveedores"             element={<ProveedoresPage />} />
                <Route path="compras"                 element={<ComprasPage />} />
                <Route path="cupones"                 element={<CuponesPage />} />
                <Route path="valoraciones"            element={<ValoracionesPage />} />
                <Route path="atributos"               element={<AtributosPage />} />
                <Route path="usuarios"                element={<UsuariosPage />} />
                <Route path="configuracion"           element={<ConfiguracionPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/tienda" replace />} />
            </Routes>
            </BrowserRouter>
          </CartModalProvider>
        </CartProvider>
      </ClienteAuthProvider>
    </AuthProvider>
    </ThemeProvider>
  );
}
