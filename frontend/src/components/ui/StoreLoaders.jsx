/**
 * Sistema unificado de Skeletons y Loaders reutilizables para la tienda.
 * Evita pantallas congeladas y saltos de layout (CLS) manteniendo la estructura real.
 */

export function ShimmerBlock({ className = '', dark = false }) {
  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden ${dark ? 'bg-white/10' : 'bg-slate-200/80'} ${className}`}
    >
      <div
        className={`absolute inset-0 -translate-x-full animate-shimmer ${
          dark
            ? 'bg-gradient-to-r from-transparent via-white/15 to-transparent'
            : 'bg-gradient-to-r from-transparent via-white/65 to-transparent'
        }`}
      />
    </div>
  );
}

export function ProductCardSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-2xl overflow-hidden border border-slate-100 shadow-sm flex flex-col"
        >
          <ShimmerBlock className="aspect-square w-full" />
          <div className="p-4 space-y-2.5">
            <ShimmerBlock className="h-3 w-20 rounded-full" />
            <ShimmerBlock className="h-4 w-full rounded-lg" />
            <ShimmerBlock className="h-4 w-2/3 rounded-lg" />
            <ShimmerBlock className="h-5 w-24 rounded-lg mt-2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando tienda">
      {/* Hero Skeleton */}
      <section className="relative bg-slate-950 min-h-[100dvh] lg:h-[calc(100dvh-105px)] lg:min-h-[540px] flex items-center py-10 lg:py-0">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-4 order-2 lg:order-1">
            <ShimmerBlock dark className="h-7 w-32 rounded-full" />
            <ShimmerBlock dark className="h-12 w-11/12 rounded-xl" />
            <ShimmerBlock dark className="h-12 w-3/4 rounded-xl" />
            <ShimmerBlock dark className="h-5 w-4/5 rounded-lg" />
            <ShimmerBlock dark className="h-10 w-36 rounded-xl mt-2" />
            <div className="flex gap-3 pt-2">
              <ShimmerBlock dark className="h-12 w-40 rounded-xl" />
              <ShimmerBlock dark className="h-12 w-44 rounded-xl" />
            </div>
          </div>
          <div className="lg:col-span-6 flex justify-center order-1 lg:order-2">
            <ShimmerBlock dark className="w-64 sm:w-80 lg:w-96 aspect-square rounded-[28px]" />
          </div>
        </div>
      </section>

      {/* Cintillo Skeleton */}
      <div className="bg-white border-b border-slate-100 py-4 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <ShimmerBlock key={i} className="h-10 rounded-full" />
          ))}
        </div>
      </div>

      {/* Categorías y Productos Skeleton */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-12 space-y-12">
        <div className="space-y-4">
          <ShimmerBlock className="h-7 w-64 rounded-lg" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <ShimmerBlock key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <ShimmerBlock className="h-7 w-56 rounded-lg" />
          <ProductCardSkeleton count={4} />
        </div>
      </div>
    </div>
  );
}

export function ProductModalSkeleton() {
  return (
    <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-8" aria-busy="true">
      <div className="space-y-3">
        <ShimmerBlock className="aspect-square w-full rounded-2xl" />
        <div className="flex gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <ShimmerBlock key={i} className="w-16 h-16 rounded-xl" />
          ))}
        </div>
      </div>
      <div className="space-y-4 py-2">
        <ShimmerBlock className="h-4 w-28 rounded-full" />
        <ShimmerBlock className="h-8 w-4/5 rounded-xl" />
        <ShimmerBlock className="h-5 w-40 rounded-lg" />
        <ShimmerBlock className="h-9 w-36 rounded-xl" />
        <ShimmerBlock className="h-20 w-full rounded-xl" />
        <ShimmerBlock className="h-12 w-full rounded-xl mt-4" />
      </div>
    </div>
  );
}

export function ButtonSpinner({ className = 'w-4 h-4' }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block border-2 border-current border-t-transparent rounded-full animate-spin ${className}`}
    />
  );
}
