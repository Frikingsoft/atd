<template>
  <q-layout view="lHh Lpr lFf">
    <q-header class="fondo_titulo">
  
      <q-toolbar> 
        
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
          | <span class="q-ml-md q-mr-md">ATD</span> | 
          <span class="q-ml-md"> Asamblea Técnico Docente</span>
          
          <q-btn flat no-caps class="boton_usuario">
            <q-icon name="account_circle" size="32px" class="q-mr-sm icono-usuario" />
            <span class="text-weight-medium texto-azul q-mr-xs">Usuario</span>
            <q-icon name="expand_more" size="18px" class="texto-azul" />

       
            <q-menu fit class="menu-desplegable">
              <q-list style="min-width: 150px">
                <!-- Opción Iniciar Sesión -->
                <q-item clickable v-close-popup @click="iniciarSesion">
                  <q-item-section>Iniciar sesión</q-item-section>
                </q-item>
                
           
                <q-item clickable v-close-popup @click="irARegistro">
                  <q-item-section>Registro</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
         

          </q-btn>
       
        </q-toolbar-title>

        <Menu/>           
      </q-toolbar>
    </q-header>

    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup>
  import { ref,provide } from 'vue'
import Menu from '../components/Menu.vue';
  const abrir_menu=ref(true)
  provide("abrir_menu",abrir_menu)

</script>
<style >
  
 .boton_menu{
 
  color: #101D3D;
 }
  .atd{
    height: 130px;
  }
  .fondo_titulo{
    background-color: transparent !important;
     box-shadow: none !important; 
    border-bottom: none !important;
  }
  .texto-atd{
    font-size: 2rem;
  }
  .texto_atd{
    height: 10vh;
    max-height: 80px;
    color: #101D3D;
    font-size: 2rem;
    
  }
  .boton_usuario{
    position: absolute;
    right: 0;
    margin-right: 40px;

  }
</style>