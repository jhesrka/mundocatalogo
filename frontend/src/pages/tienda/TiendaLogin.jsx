import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { MdStore, MdEmail, MdLock, MdPerson, MdVisibility, MdVisibilityOff } from 'react-icons/md';
import toast from 'react-hot-toast';
import { useClienteAuth } from '../../context/ClienteAuthContext';
import { useStoreConfig } from '../../context/ThemeContext';
import { ButtonSpinner } from '../../components/ui/StoreLoaders';
import StoreLogo from '../../components/ui/StoreLogo';

export default function TiendaLogin() {
  const { login, registro } = useClienteAuth();
  const { storeConfig, colorPrimario } = useStoreConfig();
  const navigate            = useNavigate();
  const [tab, setTab]       = useState('login'); // 'login' | 'registro'
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm,   setRegForm]   = useState({ nombres: '', apellidos: '', email: '', password: '', telefono: '' });

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginForm.email || !loginForm.password) { toast.error('Completa todos los campos'); return; }
    setLoading(true);
    try {
      await login(loginForm.email, loginForm.password);
      toast.success('¡Bienvenido!');
      navigate('/tienda/mi-cuenta');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Credenciales inválidas');
    } finally { setLoading(false); }
  };

  const handleRegistro = async (e) => {
    e.preventDefault();
    if (!regForm.nombres || !regForm.email || !regForm.password) {
      toast.error('Completa los campos obligatorios'); return;
    }
    if (regForm.password.length < 6) { toast.error('La contraseña debe tener al menos 6 caracteres'); return; }
    setLoading(true);
    try {
      await registro(regForm);
      toast.success('¡Cuenta creada! Bienvenido/a 🎉');
      navigate('/tienda/mi-cuenta');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al registrarse');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8 flex flex-col items-center">
          <StoreLogo
            logo={storeConfig?.tienda_logo}
            nombre={storeConfig?.tienda_nombre || 'TiendaOnline'}
            modo={storeConfig?.tienda_logo_modo || 'auto'}
            fondo="transparente"
            variant="login"
            accent={colorPrimario || '#059669'}
            className="justify-center"
          />
          <p className="text-gray-500 text-sm mt-2">Tu cuenta de compras</p>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-2xl shadow-sm p-1 flex mb-6">
          {[{ id: 'login', label: 'Iniciar sesión' }, { id: 'registro', label: 'Crear cuenta' }].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition ${tab === t.id ? 'bg-indigo-600 text-white shadow' : 'text-gray-500 hover:text-indigo-600'}`}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-5 sm:p-8">
          {tab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                <div className="relative">
                  <MdEmail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xl" />
                  <input type="email" required
                    value={loginForm.email} onChange={e => setLoginForm(f => ({ ...f, email: e.target.value }))}
                    placeholder="tu@correo.com"
                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 transition" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Contraseña</label>
                <div className="relative">
                  <MdLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xl" />
                  <input type={showPwd ? 'text' : 'password'} required
                    value={loginForm.password} onChange={e => setLoginForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 transition" />
                  <button type="button" onClick={() => setShowPwd(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPwd ? <MdVisibilityOff /> : <MdVisibility />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold hover:bg-indigo-700 transition disabled:opacity-60 flex items-center justify-center gap-2 shadow-lg mt-2">
                {loading ? <><ButtonSpinner className="w-5 h-5" /><span>Ingresando...</span></> : 'Iniciar sesión'}
              </button>
              <p className="text-center text-sm text-gray-500 mt-3">
                ¿No tienes cuenta?{' '}
                <button type="button" onClick={() => setTab('registro')} className="text-indigo-600 font-medium hover:underline">
                  Regístrate gratis
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegistro} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Nombres *</label>
                  <div className="relative">
                    <MdPerson className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input type="text" required value={regForm.nombres}
                      onChange={e => setRegForm(f => ({ ...f, nombres: e.target.value }))}
                      placeholder="Tu nombre"
                      className="w-full pl-9 pr-3 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 transition" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Apellidos</label>
                  <input type="text" value={regForm.apellidos}
                    onChange={e => setRegForm(f => ({ ...f, apellidos: e.target.value }))}
                    placeholder="Apellidos"
                    className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 transition" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Email *</label>
                <div className="relative">
                  <MdEmail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xl" />
                  <input type="email" required value={regForm.email}
                    onChange={e => setRegForm(f => ({ ...f, email: e.target.value }))}
                    placeholder="tu@correo.com"
                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 transition" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Teléfono</label>
                <input type="tel" value={regForm.telefono}
                  onChange={e => setRegForm(f => ({ ...f, telefono: e.target.value }))}
                  placeholder="+51 999 000 111"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 transition" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Contraseña *</label>
                <div className="relative">
                  <MdLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xl" />
                  <input type={showPwd ? 'text' : 'password'} required
                    value={regForm.password}
                    onChange={e => setRegForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full pl-10 pr-10 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 transition" />
                  <button type="button" onClick={() => setShowPwd(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPwd ? <MdVisibilityOff /> : <MdVisibility />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold hover:bg-indigo-700 transition disabled:opacity-60 flex items-center justify-center gap-2 shadow-lg mt-2">
                {loading ? <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Crear cuenta gratis'}
              </button>
              <p className="text-center text-sm text-gray-500 mt-3">
                ¿Ya tienes cuenta?{' '}
                <button type="button" onClick={() => setTab('login')} className="text-indigo-600 font-medium hover:underline">
                  Inicia sesión
                </button>
              </p>
            </form>
          )}
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          También puedes{' '}
          <Link to="/tienda/checkout" className="text-indigo-500 hover:underline">comprar como invitado</Link>
          {' '}sin registrarte.
        </p>

        {/* Acceso Panel Administrador */}
        <div className="mt-6 pt-5 border-t border-gray-200 text-center">
          <p className="text-xs text-gray-400 mb-2">¿Eres administrador?</p>
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-indigo-200
                       bg-indigo-50 text-indigo-700 text-sm font-semibold hover:bg-indigo-100
                       transition-colors shadow-sm">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2a5 5 0 1 1 0 10A5 5 0 0 1 12 2zm0 12c5.33 0 8 2.67 8 4v2H4v-2c0-1.33 2.67-4 8-4z"/>
            </svg>
            Acceder al Panel Administrador
          </Link>
        </div>
      </div>
    </div>
  );
}
