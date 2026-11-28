import { useEffect } from 'react';
import { MdClose, MdChevronLeft, MdChevronRight } from 'react-icons/md';
import { useInViewReveal, usePrefersReducedMotion, useScrollProgress } from '../../hooks/useMotion';
import {
  buildTransitionStyle, MOTION_DURATION, MOTION_EASING, MOTION_STAGGER,
} from '../../utils/motion';

/**
 * Envuelve un bloque o sección para animar su entrada al entrar al viewport.
 */
export function Reveal({
  children,
  variant = 'fadeUp',
  delay = 0,
  duration = MOTION_DURATION.normal,
  easing = MOTION_EASING.luxury,
  once = true,
  threshold = 0.1,
  className = '',
  as: Component = 'div',
  style = {},
}) {
  const { ref, visible, direction, reduced } = useInViewReveal({ once, threshold });
  const motionStyle = buildTransitionStyle({
    visible,
    variant,
    direction,
    delay,
    duration,
    easing,
    reduced,
  });

  return (
    <Component ref={ref} className={className} style={{ ...motionStyle, ...style }}>
      {children}
    </Component>
  );
}

/**
 * Orquesta entradas escalonadas (stagger) para grillas y listas de tarjetas.
 */
export function StaggerItem({
  children,
  index = 0,
  step = MOTION_STAGGER.normal,
  variant = 'fadeScale',
  duration = MOTION_DURATION.normal,
  className = '',
  as: Component = 'div',
}) {
  return (
    <Reveal
      as={Component}
      variant={variant}
      delay={Math.min(index, 8) * step}
      duration={duration}
      className={className}
    >
      {children}
    </Reveal>
  );
}

/**
 * Barra fina superior que muestra el progreso de lectura/scroll con el color del tema.
 */
export function ScrollProgressBar({ color = '#4f46e5' }) {
  const progress = useScrollProgress();
  const reduced = usePrefersReducedMotion();

  if (reduced || progress <= 0.005) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2.5px] z-[60] pointer-events-none"
    >
      <div
        className="h-full origin-left transition-transform duration-75"
        style={{
          transform: `scaleX(${progress})`,
          background: `linear-gradient(90deg, ${color}, ${color}cc)`,
          boxShadow: `0 0 10px ${color}88`,
        }}
      />
    </div>
  );
}

/**
 * Caja de luz (Lightbox) premium y accesible exclusivamente para galerías de producto.
 */
export function ImageLightbox({
  open,
  images = [],
  currentIndex = 0,
  title = '',
  onClose,
  onChangeIndex,
}) {
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
      if (images.length > 1) {
        if (e.key === 'ArrowRight') onChangeIndex?.((currentIndex + 1) % images.length);
        if (e.key === 'ArrowLeft') onChangeIndex?.((currentIndex - 1 + images.length) % images.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, images.length, currentIndex, onClose, onChangeIndex]);

  if (!open || images.length === 0) return null;

  const activeSrc = images[currentIndex] || images[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Vista ampliada de imagen'}
      onClick={onClose}
      className={`fixed inset-0 z-[80] bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-8 ${
        reduced ? '' : 'animate-modal-fade'
      }`}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar vista ampliada"
        className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition backdrop-blur-sm border border-white/20"
      >
        <MdClose className="text-2xl" />
      </button>

      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative max-w-4xl w-full flex items-center justify-center ${
          reduced ? '' : 'animate-modal-pop'
        }`}
      >
        {images.length > 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex?.((currentIndex - 1 + images.length) % images.length)}
            aria-label="Imagen anterior"
            className="hidden sm:flex absolute left-2 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/50 hover:bg-white hover:text-slate-900 text-white items-center justify-center transition border border-white/20 z-10"
          >
            <MdChevronLeft className="text-2xl" />
          </button>
        )}

        <img
          key={activeSrc}
          src={activeSrc}
          alt={title}
          className={`max-h-[78vh] w-auto max-w-full object-contain rounded-2xl shadow-2xl ${
            reduced ? '' : 'animate-fade-in'
          }`}
        />

        {images.length > 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex?.((currentIndex + 1) % images.length)}
            aria-label="Imagen siguiente"
            className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/50 hover:bg-white hover:text-slate-900 text-white items-center justify-center transition border border-white/20 z-10"
          >
            <MdChevronRight className="text-2xl" />
          </button>
        )}
      </div>

      {images.length > 1 && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-4 flex items-center gap-2 overflow-x-auto max-w-full px-2 py-1"
        >
          {images.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => onChangeIndex?.(i)}
              className={`w-14 h-14 rounded-xl overflow-hidden border-2 transition flex-shrink-0 ${
                i === currentIndex ? 'border-white scale-105' : 'border-white/25 opacity-60 hover:opacity-100'
              }`}
            >
              <img src={src} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
