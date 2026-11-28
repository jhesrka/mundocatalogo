/**
 * Paletas de color predefinidas y generación de escala RGB para Tailwind CSS.
 * Las variables CSS (--color-primary-*) se inyectan en :root en formato "R G B"
 * para soportar modificadores de opacidad de Tailwind (ej. bg-indigo-600/20).
 */

export const THEME_CACHE_KEY = 'tienda_theme_cache';

export const BUTTON_PRESETS = [
  { id: '#059669', nombre: 'Esmeralda',       hex: '#059669' },
  { id: '#18181b', nombre: 'Negro Elegante',  hex: '#18181b' },
  { id: '#ea580c', nombre: 'Terracota',       hex: '#ea580c' },
  { id: '#e11d48', nombre: 'Carmesí',         hex: '#e11d48' },
  { id: '#d97706', nombre: 'Ámbar Dorado',    hex: '#d97706' },
  { id: '#4f46e5', nombre: 'Índigo',          hex: '#4f46e5' },
];

export const BUTTON_STYLES = {
  redondeado: { id: 'redondeado', nombre: 'Redondeado', radiusClass: 'rounded-xl',  radiusPx: '0.75rem' },
  pildora:    { id: 'pildora',    nombre: 'Píldora',    radiusClass: 'rounded-full', radiusPx: '9999px' },
  clasico:    { id: 'clasico',    nombre: 'Clásico',    radiusClass: 'rounded-lg',   radiusPx: '0.5rem' },
};

export const PRESET_THEMES = {
  esmeralda: {
    id: 'esmeralda',
    nombre: 'Esmeralda',
    descripcion: 'Verde moderno y fresco',
    preview: '#059669',
    sidebar: ['#022c22', '#064e3b', '#065f46'],
    scale: {
      50:  '236 253 245',
      100: '209 250 229',
      200: '167 243 208',
      300: '110 231 183',
      400: '52 211 153',
      500: '16 185 129',
      600: '5 150 105',
      700: '4 120 87',
      800: '6 95 70',
      900: '6 78 59',
      950: '2 44 34',
    },
  },
  terracota: {
    id: 'terracota',
    nombre: 'Terracota',
    descripcion: 'Naranja cálido y dinámico',
    preview: '#ea580c',
    sidebar: ['#431407', '#7c2d12', '#9a3412'],
    scale: {
      50:  '255 247 237',
      100: '255 237 213',
      200: '254 215 170',
      300: '253 186 116',
      400: '251 146 60',
      500: '249 115 22',
      600: '234 88 12',
      700: '194 65 12',
      800: '154 52 18',
      900: '124 45 18',
      950: '67 20 7',
    },
  },
  carmesi: {
    id: 'carmesi',
    nombre: 'Carmesí',
    descripcion: 'Rojo vibrante para ventas',
    preview: '#e11d48',
    sidebar: ['#4c0519', '#881337', '#9f1239'],
    scale: {
      50:  '255 241 242',
      100: '255 228 230',
      200: '254 205 211',
      300: '253 164 175',
      400: '251 113 133',
      500: '244 63 94',
      600: '225 29 72',
      700: '190 18 60',
      800: '159 18 57',
      900: '136 19 55',
      950: '76 5 25',
    },
  },
  rosa: {
    id: 'rosa',
    nombre: 'Rosa Chic',
    descripcion: 'Ideal para moda y belleza',
    preview: '#db2777',
    sidebar: ['#500724', '#831843', '#9d174d'],
    scale: {
      50:  '253 242 248',
      100: '252 231 243',
      200: '251 207 232',
      300: '249 168 212',
      400: '244 114 182',
      500: '236 72 153',
      600: '219 39 119',
      700: '190 24 93',
      800: '157 23 77',
      900: '131 24 67',
      950: '80 7 36',
    },
  },
  carbon: {
    id: 'carbon',
    nombre: 'Carbón',
    descripcion: 'Minimalista oscuro elegante',
    preview: '#18181b',
    sidebar: ['#09090b', '#18181b', '#27272a'],
    scale: {
      50:  '250 250 250',
      100: '244 244 245',
      200: '228 228 231',
      300: '212 212 216',
      400: '161 161 170',
      500: '113 113 122',
      600: '63 63 70',
      700: '39 39 42',
      800: '24 24 27',
      900: '17 17 19',
      950: '9 9 11',
    },
  },
  indigo: {
    id: 'indigo',
    nombre: 'Índigo Clásico',
    descripcion: 'Azul violeta original',
    preview: '#4f46e5',
    sidebar: ['#1e1b4b', '#312e81', '#4c1d95'],
    scale: {
      50:  '238 242 255',
      100: '224 231 255',
      200: '199 210 254',
      300: '165 180 252',
      400: '129 140 248',
      500: '99 102 241',
      600: '79 70 229',
      700: '67 56 202',
      800: '55 48 163',
      900: '49 46 129',
      950: '30 27 75',
    },
  },
};

function hexToRgb(hex) {
  const clean = (hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [5, 150, 105];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function mixRgb(rgb, target, amount) {
  return rgb.map((c, i) => Math.round(c + (target[i] - c) * amount));
}

/**
 * Genera un degradado multicapa premium a partir de un color base hexadecimal.
 */
export function buildHeroGradient(baseHex = '#090d16', accentHex = '#10b981') {
  const base = hexToRgb(baseHex);
  const accent = hexToRgb(accentHex);
  const darker = mixRgb(base, [5, 8, 17], 0.65);
  const mid = mixRgb(base, [9, 13, 22], 0.25);
  const glow = mixRgb(base, [255, 255, 255], 0.28);

  return `radial-gradient(circle at 80% 32%, rgba(${glow.join(',')}, 0.32) 0%, transparent 52%), radial-gradient(circle at 14% 85%, rgba(${accent.join(',')}, 0.22) 0%, transparent 48%), linear-gradient(125deg, rgba(255,255,255,0.06) 0%, transparent 42%, rgba(0,0,0,0.28) 100%), linear-gradient(135deg, rgb(${darker.join(',')}) 0%, rgb(${mid.join(',')}) 50%, rgb(${base.join(',')}) 100%)`;
}

function rgbStr(rgb) {
  return `${rgb[0]} ${rgb[1]} ${rgb[2]}`;
}

function rgbToHex(rgb) {
  return '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('');
}

/**
 * Genera una escala completa 50..950 y gradiente de sidebar a partir de un HEX.
 */
export function buildCustomPalette(hex) {
  const base = hexToRgb(hex);
  const white = [255, 255, 255];
  const black = [10, 12, 16];

  const scale = {
    50:  rgbStr(mixRgb(base, white, 0.92)),
    100: rgbStr(mixRgb(base, white, 0.84)),
    200: rgbStr(mixRgb(base, white, 0.68)),
    300: rgbStr(mixRgb(base, white, 0.48)),
    400: rgbStr(mixRgb(base, white, 0.24)),
    500: rgbStr(mixRgb(base, white, 0.08)),
    600: rgbStr(base),
    700: rgbStr(mixRgb(base, black, 0.16)),
    800: rgbStr(mixRgb(base, black, 0.32)),
    900: rgbStr(mixRgb(base, black, 0.48)),
    950: rgbStr(mixRgb(base, black, 0.66)),
  };

  const sidebar = [
    rgbToHex(mixRgb(base, black, 0.68)),
    rgbToHex(mixRgb(base, black, 0.50)),
    rgbToHex(mixRgb(base, black, 0.36)),
  ];

  return { scale, sidebar };
}

/**
 * Aplica la paleta en :root y guarda en caché local para evitar parpadeos al recargar.
 */
export function applyTheme(
  tema = 'esmeralda',
  customHex = '#059669',
  persistCache = true,
  btnHex = null,
  btnStyle = 'redondeado'
) {
  const root = document.documentElement;
  let palette;

  if (tema === 'personalizado') {
    palette = buildCustomPalette(customHex);
  } else {
    const preset = PRESET_THEMES[tema] || PRESET_THEMES.esmeralda;
    palette = { scale: preset.scale, sidebar: preset.sidebar };
  }

  Object.entries(palette.scale).forEach(([shade, value]) => {
    root.style.setProperty(`--color-primary-${shade}`, value);
  });
  root.style.setProperty('--sidebar-from', palette.sidebar[0]);
  root.style.setProperty('--sidebar-via', palette.sidebar[1]);
  root.style.setProperty('--sidebar-to', palette.sidebar[2]);

  const effectiveBtnHex = btnHex || (tema === 'personalizado' ? customHex : (PRESET_THEMES[tema]?.preview || '#059669'));
  const btnRgb = hexToRgb(effectiveBtnHex);
  const btnHoverHex = rgbToHex(mixRgb(btnRgb, [0, 0, 0], 0.16));
  const styleObj = BUTTON_STYLES[btnStyle] || BUTTON_STYLES.redondeado;
  root.style.setProperty('--btn-color', effectiveBtnHex);
  root.style.setProperty('--btn-hover', btnHoverHex);
  root.style.setProperty('--btn-radius', styleObj.radiusPx);

  if (persistCache) {
    try {
      localStorage.setItem(THEME_CACHE_KEY, JSON.stringify({
        tema,
        customHex,
        btnHex: effectiveBtnHex,
        btnStyle: styleObj.id,
      }));
    } catch { /* ignore */ }
  }
}

export function applyCachedTheme() {
  try {
    const raw = localStorage.getItem(THEME_CACHE_KEY);
    if (raw) {
      const { tema, customHex, btnHex, btnStyle } = JSON.parse(raw);
      applyTheme(tema, customHex, false, btnHex, btnStyle);
      return;
    }
  } catch { /* ignore */ }
  applyTheme('esmeralda', '#059669', false, '#059669', 'redondeado');
}
