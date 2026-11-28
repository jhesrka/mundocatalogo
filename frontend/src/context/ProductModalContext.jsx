import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const ProductModalContext = createContext(null);

export function ProductModalProvider({ children }) {
  const [productSlug, setProductSlug] = useState(null);

  const openProductModal = useCallback((slug) => {
    if (slug) setProductSlug(slug);
  }, []);

  const closeProductModal = useCallback(() => {
    setProductSlug(null);
  }, []);

  useEffect(() => {
    if (!productSlug) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setProductSlug(null);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [productSlug]);

  return (
    <ProductModalContext.Provider value={{ productSlug, openProductModal, closeProductModal }}>
      {children}
    </ProductModalContext.Provider>
  );
}

export const useProductModal = () => useContext(ProductModalContext);
