
import { defineStore } from 'pinia';
import api from '../services/api';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || null,
    usuario: JSON.parse(localStorage.getItem('usuario') || 'null'),
    sesionVerificada: false
  }),

  getters: {
    estaAutenticado: (state) => !!state.token,
    rol: (state) => state.usuario?.rol || null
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

    async obtenerPerfil() {
      const respuesta = await api.get('/auth/profile');

      this.usuario = respuesta.data.usuario;

      localStorage.setItem(
        'usuario',
        JSON.stringify(this.usuario)
      );

      return this.usuario;
    },

    async validarSesion() {
      if (!this.token) {
        this.usuario = null;
        this.sesionVerificada = false;
        return false;
      }

      // Evita consultar el backend en cada navegación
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

        // Si falla la conexión, no eliminamos un token
        // que todavía podría ser válido.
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
