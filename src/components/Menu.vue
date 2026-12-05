<template>
      <q-drawer v-model="abrir_menu" show-if-above overlay bordered class="fondo_menu">

            <q-card class="card atd row justify-center fondo_menu opciones_items">
               <q-icon  size="2.5rem" name="fas fa-book-open" class="icono col-6">
               <h5 class="col-6  texto-atd">ATD</h5> 
               </q-icon> 
               <q-item-label header class="col-12 asamblea"> Asamblea Tecnico Docente </q-item-label>
           </q-card>
            <q-list>
               <q-item
               v-for="opcion in opciones_menu"
                   :key="opcion.label"
                   clickable
                   v-ripple
                   :to="opcion.link" class="opciones_items">
               <q-item-section avatar>
                   <q-icon :name="opcion.icon" />
               </q-item-section>
   
               <q-item-section>
                   <q-item-label>{{ opcion.label }}</q-item-label>
                   <q-item-label caption>{{ opcion.caption }}</q-item-label>
                   </q-item-section>
               </q-item>
           </q-list>
   
    </q-drawer>
</template>

<script setup>
import { inject } from 'vue';

    const abrir_menu= inject("abrir_menu")
    const opciones_menu = [
  {
    label: "Inicio",
    caption: "quasar.dev",
    icon: "school",
    link: "https://quasar.dev"
  },
  {
    label: "Materiales",
    caption: "github.com/quasarframework",
    icon: "code",
    link: "https://github.com/quasarframework"
  },
  {
    label: "Votaciones",
    caption: "chat.quasar.dev",
    icon: "chat",
    link: "https://chat.quasar.dev"
  },
  {
    label: "Calendario",
    caption: "forum.quasar.dev",
    icon: "record_voice_over",
    link: "https://forum.quasar.dev"
  },
  {
    label: "resultados",
    caption: "@quasarframework",
    icon: "rss_feed",
    link: "https://twitter.quasar.dev"
  },
  {
    label: "Administracion",
    caption: "@QuasarFramework",
    icon: "public",
    link: "https://facebook.quasar.dev"
  },

]
</script>
<style>
  .fondo_menu{
    background-color: #101D3D !important;
  }
  .opciones_items{
    color: white;
  }
  .asamblea{
    font-size: 1rem;
  }
</style>