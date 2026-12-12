import api from '../services/api';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isStandaloneAdmin() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

export function isIosSafari() {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return isIOS && isSafari;
}

export function injectAdminPwaMeta(storeName = 'TiendaOnline') {
  if (typeof document === 'undefined') return;

  let manifestLink = document.querySelector('link[rel="manifest"]');
  if (!manifestLink) {
    manifestLink = document.createElement('link');
    manifestLink.rel = 'manifest';
    manifestLink.id = 'admin-pwa-manifest';
    document.head.appendChild(manifestLink);
  }
  manifestLink.href = '/api/pwa/admin-manifest.json';

  const ensureMeta = (name, content) => {
    let el = document.querySelector(`meta[name="${name}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.name = name;
      el.dataset.adminPwa = '1';
      document.head.appendChild(el);
    }
    el.content = content;
  };

  ensureMeta('apple-mobile-web-app-capable', 'yes');
  ensureMeta('apple-mobile-web-app-status-bar-style', 'black-translucent');
  ensureMeta('apple-mobile-web-app-title', `${storeName} Admin`);
  ensureMeta('mobile-web-app-capable', 'yes');
}

export function removeAdminPwaMeta() {
  if (typeof document === 'undefined') return;
  document.getElementById('admin-pwa-manifest')?.remove();
  document.querySelectorAll('meta[data-admin-pwa="1"]').forEach((el) => el.remove());
}

export async function registerAdminServiceWorker() {
  if (!('serviceWorker' in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.register('/sw-admin.js', { scope: '/admin' });
    return reg;
  } catch (err) {
    console.warn('No se pudo registrar sw-admin.js:', err?.message);
    return null;
  }
}

export function isPushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function getCurrentPushSubscription() {
  if (!isPushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration('/admin');
  if (!reg) return null;
  return reg.pushManager.getSubscription();
}

export async function subscribeAdminPush() {
  if (!isPushSupported()) {
    throw new Error('Este navegador no soporta notificaciones Push');
  }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Permiso de notificaciones denegado por el navegador');
  }

  let reg = await navigator.serviceWorker.getRegistration('/admin');
  if (!reg) {
    reg = await registerAdminServiceWorker();
  }
  if (!reg) {
    throw new Error('No se pudo inicializar el Service Worker');
  }
  await navigator.serviceWorker.ready;

  const { data: keyRes } = await api.get('/pwa/vapid-public-key');
  const publicKey = keyRes?.data?.publicKey;
  if (!publicKey) {
    throw new Error('No se obtuvo la clave pública VAPID');
  }

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }

  await api.post('/pwa/subscribe', { subscription: sub.toJSON() });
  return sub;
}

export async function unsubscribeAdminPush() {
  const sub = await getCurrentPushSubscription();
  if (!sub) return false;
  const endpoint = sub.endpoint;
  await sub.unsubscribe();
  await api.post('/pwa/unsubscribe', { endpoint });
  return true;
}

export function playOrderChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [
      { freq: 880, start: 0, dur: 0.14 },
      { freq: 1174.66, start: 0.14, dur: 0.24 },
    ];
    notes.forEach(({ freq, start, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.22, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    });
    setTimeout(() => ctx.close().catch(() => {}), 800);
  } catch {
    // Ignorar si el navegador bloquea audio sin interacción previa
  }
}

export function updateAppBadge(count) {
  try {
    if (typeof navigator === 'undefined') return;
    if (count > 0 && navigator.setAppBadge) {
      navigator.setAppBadge(count).catch(() => {});
    } else if (navigator.clearAppBadge) {
      navigator.clearAppBadge().catch(() => {});
    }
  } catch {}
}
