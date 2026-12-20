<template>
  <q-layout view="lHh Lpr lFf">
    <q-header class="fondo_titulo">
      <q-toolbar class="q-px-none">
        <div class="row justify-center full-width">
          <div class="col-11 flex items-center">
            <!-- Botón de menú -->
            <q-btn
              flat
              dense
              round
              icon="menu"
              aria-label="Menu"
              @click="abrir_menu = true"
              class="boton_menu q-mr-sm"
              v-if="!abrir_menu"
            />

            <q-toolbar-title class="texto_atd flex items-center">
              <span class="q-ml-md">Asamblea Técnico Docente</span>
              <img src="/icons/libro.png" class="q-ml-md" />

              <!-- Botón de usuario dinámico -->
              <q-btn flat no-caps class="boton_usuario">
                <q-icon name="account_circle" size="32px" class="q-mr-sm icono-usuario" />

                <span class="text-weight-medium texto-azul q-mr-xs">
                  {{ authStore.estaAutenticado ? nombreUsuario : "Usuario" }}
                </span>

                <q-icon name="expand_more" size="18px" class="texto-azul" />

                <q-menu fit class="menu-desplegable">
                  <q-list style="min-width: 190px">
                    <!-- Usuario autenticado -->
                    <template v-if="authStore.estaAutenticado">
                      <q-item>
                        <q-item-section>
                          <q-item-label class="text-weight-bold">
                            {{ nombreUsuario }}
                          </q-item-label>
                          <q-item-label caption>
                            {{ authStore.usuario?.email }}
                          </q-item-label>
                          <q-item-label caption>
                            Rol: {{ authStore.usuario?.rol }}
                          </q-item-label>
                        </q-item-section>
                      </q-item>

                      <q-separator />

                      <q-item clickable v-close-popup @click="cerrarSesion">
                        <q-item-section avatar>
                          <q-icon name="logout" color="negative" />
                        </q-item-section>

                        <q-item-section class="text-negative">
                          Cerrar sesión
                        </q-item-section>
                      </q-item>
                    </template>

                    <!-- Usuario no autenticado -->
                    <template v-else>
                      <q-item clickable v-close-popup @click="iniciarSesion">
                        <q-item-section> Iniciar sesión </q-item-section>
                      </q-item>

                      <q-item clickable v-close-popup @click="irARegistro">
                        <q-item-section> Registro </q-item-section>
                      </q-item>
                    </template>
                  </q-list>
                </q-menu>
              </q-btn>
            </q-toolbar-title>

            <Menu />
          </div>
        </div>
      </q-toolbar>
    </q-header>

    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref, computed, provide } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "./stores/auth";
import Menu from "./components/Menu.vue";

const abrir_menu = ref(true);

provide("abrir_menu", abrir_menu);

const router = useRouter();
const authStore = useAuthStore();

// Nombre completo del usuario
const nombreUsuario = computed(() => {
  const usuario = authStore.usuario;

  if (!usuario) return "Usuario";

  return `${usuario.nombre || ""} ${usuario.apellido || ""}`.trim();
});

// Navegación
const iniciarSesion = () => {
  router.push("/login");
};

const irARegistro = () => {
  router.push("/registro");
};

// Cerrar sesión
const cerrarSesion = () => {
  authStore.logout();
  router.push("/login");
};
</script>

<style>
.boton_menu {
  color: #101d3d;
}
.fondo_titulo {
  background-color: transparent !important;
  box-shadow: none !important;
  border-bottom: none !important;
}
.texto_atd {
  height: 10vh;
  max-height: 80px;
  color: #101d3d;
  font-size: 2rem;
}
.boton_usuario {
  position: absolute;
  right: 0;
  margin-right: 40px;
}
</style>
