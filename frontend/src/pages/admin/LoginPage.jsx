import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { MdStore, MdEmail, MdLock, MdVisibility, MdVisibilityOff } from 'react-icons/md';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('¡Bienvenido!');
      navigate('/admin');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Credenciales incorrectas');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 sidebar-gradient items-center justify-center p-12">
        <div className="text-center text-white max-w-sm">
          <div className="w-24 h-24 bg-white/20 rounded-3xl flex items-center justify-center mx-auto mb-8">
            <MdStore className="text-6xl text-white" />
          </div>
          <h2 className="text-4xl font-bold mb-4">TiendaOnline CRM</h2>
          <p className="text-indigo-200 text-lg leading-relaxed">
            Gestiona tu inventario, ventas y clientes desde un solo lugar.
            Moderno, rápido y flexible para cualquier tipo de producto.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-4 text-center">
            {[['📦', 'Inventario'], ['🛒', 'Ventas'], ['📊', 'Reportes']].map(([icon, label]) => (
              <div key={label} className="bg-white/10 rounded-2xl p-4">
                <div className="text-3xl mb-2">{icon}</div>
                <p className="text-sm text-indigo-200 font-medium">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 bg-slate-50">
        <div className="w-full max-w-md">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold text-slate-900">Iniciar Sesión</h1>
            <p className="text-slate-500 mt-2">Ingresa tus credenciales para continuar</p>
          </div>

          <form onSubmit={handleSubmit} className="card space-y-5">
            <div>
              <label className="label">Correo electrónico</label>
              <div className="relative">
                <MdEmail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
                <input
                  type="email"
                  className="input pl-10"
                  placeholder="admin@tiendaonline.com"
                  value={form.email}
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div>
              <label className="label">Contraseña</label>
              <div className="relative">
                <MdLock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
                <input
                  type={showPass ? 'text' : 'password'}
                  className="input pl-10 pr-10"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPass ? <MdVisibilityOff /> : <MdVisibility />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center py-3 text-base mt-2"
            >
              {loading ? 'Ingresando...' : 'Ingresar al Sistema'}
            </button>

            <p className="text-center text-xs text-slate-400">
              Usuario por defecto: admin@tiendaonline.com
            </p>

            {/* Enlace a la tienda */}
            <div className="pt-4 border-t border-slate-700 text-center">
              <p className="text-xs text-slate-500 mb-2">¿Buscas la tienda?</p>
              <Link
                to="/tienda"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-600
                           text-slate-300 text-sm font-medium hover:bg-slate-700 transition-colors">
                <MdStore className="text-base" />
                Ir a la Tienda Online
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
