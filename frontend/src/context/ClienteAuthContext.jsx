import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const ClienteAuthContext = createContext(null);

const tiendaApi = axios.create({ baseURL: '/api/tienda' });

export function ClienteAuthProvider({ children }) {
  const [cliente, setCliente] = useState(null);
  const [token, setToken]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = localStorage.getItem('cliente_token');
    const c = localStorage.getItem('cliente_data');
    if (t && c) {
      try {
        setToken(t);
        setCliente(JSON.parse(c));
      } catch { /* ignore */ }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const { data } = await tiendaApi.post('/auth/login', { email, password });
    const { token: t, cliente: c } = data.data;
    localStorage.setItem('cliente_token', t);
    localStorage.setItem('cliente_data', JSON.stringify(c));
    setToken(t);
    setCliente(c);
    return c;
  };

  const registro = async (form) => {
    const { data } = await tiendaApi.post('/auth/registro', form);
    const { token: t, cliente: c } = data.data;
    localStorage.setItem('cliente_token', t);
    localStorage.setItem('cliente_data', JSON.stringify(c));
    setToken(t);
    setCliente(c);
    return c;
  };

  const logout = () => {
    localStorage.removeItem('cliente_token');
    localStorage.removeItem('cliente_data');
    setToken(null);
    setCliente(null);
    toast.success('Sesión cerrada');
  };

  return (
    <ClienteAuthContext.Provider value={{ cliente, token, loading, login, registro, logout, setCliente: (datos) => { const n = { ...cliente, ...datos }; localStorage.setItem('cliente_data', JSON.stringify(n)); setCliente(n); } }}>
      {children}
    </ClienteAuthContext.Provider>
  );
}

export function useClienteAuth() {
  return useContext(ClienteAuthContext);
}
