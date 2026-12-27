
import { defineRouter } from '#q-app';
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

    // Administración exclusiva para administradores
    if (
      (
        to.path.startsWith('/administracion') ||
        to.path.startsWith('/votaciones/administrar') ||
        to.path.startsWith('/mesas-permanentes')
      ) &&
      authStore.usuario?.rol !== 'admin'
    ) return '/';

    return true;
  });

  if (import.meta.hot) {
    handleHotUpdate(Router);
  }

  return Router;
});
