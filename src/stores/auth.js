
import { defineStore } from 'pinia';
import api from '../services/api';

// Comprueba la expiración del JWT sin consultar al backend.
function tokenEstaExpirado(token) {
  if (!token) return true;

  try {
    const partes = token.split('.');

    if (partes.length !== 3) return true;

    const payload = JSON.parse(
      atob(
        partes[1]
          .replace(/-/g, '+')
          .replace(/_/g, '/')
      )
    );

    if (typeof payload.exp !== 'number') return true;

    return Date.now() >= payload.exp * 1000;
  } catch {
    return true;
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || null,
    usuario: null,
    sesionVerificada: false
  }),

  getters: {
    estaAutenticado: (state) =>
      !!state.token && state.sesionVerificada,

    rol: (state) =>
      state.sesionVerificada ? state.usuario?.rol || null : null
  },

  actions: {
    async register(datos) {
      const respuesta = await api.post('/auth/register', datos);
      return respuesta.data;
    },

    async login(email, password) {
      const respuesta = await api.post('/auth/login', {
        email,
        password
      });

      this.token = respuesta.data.token;
      this.usuario = respuesta.data.usuario;
      this.sesionVerificada = true;

      localStorage.setItem('token', this.token);
      localStorage.setItem('usuario', JSON.stringify(this.usuario));

      return respuesta.data;
    },

    // El perfil siempre se obtiene desde el backend.
    async obtenerPerfil() {
      const respuesta = await api.get('/auth/profile');

      this.usuario = respuesta.data.usuario;

      localStorage.setItem(
        'usuario',
        JSON.stringify(this.usuario)
      );

      return this.usuario;
    },

    // Fuerza una nueva comprobación de identidad y rol.
    async actualizarPerfilVerificado() {
      if (!this.token || tokenEstaExpirado(this.token)) {
        this.logout();
        return false;
      }

      try {
        await this.obtenerPerfil();
        this.sesionVerificada = true;
        return true;
      } catch (error) {
        const status = error.response?.status;

        if (status === 401 || status === 403) {
          this.logout();
          return false;
        }

        throw error;
      }
    },

    async validarSesion() {
      if (!this.token) {
        this.logout();
        return false;
      }

      if (tokenEstaExpirado(this.token)) {
        this.logout();
        return false;
      }

      if (this.sesionVerificada) {
        return true;
      }

      try {
        await this.obtenerPerfil();

        this.sesionVerificada = true;
        return true;

      } catch (error) {
        const status = error.response?.status;

        if (status === 401 || status === 403) {
          this.logout();
          return false;
        }

        this.usuario = null;
        this.sesionVerificada = false;

        localStorage.removeItem('usuario');

        return null;
      }
    },

    logout() {
      this.token = null;
      this.usuario = null;
      this.sesionVerificada = false;

      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
    }
  }
});
