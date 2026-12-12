import { useEffect, useRef, useState } from 'react';
import { MdStore } from 'react-icons/md';
import { imgUrl } from '../../utils/imgUrl';

/**
 * Renderiza el logo de la tienda adaptándose automáticamente a su proporción:
 * - Cuadrado / Isotipo (ratio <= 1.35): ícono cuadrado + nombre de la tienda
 * - Horizontal / Imagotipo (ratio > 1.35): contenedor ancho proporcional;
 *   en modo 'auto' oculta el texto redundante si ratio >= 1.45.
 * - Fallback automático a <MdStore /> si no hay logo o falla la carga.
 */
export default function StoreLogo({
  logo,
  nombre = 'TiendaOnline',
  subtitulo = '',
  modo = 'auto',
  fondo = 'auto',
  variant = 'header', // 'header' | 'footer' | 'sidebar' | 'login'
  accent = '#059669',
  className = '',
}) {
  const [ratio, setRatio] = useState(1);
  const [imgError, setImgError] = useState(false);
  const imgRef = useRef(null);

  useEffect(() => {
    setImgError(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth && el.naturalHeight) {
      setRatio(el.naturalWidth / el.naturalHeight);
    } else {
      setRatio(1);
    }
  }, [logo]);

  const hasValidLogo = Boolean(logo) && !imgError;
  const isWide = hasValidLogo && ratio > 1.35;
  const isImagotipo = hasValidLogo && ratio >= 1.45;

  const showName =
    !hasValidLogo ||
    modo === 'con_nombre' ||
    (modo === 'auto' && !isImagotipo);

  const isDarkSurface = variant === 'footer' || variant === 'sidebar';

  // Estilos del contenedor de imagen según variante y orientación
  const getImgWrapperClass = () => {
    const useLightPill =
      isDarkSurface &&
      (fondo === 'claro' || (fondo === 'auto' && hasValidLogo));

    const surfaceCls = useLightPill
      ? 'bg-white/95 shadow-sm border border-white/20'
      : variant === 'header'
        ? isWide
          ? 'bg-transparent'
          : 'bg-white border border-slate-200/80 shadow-xs'
        : 'bg-transparent';

    if (variant === 'footer') {
      return isWide
        ? `h-12 sm:h-14 max-w-[230px] rounded-xl px-2.5 py-1.5 flex items-center justify-center flex-shrink-0 ${surfaceCls}`
        : `w-12 h-12 rounded-2xl p-1 flex items-center justify-center flex-shrink-0 ${surfaceCls}`;
    }
    if (variant === 'sidebar') {
      return isWide
        ? `h-10 max-w-[150px] lg:max-w-[170px] rounded-xl px-2 py-1 flex items-center justify-center flex-shrink-0 ${surfaceCls}`
        : `w-10 h-10 rounded-xl p-1 flex items-center justify-center flex-shrink-0 ${surfaceCls}`;
    }
    if (variant === 'login') {
      return isWide
        ? `h-14 max-w-[240px] rounded-2xl px-3 py-1.5 flex items-center justify-center flex-shrink-0 ${surfaceCls}`
        : `w-14 h-14 rounded-2xl p-1.5 flex items-center justify-center flex-shrink-0 ${surfaceCls}`;
    }
    // header
    return isWide
      ? `h-9 sm:h-10 max-w-[165px] sm:max-w-[215px] rounded-xl flex items-center justify-center flex-shrink-0 ${surfaceCls}`
      : `w-8 h-8 sm:w-9 sm:h-9 rounded-xl p-0.5 flex items-center justify-center flex-shrink-0 ${surfaceCls}`;
  };

  const titleClass =
    variant === 'footer'
      ? 'block text-white font-extrabold text-lg sm:text-xl lg:text-2xl tracking-tight leading-none break-words'
      : variant === 'sidebar'
        ? 'text-white font-extrabold text-base leading-tight tracking-tight truncate'
        : variant === 'login'
          ? 'text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight break-words'
          : 'font-bold text-base sm:text-lg lg:text-xl text-gray-800 truncate max-w-[175px] sm:max-w-[220px] lg:max-w-none';

  return (
    <div className={`inline-flex items-center gap-2.5 sm:gap-3 min-w-0 ${className}`}>
      {hasValidLogo ? (
        <div className={getImgWrapperClass()}>
          <img
            ref={imgRef}
            src={imgUrl(logo)}
            alt={nombre}
            onLoad={(e) => {
              const { naturalWidth, naturalHeight } = e.currentTarget;
              if (naturalWidth && naturalHeight) {
                setRatio(naturalWidth / naturalHeight);
              }
            }}
            onError={() => setImgError(true)}
            className="max-h-full max-w-full w-auto h-full object-contain select-none"
          />
        </div>
      ) : (
        <div
          className={
            variant === 'footer'
              ? 'w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0'
              : variant === 'sidebar'
                ? 'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0'
                : variant === 'login'
                  ? 'w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0'
                  : 'w-8 h-8 sm:w-9 sm:h-9 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center flex-shrink-0'
          }
          style={
            variant === 'footer' || variant === 'sidebar' || variant === 'login'
              ? { background: `linear-gradient(135deg, ${accent}, ${accent}bb)` }
              : undefined
          }
        >
          <MdStore className={variant === 'footer' ? 'text-slate-950 text-2xl' : 'text-white text-lg sm:text-xl'} />
        </div>
      )}

      {showName && (
        <div className="min-w-0">
          <span className={titleClass}>{nombre}</span>
          {subtitulo && (
            <p className={isDarkSurface ? 'text-white/55 text-xs font-medium mt-0.5 truncate' : 'text-slate-400 text-xs font-medium mt-0.5 truncate'}>
              {subtitulo}
            </p>
          )}
          {variant === 'footer' && (
            <span
              className="block h-[2px] w-14 mt-1.5 rounded-full"
              style={{ background: `linear-gradient(90deg, ${accent}, transparent)` }}
            />
          )}
        </div>
      )}
    </div>
  );
}
