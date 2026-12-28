
import { defineRouter } from '#q-app';
import api from '../services/api';
import { routes, handleHotUpdate } from 'vue-router/auto-routes';
import {
  createMemoryHistory,
  createRouter,
  createWebHashHistory,
  createWebHistory,
} from 'vue-router';

import { useAuthStore } from '../stores/auth';

export default defineRouter(() => {
  const createHistory = import.meta.env.QUASAR_SERVER
    ? createMemoryHistory
    : (
      import.meta.env.QUASAR_VUE_ROUTER_MODE === 'history'
        ? createWebHistory
        : createWebHashHistory
    );

  const Router = createRouter({
    scrollBehavior: () => ({ left: 0, top: 0 }),
    routes,
    history: createHistory(import.meta.env.QUASAR_VUE_ROUTER_BASE)
  });

  Router.beforeEach(async (to) => {
    const authStore = useAuthStore();

    // Validar la sesión al cargar o recargar la aplicación
    let estaAutenticado = false;

    if (authStore.token) {
      const resultado = await authStore.validarSesion();

      // Error de conexión: cancelar navegación sin borrar el token
      if (resultado === null) {
        return false;
      }

      estaAutenticado = resultado;
    }

    // Rutas públicas
    const rutasPublicas = ['/', '/login', '/registro'];

    if (rutasPublicas.includes(to.path)) {
      if (
        estaAutenticado &&
        (to.path === '/login' || to.path === '/registro')
      ) {
        return '/';
      }

      return true;
    }

    // Las demás rutas requieren autenticación
    if (!estaAutenticado) {
      return '/login';
    }

    // Administración general y Mesas Permanentes: solo administradores.
    if (
      (
        to.path.startsWith('/administracion') ||
        to.path.startsWith('/mesas-permanentes')
      ) &&
      authStore.usuario?.rol !== 'admin'
    ) {
      return '/';
    }

    // Administración de votaciones:
    // - Administradores: acceso completo.
    // - Docentes: solo si pertenecen a una Mesa Permanente.
    if (to.path.startsWith('/votaciones/administrar')) {
      if (authStore.usuario?.rol === 'admin') {
        return true;
      }

      if (authStore.usuario?.rol !== 'docente') {
        return '/';
      }

      try {
        const { data } = await api.get(
          '/mesas-permanentes/mis-instituciones'
        );

        const instituciones = Array.isArray(data)
          ? data
          : data?.instituciones || [];

        if (!instituciones.length) {
          return '/';
        }
      } catch (error) {
        // Si no se puede verificar la pertenencia,
        // se deniega el acceso por seguridad.
        return '/';
      }
    }

    // La pantalla de administración de votaciones admite docentes,
    // pero sus permisos de creación se validan por separado.
    if (
      to.path.startsWith('/votaciones/administrar') &&
      !['admin', 'docente'].includes(authStore.usuario?.rol)
    ) {
      return '/';
    }

    return true;
  });

  if (import.meta.hot) {
    handleHotUpdate(Router);
  }

  return Router;
});
