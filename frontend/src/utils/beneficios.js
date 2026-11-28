import {
  MdLocalShipping, MdSecurity, MdLoop, MdHeadsetMic,
  MdVerified, MdLocalOffer, MdSchedule, MdStar,
} from 'react-icons/md';

export const BENEFICIO_ICONS = {
  shipping: { id: 'shipping', label: 'Envío',       Icon: MdLocalShipping },
  security: { id: 'security', label: 'Seguridad',   Icon: MdSecurity },
  loop:     { id: 'loop',     label: 'Devolución',  Icon: MdLoop },
  support:  { id: 'support',  label: 'Soporte',     Icon: MdHeadsetMic },
  verified: { id: 'verified', label: 'Garantía',    Icon: MdVerified },
  offer:    { id: 'offer',    label: 'Ofertas',     Icon: MdLocalOffer },
  schedule: { id: 'schedule', label: 'Horario',     Icon: MdSchedule },
  star:     { id: 'star',     label: 'Calidad',     Icon: MdStar },
};

export const BENEFICIO_COLORS = [
  { id: 'text-indigo-500',  label: 'Tema / Índigo', dot: 'bg-indigo-500',  bg: 'bg-indigo-50' },
  { id: 'text-emerald-500', label: 'Esmeralda',     dot: 'bg-emerald-500', bg: 'bg-emerald-50' },
  { id: 'text-amber-500',   label: 'Ámbar',         dot: 'bg-amber-500',   bg: 'bg-amber-50' },
  { id: 'text-blue-500',    label: 'Azul',          dot: 'bg-blue-500',    bg: 'bg-blue-50' },
  { id: 'text-rose-500',    label: 'Carmesí',       dot: 'bg-rose-500',    bg: 'bg-rose-50' },
  { id: 'text-violet-500',  label: 'Violeta',       dot: 'bg-violet-500',  bg: 'bg-violet-50' },
];

export const DEFAULT_BENEFICIOS = [
  { icon: 'shipping', label: 'Envío rápido',   sub: 'Entrega a domicilio', color: 'text-indigo-500' },
  { icon: 'security', label: 'Pago seguro',    sub: 'Múltiples métodos',   color: 'text-emerald-500' },
  { icon: 'loop',     label: 'Devoluciones',   sub: 'Hasta 7 días',        color: 'text-amber-500' },
  { icon: 'support',  label: 'Soporte 24/7',   sub: 'Siempre disponibles', color: 'text-blue-500' },
];

export function parseBeneficios(raw) {
  try {
    const arr = Array.isArray(raw) ? raw : JSON.parse(raw || 'null');
    if (Array.isArray(arr) && arr.length > 0) {
      return arr.slice(0, 8).map((b) => ({
        icon: BENEFICIO_ICONS[b?.icon] ? b.icon : 'shipping',
        label: String(b?.label || ''),
        sub: String(b?.sub || ''),
        color: String(b?.color || 'text-indigo-500'),
      }));
    }
  } catch { /* fallback */ }
  return DEFAULT_BENEFICIOS;
}
