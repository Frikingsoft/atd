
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

let listener401Instalado = false;
let listenerPermisosInstalado = false;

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

    // Instalar una sola vez el listener de sesiones rechazadas.
    if (!listener401Instalado && !import.meta.env.SSR) {
      listener401Instalado = true;

      window.addEventListener('auth:unauthorized', () => {
        authStore.logout();
        Router.replace('/login');
      });
    }

    if (
      !listenerPermisosInstalado &&
      !import.meta.env.SSR
    ) {
      listenerPermisosInstalado = true;

      window.addEventListener(
        'auth:permissions-changed',
        async () => {
          const authStore = useAuthStore();

          try {
            const perfilActualizado =
              await authStore.actualizarPerfilVerificado();

            if (!perfilActualizado) {
              await Router.replace('/login');
              return;
            }

            const rutaActual = Router.currentRoute.value.path;
            const rol = authStore.usuario?.rol;

            const esAdministracionGeneral =
              rutaActual.startsWith('/administracion');

            const esMesasPermanentes =
              rutaActual.startsWith('/mesas-permanentes');

            const esAdministracionVotaciones =
              rutaActual.startsWith('/votaciones/administrar');

            // Estas secciones son exclusivas de administradores.
            if (
              (esAdministracionGeneral || esMesasPermanentes) &&
              rol !== 'admin'
            ) {
              await Router.replace('/');
              return;
            }

            // La administración de votaciones admite:
            // administradores globales y docentes de Mesas Permanentes.
            if (esAdministracionVotaciones) {
              if (rol === 'admin') return;

              if (rol !== 'docente') {
                await Router.replace('/');
                return;
              }

              const { data } = await api.get(
                '/mesas-permanentes/mis-instituciones'
              );

              const instituciones = Array.isArray(data)
                ? data
                : data?.instituciones || [];

              // Si todavía pertenece a alguna Mesa Permanente,
              // conserva el acceso a la sección.
              if (instituciones.length > 0) {
                return;
              }

              await Router.replace('/');
            }

          } catch (error) {
            console.error(
              'Error al comprobar los permisos actuales:',
              error
            );

            // Si es un error de conexión, no cerramos la sesión.
            // Tampoco expulsamos al usuario por un error temporal.
            if (!error.response) {
              return;
            }

            if (error.response.status === 401) {
              authStore.logout();
              await Router.replace('/login');
            }
          }
        }
      );
    }

    window.addEventListener('auth:permissions-changed', async () => {
      const authStore = useAuthStore();

      try {
        const perfilActualizado =
          await authStore.actualizarPerfilVerificado();

        if (!perfilActualizado) {
          Router.replace('/login');
          return;
        }

        const rutaActual = Router.currentRoute.value;

        const esAdministracionGeneral =
          rutaActual.path.startsWith('/administracion');

        const esMesasPermanentes =
          rutaActual.path.startsWith('/mesas-permanentes');

        const esAdministracionVotaciones =
          rutaActual.path.startsWith('/votaciones/administrar');

        const rol = authStore.usuario?.rol;

        if (
          (esAdministracionGeneral || esMesasPermanentes) &&
          rol !== 'admin'
        ) {
          await Router.replace('/');
          return;
        }

        if (esAdministracionVotaciones) {
          if (rol === 'admin') return;

          if (rol !== 'docente') {
            await Router.replace('/');
            return;
          }

          const { data } = await api.get(
            '/mesas-permanentes/mis-instituciones'
          );

          const instituciones = Array.isArray(data)
            ? data
            : data?.instituciones || [];

          if (!instituciones.length) {
            await Router.replace('/');
          }
        }
      } catch (error) {
        console.error(
          'Error al revalidar permisos:',
          error
        );

        await Router.replace('/');
      }
    });

    // Validar sesión al cargar o recargar la aplicación.
    let estaAutenticado = false;

    if (authStore.token) {
      const resultado = await authStore.validarSesion();

      if (resultado === null) {
        // Error de conexión: no destruir la sesión.
        return false;
      }

      estaAutenticado = resultado;
    }

    // Rutas públicas.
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

    // Todas las demás rutas requieren autenticación.
    if (!estaAutenticado) {
      return '/login';
    }

    const esAdministracionGeneral =
      to.path.startsWith('/administracion');

    const esMesasPermanentes =
      to.path.startsWith('/mesas-permanentes');

    const esAdministracionVotaciones =
      to.path.startsWith('/votaciones/administrar');

    // Revalidar el perfil desde el servidor para las rutas
    // cuyo acceso depende del rol o de pertenencias.
    if (
      esAdministracionGeneral ||
      esMesasPermanentes ||
      esAdministracionVotaciones
    ) {
      try {
        const perfilActualizado =
          await authStore.actualizarPerfilVerificado();

        if (!perfilActualizado) {
          return '/login';
        }
      } catch (error) {
        // Si el servidor no responde, no concedemos acceso.
        return false;
      }
    }

    const rol = authStore.usuario?.rol;

    // Administración general y Mesas Permanentes:
    // exclusivamente administradores.
    if (
      (esAdministracionGeneral || esMesasPermanentes) &&
      rol !== 'admin'
    ) {
      return '/';
    }

    // Administración de votaciones:
    // administradores globales o docentes pertenecientes
    // a una Mesa Permanente.
    if (esAdministracionVotaciones) {
      if (rol === 'admin') {
        return true;
      }

      if (rol !== 'docente') {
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
        if (error.response?.status === 401) {
          return '/login';
        }

        return '/';
      }
    }

    return true;
  });

  if (import.meta.hot) {
    handleHotUpdate(Router);
  }

  return Router;
});
