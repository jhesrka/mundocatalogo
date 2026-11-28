/**
 * Sistema centralizado de tokens y variantes de movimiento.
 * Mantiene duraciones, curvas y desplazamientos consistentes en toda la tienda.
 */

export const MOTION_EASING = {
  luxury: 'cubic-bezier(0.22, 1, 0.36, 1)',
  smooth: 'cubic-bezier(0.16, 1, 0.3, 1)',
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  exit:   'cubic-bezier(0.4, 0, 1, 1)',
};

export const MOTION_DURATION = {
  fast:   180,
  normal: 440,
  slow:   680,
  hero:   620,
};

export const MOTION_STAGGER = {
  tight:  55,
  normal: 75,
  relaxed: 100,
};

export const REVEAL_VARIANTS = {
  fadeUp: {
    hidden: (dir = 'down') => ({
      opacity: 0,
      transform: `translate3d(0, ${dir === 'up' ? -22 : 24}px, 0)`,
    }),
    visible: {
      opacity: 1,
      transform: 'translate3d(0, 0, 0)',
    },
  },
  fadeScale: {
    hidden: () => ({
      opacity: 0,
      transform: 'translate3d(0, 14px, 0) scale(0.965)',
    }),
    visible: {
      opacity: 1,
      transform: 'translate3d(0, 0, 0) scale(1)',
    },
  },
  slideLeft: {
    hidden: () => ({
      opacity: 0,
      transform: 'translate3d(28px, 0, 0)',
    }),
    visible: {
      opacity: 1,
      transform: 'translate3d(0, 0, 0)',
    },
  },
  slideRight: {
    hidden: () => ({
      opacity: 0,
      transform: 'translate3d(-28px, 0, 0)',
    }),
    visible: {
      opacity: 1,
      transform: 'translate3d(0, 0, 0)',
    },
  },
  clipReveal: {
    hidden: () => ({
      opacity: 0,
      transform: 'translate3d(0, 16px, 0) scale(0.985)',
    }),
    visible: {
      opacity: 1,
      transform: 'translate3d(0, 0, 0) scale(1)',
    },
  },
};

export function buildTransitionStyle({
  visible,
  variant = 'fadeUp',
  direction = 'down',
  delay = 0,
  duration = MOTION_DURATION.normal,
  easing = MOTION_EASING.luxury,
  reduced = false,
}) {
  if (reduced) {
    return { opacity: 1, transform: 'none', transition: 'none' };
  }
  const preset = REVEAL_VARIANTS[variant] || REVEAL_VARIANTS.fadeUp;
  const target = visible ? preset.visible : preset.hidden(direction);
  return {
    ...target,
    transitionProperty: 'opacity, transform',
    transitionDuration: `${duration}ms`,
    transitionDelay: `${delay}ms`,
    transitionTimingFunction: easing,
    willChange: visible ? 'auto' : 'opacity, transform',
  };
}
