import axios from 'axios';

const tiendaApi = axios.create({
  baseURL: '/api/tienda',
  headers: { 'Content-Type': 'application/json' },
});

tiendaApi.interceptors.request.use(config => {
  const token = localStorage.getItem('cliente_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default tiendaApi;
