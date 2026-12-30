
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
});

// Adjuntar automáticamente el token JWT.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Gestionar sesiones rechazadas por el backend.
api.interceptors.response.use(
  (respuesta) => respuesta,
  async (error) => {
    const status = error.response?.status;
    const codigo = error.response?.data?.codigo;
    const url = error.config?.url || '';

    const esRutaPublicaAuth =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/verificar-email') ||
      url.includes('/auth/reenviar-verificacion');

    const teniaToken = !!error.config?.headers?.Authorization;

    // La sesión dejó de ser válida.
    const sesionRechazada =
      status === 401 ||
      (
        status === 403 &&
        ['CUENTA_NO_ACTIVA', 'ROL_NO_VALIDO'].includes(codigo)
      );

    if (sesionRechazada && teniaToken && !esRutaPublicaAuth) {
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');

      window.dispatchEvent(new Event('auth:unauthorized'));

      return Promise.reject(error);
    }

    // El usuario conserva la sesión, pero puede haber perdido permisos.
    if (
      status === 403 &&
      teniaToken &&
      !esRutaPublicaAuth &&
      codigo === 'PERMISOS_INSUFICIENTES'
    ) {
      window.dispatchEvent(
        new CustomEvent('auth:permissions-changed')
      );
    }

    return Promise.reject(error);
  }
);

export default api;
