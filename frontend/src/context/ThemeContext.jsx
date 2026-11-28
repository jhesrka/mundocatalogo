import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import tiendaApi from '../services/tiendaApi';
import { applyCachedTheme, applyTheme, BUTTON_STYLES } from '../utils/theme';
import { parseBeneficios } from '../utils/beneficios';
import { parseRedesSociales } from '../utils/redesSociales';
import { parsePoliticas } from '../utils/politicas';
import { imgUrl } from '../utils/imgUrl';

const ThemeContext = createContext(null);
const CONFIG_CACHE_KEY = 'tienda_store_config_cache';

const DEFAULT_STORE_CONFIG = {
  tienda_nombre: 'Mi Tienda Online',
  tienda_moneda: 'USD',
  tienda_moneda_simbolo: '$',
  impuesto_nombre: 'IVA',
  impuesto_porcentaje: '15',
  tienda_tema: 'esmeralda',
  tienda_color_primario: '#059669',
  tienda_color_boton: '#059669',
  tienda_estilo_boton: 'redondeado',
  tienda_sin_stock_modo: 'agotado',
  tienda_whatsapp_activo: '0',
  tienda_whatsapp_numero: '',
  tienda_hero_bg_tipo: 'color',
  tienda_hero_bg_color: '#090d16',
  tienda_hero_bg_imagen: '',
  tienda_beneficios_activo: '1',
  tienda_beneficios: '',
  tienda_redes_sociales: '[]',
  tienda_footer_descripcion: '',
};

function readCachedConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_CACHE_KEY);
    if (raw) return { ...DEFAULT_STORE_CONFIG, ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return DEFAULT_STORE_CONFIG;
}

// Aplicar inmediatamente la caché para evitar flash de color al cargar
applyCachedTheme();

export function ThemeProvider({ children }) {
  const initial = readCachedConfig();
  const [tema, setTema] = useState(initial.tienda_tema || 'esmeralda');
  const [colorPrimario, setColorPrimario] = useState(initial.tienda_color_primario || '#059669');
  const [colorBoton, setColorBoton] = useState(initial.tienda_color_boton || '#059669');
  const [estiloBoton, setEstiloBoton] = useState(initial.tienda_estilo_boton || 'redondeado');
  const [storeConfig, setStoreConfig] = useState(initial);

  const refreshTheme = useCallback(async () => {
    try {
      const { data } = await tiendaApi.get('/config');
      const cfg = { ...DEFAULT_STORE_CONFIG, ...(data?.data || {}) };
      const t = cfg.tienda_tema || 'esmeralda';
      const c = cfg.tienda_color_primario || '#059669';
      const b = cfg.tienda_color_boton || c;
      const s = cfg.tienda_estilo_boton || 'redondeado';
      setTema(t);
      setColorPrimario(c);
      setColorBoton(b);
      setEstiloBoton(s);
      setStoreConfig(cfg);
      applyTheme(t, c, true, b, s);
      try {
        localStorage.setItem(CONFIG_CACHE_KEY, JSON.stringify(cfg));
      } catch { /* ignore */ }
    } catch {
      // Si falla la red, mantener la caché
    }
  }, []);

  useEffect(() => {
    refreshTheme();
  }, [refreshTheme]);

  // Sincronizar favicon y título de pestaña
  useEffect(() => {
    const href = storeConfig.tienda_favicon ? imgUrl(storeConfig.tienda_favicon) : '/favicon.svg';
    const ext = href.split('?')[0].split('.').pop()?.toLowerCase();
    const mime =
      ext === 'svg' ? 'image/svg+xml' :
      ext === 'png' ? 'image/png' :
      ext === 'webp' ? 'image/webp' :
      ext === 'ico' ? 'image/x-icon' : '';

    // Reemplazar nodos existentes para que Chrome/Brave actualicen el ícono al instante
    document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]').forEach(el => el.remove());

    const iconLink = document.createElement('link');
    iconLink.rel = 'icon';
    if (mime) iconLink.type = mime;
    iconLink.href = href;
    document.head.appendChild(iconLink);

    const appleLink = document.createElement('link');
    appleLink.rel = 'apple-touch-icon';
    appleLink.href = href;
    document.head.appendChild(appleLink);

    if (storeConfig.tienda_nombre) {
      document.title = storeConfig.tienda_nombre;
    }
  }, [storeConfig.tienda_favicon, storeConfig.tienda_nombre]);

  const setThemePreview = useCallback((nuevoTema, nuevoColor, nuevoBtnColor, nuevoBtnEstilo) => {
    const t = nuevoTema ?? tema;
    const c = nuevoColor ?? colorPrimario;
    const b = nuevoBtnColor ?? colorBoton;
    const s = nuevoBtnEstilo ?? estiloBoton;
    setTema(t);
    setColorPrimario(c);
    setColorBoton(b);
    setEstiloBoton(s);
    applyTheme(t, c, true, b, s);
  }, [tema, colorPrimario, colorBoton, estiloBoton]);

  const simbolo = storeConfig.tienda_moneda_simbolo || '$';
  const moneda = storeConfig.tienda_moneda || 'USD';
  const impuestoNombre = storeConfig.impuesto_nombre || 'IVA';
  const impuestoPorcentaje = parseFloat(storeConfig.impuesto_porcentaje ?? 15) || 0;
  const sinStockModo = storeConfig.tienda_sin_stock_modo === 'ocultar' ? 'ocultar' : 'agotado';
  const whatsappActivo = String(storeConfig.tienda_whatsapp_activo || '0') === '1';
  const whatsappNumero = (storeConfig.tienda_whatsapp_numero || storeConfig.tienda_telefono || '').replace(/\D/g, '');
  const heroBgTipo = storeConfig.tienda_hero_bg_tipo === 'imagen' ? 'imagen' : 'color';
  const heroBgColor = storeConfig.tienda_hero_bg_color || '#090d16';
  const heroBgImagen = storeConfig.tienda_hero_bg_imagen || '';
  const beneficiosActivo = String(storeConfig.tienda_beneficios_activo ?? '1') === '1';
  const beneficios = parseBeneficios(storeConfig.tienda_beneficios);
  const redesSociales = parseRedesSociales(storeConfig.tienda_redes_sociales).filter((r) => r.url);
  const footerDescripcion = storeConfig.tienda_footer_descripcion || '';
  const politicas = parsePoliticas(storeConfig.tienda_politicas);
  const btnRadiusClass = (BUTTON_STYLES[estiloBoton] || BUTTON_STYLES.redondeado).radiusClass;

  const fmt = useCallback(
    (n) => `${simbolo} ${parseFloat(n || 0).toFixed(2)}`,
    [simbolo]
  );

  return (
    <ThemeContext.Provider
      value={{
        tema,
        colorPrimario,
        colorBoton,
        estiloBoton,
        btnRadiusClass,
        storeConfig,
        simbolo,
        moneda,
        impuestoNombre,
        impuestoPorcentaje,
        sinStockModo,
        whatsappActivo,
        whatsappNumero,
        heroBgTipo,
        heroBgColor,
        heroBgImagen,
        beneficiosActivo,
        beneficios,
        redesSociales,
        footerDescripcion,
        politicas,
        fmt,
        setThemePreview,
        refreshTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
export const useStoreConfig = () => useContext(ThemeContext);
