import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { injectAdminPwaMeta, registerAdminServiceWorker, removeAdminPwaMeta } from '../../utils/pwaAdmin';
import toast from 'react-hot-toast';
import {
  MdStore, MdEmail, MdLock, MdVisibility, MdVisibilityOff,
  MdInventory2, MdShoppingCart, MdBarChart, MdLogin,
} from 'react-icons/md';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  useEffect(() => {
    injectAdminPwaMeta();
    registerAdminServiceWorker();
    return () => removeAdminPwaMeta();
  }, []);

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
    <div
      className="relative min-h-screen w-full overflow-hidden flex flex-col lg:flex-row"
      style={{
        background:
          'linear-gradient(135deg, rgb(var(--color-primary-950)) 0%, rgb(var(--color-primary-900)) 52%, rgb(var(--color-primary-950)) 100%)',
      }}
    >
      {/* Fondo izquierdo claro con curva S orgánica (adaptado al color global) */}
      <div className="hidden lg:block absolute inset-0 pointer-events-none select-none overflow-hidden">
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          className="w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="leftLightGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="70%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#f8fafc" />
            </linearGradient>
            <linearGradient id="waveRibbonGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--color-primary-300))" />
              <stop offset="45%" stopColor="rgb(var(--color-primary-500))" />
              <stop offset="100%" stopColor="rgb(var(--color-primary-700))" />
            </linearGradient>
            <linearGradient id="bottomWaveGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgb(var(--color-primary-700))" />
              <stop offset="55%" stopColor="rgb(var(--color-primary-500))" />
              <stop offset="100%" stopColor="rgb(var(--color-primary-300))" stopOpacity="0.18" />
            </linearGradient>
            <filter id="themeGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="14" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Zona clara izquierda hasta la curva S */}
          <path
            d="M 0 0 L 755 0 C 675 235, 765 565, 675 900 L 0 900 Z"
            fill="url(#leftLightGrad)"
          />

          {/* Cinta luminosa separadora en tono del tema */}
          <path
            d="M 755 0 C 675 235, 765 565, 675 900 L 708 900 C 792 565, 704 235, 782 0 Z"
            fill="url(#waveRibbonGrad)"
            filter="url(#themeGlow)"
            opacity="0.92"
          />

          {/* Ola inferior izquierda */}
          <path
            d="M 0 790 C 180 865, 430 895, 700 840 L 688 900 L 0 900 Z"
            fill="url(#bottomWaveGrad)"
            opacity="0.9"
          />
        </svg>

        {/* Patrón de puntos arriba a la izquierda */}
        <div
          className="absolute top-0 left-0 w-60 h-44 opacity-50"
          style={{
            backgroundImage: 'radial-gradient(rgb(var(--color-primary-500) / 0.28) 2px, transparent 2px)',
            backgroundSize: '18px 18px',
          }}
        />
      </div>

      {/* Glow ambiental derecho */}
      <div
        className="pointer-events-none absolute -bottom-24 -right-24 w-[420px] h-[420px] rounded-full blur-3xl opacity-30"
        style={{ background: 'radial-gradient(circle, rgb(var(--color-primary-500)) 0%, transparent 70%)' }}
      />

      {/* ── Columna Izquierda: Branding ── */}
      <div className="hidden lg:flex lg:w-[49%] relative z-10 items-center justify-center p-12">
        <div className="text-center max-w-[390px]">
          <div
            className="w-[78px] h-[78px] rounded-[20px] flex items-center justify-center mx-auto mb-6"
            style={{
              background: 'linear-gradient(145deg, rgb(var(--color-primary-500)) 0%, rgb(var(--color-primary-700)) 100%)',
              boxShadow: '0 16px 34px -6px rgb(var(--color-primary-500) / 0.5)',
            }}
          >
            <MdStore className="text-[44px] text-white" />
          </div>

          <h2 className="text-[36px] font-extrabold tracking-tight leading-none text-slate-900">
            TiendaOnline{' '}
            <span className="italic" style={{ color: 'rgb(var(--color-primary-500))' }}>
              CRM
            </span>
          </h2>

          <div
            className="w-16 h-[3px] rounded-full mx-auto mt-3 mb-5"
            style={{ backgroundColor: 'rgb(var(--color-primary-500))' }}
          />

          <p className="text-slate-600 text-[15px] leading-[1.6] font-normal max-w-[340px] mx-auto">
            Gestiona tu inventario, ventas y clientes desde un solo lugar. Moderno, rápido y flexible para cualquier tipo de producto.
          </p>

          <div className="mt-8 grid grid-cols-3 gap-3.5">
            {[
              { Icon: MdInventory2, label: 'Inventario' },
              { Icon: MdShoppingCart, label: 'Ventas' },
              { Icon: MdBarChart, label: 'Reportes' },
            ].map(({ Icon, label }) => (
              <div
                key={label}
                className="bg-white/95 rounded-[16px] px-3 py-4 border border-white flex flex-col items-center justify-center"
                style={{ boxShadow: '0 10px 28px rgba(15, 23, 42, 0.08)' }}
              >
                <Icon className="text-[28px] mb-2" style={{ color: 'rgb(var(--color-primary-600))' }} />
                <p className="text-[13px] text-slate-900 font-bold">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Columna Derecha: Tarjeta Glassmorphism ── */}
      <div className="flex-1 relative z-10 flex items-center justify-center px-5 py-14 sm:p-8">
        <div className="relative w-full max-w-[430px] mt-6 lg:mt-0">
          {/* Candado flotante superior */}
          <div
            className="absolute -top-8 left-1/2 -translate-x-1/2 w-16 h-16 rounded-full flex items-center justify-center z-20"
            style={{
              background: 'linear-gradient(145deg, rgb(var(--color-primary-500)) 0%, rgb(var(--color-primary-800)) 100%)',
              border: '1.5px solid rgb(var(--color-primary-300) / 0.75)',
              boxShadow: '0 0 26px rgb(var(--color-primary-500) / 0.65), inset 0 1px 2px rgba(255,255,255,0.4)',
            }}
          >
            <MdLock className="text-[28px] text-white" />
          </div>

          {/* Tarjeta principal */}
          <div
            className="rounded-[24px] px-7 sm:px-9 pt-12 pb-7 backdrop-blur-xl"
            style={{
              background: 'linear-gradient(180deg, rgb(var(--color-primary-900) / 0.78) 0%, rgb(var(--color-primary-950) / 0.92) 100%)',
              border: '1px solid rgb(var(--color-primary-400) / 0.48)',
              boxShadow:
                '0 24px 60px rgba(0, 0, 0, 0.55), 0 0 32px rgb(var(--color-primary-500) / 0.24), inset 0 1px 0 rgb(var(--color-primary-200) / 0.25)',
            }}
          >
            <div className="text-center mb-6">
              <h1 className="text-[30px] font-extrabold text-white tracking-tight leading-tight">
                Iniciar{' '}
                <span style={{ color: 'rgb(var(--color-primary-400))' }}>
                  Sesión
                </span>
              </h1>
              <p className="text-slate-300 text-[13px] mt-1">
                Ingresa tus credenciales para continuar
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="flex items-center gap-2 text-white text-[13px] font-semibold mb-1.5">
                  <MdEmail className="text-[15px]" style={{ color: 'rgb(var(--color-primary-400))' }} />
                  <span>Correo electrónico</span>
                </label>
                <div className="relative">
                  <MdEmail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/85 text-lg pointer-events-none" />
                  <input
                    type="email"
                    className="w-full rounded-full bg-black/25 border border-white/25 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/30 focus:outline-none text-white placeholder:text-slate-400 text-sm py-2.5 pl-10 pr-4 transition"
                    placeholder="admin@tiendaonline.com"
                    value={form.email}
                    onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 text-white text-[13px] font-semibold mb-1.5">
                  <MdLock className="text-[15px]" style={{ color: 'rgb(var(--color-primary-400))' }} />
                  <span>Contraseña</span>
                </label>
                <div className="relative">
                  <MdLock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/85 text-lg pointer-events-none" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    className="w-full rounded-full bg-black/25 border border-white/25 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/30 focus:outline-none text-white placeholder:text-slate-400 text-sm py-2.5 pl-10 pr-10 transition"
                    placeholder="••••••••"
                    value={form.password}
                    onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(p => !p)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/75 hover:text-white transition"
                  >
                    {showPass ? <MdVisibilityOff className="text-lg" /> : <MdVisibility className="text-lg" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full py-3 mt-2 text-white font-bold text-[15px] flex items-center justify-center gap-2 transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
                style={{
                  background:
                    'linear-gradient(90deg, rgb(var(--color-primary-600)) 0%, rgb(var(--color-primary-500)) 50%, rgb(var(--color-primary-700)) 100%)',
                  boxShadow: '0 8px 24px rgb(var(--color-primary-500) / 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.35)',
                }}
              >
                <MdLogin className="text-xl" />
                <span>{loading ? 'Ingresando...' : 'Ingresar al Sistema'}</span>
              </button>

              {/* Divisor y enlace a la tienda */}
              <div className="pt-2 text-center space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-white/15" />
                  <span className="text-[11.5px] text-slate-300">¿Buscas la tienda?</span>
                  <div className="flex-1 h-px bg-white/15" />
                </div>

                <Link
                  to="/tienda"
                  className="inline-flex items-center justify-center gap-2 px-6 py-2 rounded-full border border-white/55 bg-black/20 hover:bg-white/10 text-white text-[13px] font-semibold transition-colors"
                >
                  <MdStore className="text-base" />
                  <span>Ir a la Tienda Online</span>
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
