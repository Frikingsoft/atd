
import { defineStore } from 'pinia';
import api from '../services/api';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || null,
    usuario: JSON.parse(localStorage.getItem('usuario') || 'null')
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

      localStorage.setItem('token', this.token);
      localStorage.setItem('usuario', JSON.stringify(this.usuario));

      return respuesta.data;
    },

    async obtenerPerfil() {
      const respuesta = await api.get('/auth/profile');

      this.usuario = respuesta.data.usuario;
      localStorage.setItem('usuario', JSON.stringify(this.usuario));

      return this.usuario;
    },

    logout() {
      this.token = null;
      this.usuario = null;

      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
    }
  }
});
