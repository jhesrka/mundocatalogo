import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { MdShoppingBag } from 'react-icons/md';
import api from '../services/api';
import { useStoreConfig } from './ThemeContext';
import {
  getCurrentPushSubscription,
  injectAdminPwaMeta,
  isIosSafari,
  isPushSupported,
  isStandaloneAdmin,
  playOrderChime,
  registerAdminServiceWorker,
  removeAdminPwaMeta,
  subscribeAdminPush,
  unsubscribeAdminPush,
  updateAppBadge,
} from '../utils/pwaAdmin';

const OrderAlertContext = createContext(null);

const MUTE_KEY = 'admin_order_sound_muted';

export function OrderAlertProvider({ children }) {
  const navigate = useNavigate();
  const { storeConfig, fmt } = useStoreConfig();
  const [pendingCount, setPendingCount] = useState(0);
  const [latestPending, setLatestPending] = useState([]);
  const [soundMuted, setSoundMuted] = useState(() => localStorage.getItem(MUTE_KEY) === '1');
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(() => isStandaloneAdmin());
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);

  const lastMaxIdRef = useRef(null);
  const mutedRef = useRef(soundMuted);
  mutedRef.current = soundMuted;

  const toggleSound = useCallback(() => {
    setSoundMuted((prev) => {
      const next = !prev;
      try { localStorage.setItem(MUTE_KEY, next ? '1' : '0'); } catch {}
      return next;
    });
  }, []);

  // Registrar manifest exclusivo /admin y Service Worker
  useEffect(() => {
    injectAdminPwaMeta(storeConfig?.tienda_nombre || 'TiendaOnline');
    registerAdminServiceWorker();

    if (isPushSupported()) {
      getCurrentPushSubscription()
        .then((sub) => setPushSubscribed(Boolean(sub)))
        .catch(() => {});
    }

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      setIsStandalone(true);
      toast.success('App Admin instalada correctamente');
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      removeAdminPwaMeta();
    };
  }, [storeConfig?.tienda_nombre]);

  const promptInstall = useCallback(async () => {
    if (!installPrompt) return false;
    installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice?.outcome === 'accepted') {
      setInstallPrompt(null);
      return true;
    }
    return false;
  }, [installPrompt]);

  const enablePush = useCallback(async () => {
    setPushLoading(true);
    try {
      await subscribeAdminPush();
      setPushSubscribed(true);
      toast.success('Notificaciones de pedidos activadas en este dispositivo');
      return true;
    } catch (err) {
      toast.error(err?.message || 'No se pudo activar las notificaciones');
      return false;
    } finally {
      setPushLoading(false);
    }
  }, []);

  const disablePush = useCallback(async () => {
    setPushLoading(true);
    try {
      await unsubscribeAdminPush();
      setPushSubscribed(false);
      toast.success('Notificaciones desactivadas en este dispositivo');
      return true;
    } catch {
      toast.error('No se pudo desactivar las notificaciones');
      return false;
    } finally {
      setPushLoading(false);
    }
  }, []);

  const sendTestPush = useCallback(async () => {
    setPushLoading(true);
    try {
      const res = await api.post('/pwa/test-push');
      toast.success(res.data?.message || 'Notificación de prueba enviada');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Activa primero las notificaciones');
    } finally {
      setPushLoading(false);
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    try {
      const { data } = await api.get('/pedidos', { params: { estado: 'pendiente', limit: 5 } });
      const rows = data?.data || [];
      const total = Number(data?.pagination?.total ?? rows.length ?? 0);

      setPendingCount(total);
      setLatestPending(rows);
      updateAppBadge(total);

      const maxId = rows.reduce((acc, r) => Math.max(acc, Number(r.id || 0)), 0);
      if (lastMaxIdRef.current !== null && maxId > lastMaxIdRef.current) {
        const newest = rows.find((r) => Number(r.id) === maxId);
        if (!mutedRef.current) {
          playOrderChime();
        }
        toast.custom(
          (t) => (
            <div className="bg-slate-900 text-white rounded-2xl shadow-2xl border border-white/15 px-4 py-3 flex items-center gap-3 max-w-sm">
              <span className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center flex-shrink-0">
                <MdShoppingBag className="text-xl text-white" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-indigo-300">
                  Nuevo pedido recibido
                </p>
                <p className="text-sm font-semibold truncate">
                  {newest ? `#${newest.numero} · ${fmt(newest.total)}` : 'Tienes un nuevo pedido'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  toast.dismiss(t.id);
                  navigate('/admin/pedidos');
                }}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold flex-shrink-0"
              >
                Ver
              </button>
            </div>
          ),
          { duration: 7000 }
        );
      }

      if (lastMaxIdRef.current === null || maxId > lastMaxIdRef.current) {
        lastMaxIdRef.current = maxId;
      }
    } catch {
      // Silencioso en polling
    }
  }, [fmt, navigate]);

  useEffect(() => {
    refreshOrders();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshOrders();
      }
    }, 15000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') refreshOrders();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [refreshOrders]);

  return (
    <OrderAlertContext.Provider
      value={{
        pendingCount,
        latestPending,
        refreshOrders,
        soundMuted,
        toggleSound,
        canInstall: Boolean(installPrompt) && !isStandalone,
        isStandalone,
        isIos: isIosSafari(),
        promptInstall,
        pushSupported: isPushSupported(),
        pushSubscribed,
        pushLoading,
        enablePush,
        disablePush,
        sendTestPush,
      }}
    >
      {children}
    </OrderAlertContext.Provider>
  );
}

export const useOrderAlert = () => useContext(OrderAlertContext);
