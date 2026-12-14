<template>
  <q-layout view="lHh Lpr lFf">
    <q-header class="fondo_titulo">
      <q-toolbar class="q-px-none"> 
        <div class="row justify-center full-width">
          <div class="col-11 flex items-center">
            
            <!-- Botón de menú -->
            <q-btn
              flat dense round icon="menu" aria-label="Menu"
              @click="abrir_menu = true" class="boton_menu q-mr-sm"
              v-if="!abrir_menu"
            />
            
            <q-toolbar-title class="texto_atd flex items-center">
              <span class="q-ml-md"> Asamblea Técnico Docente</span>
              <img src="/icons/libro.png" class="q-ml-md"> 
              
              <!-- Botón de usuario -->
              <q-btn flat no-caps class="boton_usuario">
                <q-icon name="account_circle" size="32px" class="q-mr-sm icono-usuario" />
                <span class="text-weight-medium texto-azul q-mr-xs">Usuario</span>
                <q-icon name="expand_more" size="18px" class="texto-azul" />

                <!-- 👇 AQUÍ ESTÁ LO QUE FALTABA: EL MENÚ DESPLEGABLE 👇 -->
                <q-menu fit class="menu-desplegable">
                  <q-list style="min-width: 150px">
                    <q-item clickable v-close-popup @click="iniciarSesion">
                      <q-item-section>Iniciar sesión</q-item-section>
                    </q-item>
                    
                    <q-item clickable v-close-popup @click="irARegistro">
                      <q-item-section>Registro</q-item-section>
                    </q-item>
                  </q-list>
                </q-menu>
                <!-- 👆 FIN DEL MENÚ DESPLEGABLE 👆 -->

              </q-btn>
            </q-toolbar-title>

            <Menu/>  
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
  import { ref, provide } from 'vue'
  import { useRouter} from "vue-router"
  import Menu from './components/Menu.vue';

  const abrir_menu = ref(true)
  provide("abrir_menu", abrir_menu)
  const router = useRouter()
  // 👇 AQUÍ ESTÁN LAS FUNCIONES QUE FALTABAN 👇
  const iniciarSesion = () => {
    
    router.push('/login')
  }

  const irARegistro = () => {
    
    router.push('/registro')
  }
</script>

<style>
 .boton_menu { color: #101D3D; }
 .fondo_titulo { background-color: transparent !important; box-shadow: none !important; border-bottom: none !important; }
 .texto_atd { height: 10vh; max-height: 80px; color: #101D3D; font-size: 2rem; }
 .boton_usuario { position: absolute; right: 0; margin-right: 40px; }
</style>