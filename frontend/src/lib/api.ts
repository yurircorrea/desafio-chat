import axios from 'axios';
import Cookies from 'js-cookie';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Injeta o Token automaticamente antes de qualquer requisição do front para o back.
api.interceptors.request.use((config) => {
  const token = Cookies.get('token');
  if (token) {
    config.headers.Accept = 'application/json';
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;