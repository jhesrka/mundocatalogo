import {
  FaInstagram, FaFacebookF, FaTiktok, FaWhatsapp,
  FaYoutube, FaLinkedinIn, FaGlobe,
} from 'react-icons/fa';
import { FaXTwitter } from 'react-icons/fa6';

export const REDES_CATALOG = {
  instagram: { id: 'instagram', label: 'Instagram',   Icon: FaInstagram,  placeholder: 'https://instagram.com/tu_tienda' },
  facebook:  { id: 'facebook',  label: 'Facebook',    Icon: FaFacebookF,  placeholder: 'https://facebook.com/tu_tienda' },
  tiktok:    { id: 'tiktok',    label: 'TikTok',      Icon: FaTiktok,     placeholder: 'https://tiktok.com/@tu_tienda' },
  whatsapp:  { id: 'whatsapp',  label: 'WhatsApp',    Icon: FaWhatsapp,   placeholder: 'https://wa.me/593999999999' },
  youtube:   { id: 'youtube',   label: 'YouTube',     Icon: FaYoutube,    placeholder: 'https://youtube.com/@tu_canal' },
  x:         { id: 'x',         label: 'X / Twitter', Icon: FaXTwitter,   placeholder: 'https://x.com/tu_tienda' },
  linkedin:  { id: 'linkedin',  label: 'LinkedIn',    Icon: FaLinkedinIn, placeholder: 'https://linkedin.com/company/tu_tienda' },
  web:       { id: 'web',       label: 'Sitio Web',   Icon: FaGlobe,      placeholder: 'https://tu_sitio.com' },
};

export function parseRedesSociales(raw) {
  try {
    const arr = Array.isArray(raw) ? raw : JSON.parse(raw || '[]');
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((r) => r && typeof r === 'object')
      .map((r) => ({
        red: REDES_CATALOG[r.red] ? r.red : 'instagram',
        url: String(r.url || '').trim(),
      }));
  } catch {
    return [];
  }
}
