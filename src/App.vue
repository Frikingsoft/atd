<template>
  <q-layout view="lHh Lpr lFf">
    <q-header class="fondo_titulo">
      <q-toolbar class="q-px-none"> 
        <div class="row justify-center full-width">
          <div class="col-11 flex items-center">
            <!-- Tu botón de menú -->
            <q-btn
              flat dense round icon="menu" aria-label="Menu"
              @click="abrir_menu = true" class="boton_menu q-mr-sm"
              v-if="!abrir_menu"
            />
            
            <q-toolbar-title class="texto_atd flex items-center">
              <span class="q-ml-md"> Asamblea Técnico Docente</span>
              <img src="/icons/libro.png" class="q-ml-md"> 
              
              <!-- Tu botón de usuario -->
              <q-btn flat no-caps class="boton_usuario">
                <q-icon name="account_circle" size="32px" class="q-mr-sm icono-usuario" />
                <span class="text-weight-medium texto-azul q-mr-xs">Usuario</span>
                <q-icon name="expand_more" size="18px" class="texto-azul" />
              </q-btn>
            </q-toolbar-title>

            <Menu/>  
          </div>
        </div>
      </q-toolbar>
    </q-header>

    <!-- AQUÍ ES DONDE CAMBIAN LAS PÁGINAS -->
    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup>
  import { ref, provide } from 'vue'
  import Menu from './components/Menu.vue';

  const abrir_menu = ref(true)
  provide("abrir_menu", abrir_menu)
</script>

<style>
/* Tus estilos del header aquí */
 .boton_menu { color: #101D3D; }
 .fondo_titulo { background-color: transparent !important; box-shadow: none !important; border-bottom: none !important; }
 .texto_atd { height: 10vh; max-height: 80px; color: #101D3D; font-size: 2rem; }
 .boton_usuario { position: absolute; right: 0; margin-right: 40px; }
</style>
