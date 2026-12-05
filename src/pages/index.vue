<template>
  <q-layout view="lHh Lpr lFf">
    <q-header elevated>
      <q-toolbar>
        <q-btn
          flat
          dense
          round
          icon="menu"
          aria-label="Menu"
          @click="abrir_menu"
          
        />

        <q-toolbar-title class="flex flex-center">ATD Asamblea Técnico Docente</q-toolbar-title>

      
      </q-toolbar>
    </q-header>

   <Menu/>           


    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup>
  import { ref,provide } from 'vue'
import Menu from '../components/menu.vue';
  const abrir_menu=ref(true)
  provide("abrir_menu",abrir_menu)

</script>
<style scoped>

  .icono{
    background-color: red;
    
  }
  .atd{
    height: 130px;
  }
  .texto-atd{
    font-size: 2rem;
  }
</style>