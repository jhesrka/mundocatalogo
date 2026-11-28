import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';

const StockAlertContext = createContext({ count: 0, items: [], recargar: () => {} });

export function StockAlertProvider({ children }) {
  const [count, setCount] = useState(0);
  const [items, setItems] = useState([]);

  const recargar = useCallback(async () => {
    try {
      const { data } = await api.get('/inventario/alertas');
      const lista = data?.data ?? [];
      setItems(lista);
      setCount(lista.length);
    } catch {
      // silencioso — no bloquear la UI por esto
    }
  }, []);

  useEffect(() => {
    recargar();
    // refrescar cada 2 minutos
    const timer = setInterval(recargar, 2 * 60 * 1000);
    return () => clearInterval(timer);
  }, [recargar]);

  return (
    <StockAlertContext.Provider value={{ count, items, recargar }}>
      {children}
    </StockAlertContext.Provider>
  );
}

export const useStockAlert = () => useContext(StockAlertContext);
