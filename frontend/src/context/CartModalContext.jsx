import { createContext, useContext, useState } from 'react';

const CartModalContext = createContext(null);

export function CartModalProvider({ children }) {
  const [cartOpen, setCartOpen] = useState(false);
  const [initialStep, setInitialStep] = useState(1);

  const openCartModal = (step = 1) => {
    setInitialStep(step);
    setCartOpen(true);
  };

  const closeCartModal = () => setCartOpen(false);

  return (
    <CartModalContext.Provider value={{ cartOpen, initialStep, openCartModal, closeCartModal }}>
      {children}
    </CartModalContext.Provider>
  );
}

export const useCartModal = () => useContext(CartModalContext);
