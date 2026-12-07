<template>
      <q-drawer v-model="abrir_menu" show-if-above bordered class="fondo_menu">

            <q-card class="card row justify-center menu_atd opciones_items">
                <h4 class="col-12 flex flex-center q-mb-none q-mt-md">
                <img src="/icons/libro.png" class="q-mr-sm"> ATD
              </h4> 
                       
              <q-item-label header class="col-12 asamblea flex flex-center q-pa-none q-mt-sm q-mb-md"> 
                Asamblea Tecnico Docente 
              </q-item-label>
           </q-card>
           
            <q-list class="lista">
              <q-btn round color="transparent" icon="fas fa-caret-left" size="12px" class="boton_cerrar" @click="abrir_menu=false"/>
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
   
    icon: "fas fa-home",
    link: "/"
  },
  {
    label: "Materiales",
   
    icon: "fas fa-file-zipper",
    link: "https://github.com/quasarframework"
  },
  {
    label: "Votaciones",
   
    icon: "fas fa-check-to-slot",
    link: "https://chat.quasar.dev"
  },
  {
    label: "Calendario",
   
    icon: "fas fa-calendar-days",
    link: "https://forum.quasar.dev"
  },
  {
    label: "resultados",
   
    icon: "fas fa-chart-column",
    link: "https://twitter.quasar.dev"
  },
  {
    label: "Administracion",
  
    icon: "fas fa-solid fa-gear",
    link: "https://facebook.quasar.dev"
  },

]
</script>
<style>
  .fondo_menu{
    background-color: #101D3D !important;
     box-shadow: 1px 1px 1px rgb(73, 73, 73),2px 2px 2px rgb(255, 255, 255),
  3px 3px 3px rgb(42, 41, 41),4px 4px 2px rgb(255, 255, 255),5px 5px 2px rgb(15, 15, 15);
  }
  .menu_atd{
    background-color: transparent;
   
  }
  .opciones_items{
    color: white;
  }

  .asamblea{
    font-size: 1rem;
   
  }
   .boton_cerrar {
    position: absolute;    
    top: 50%;              
    transform: translateY(-50%);
    right: 0px;           
    z-index: 10;             
  }
 
  .lista{
     border-top:2px solid  white;
  }
</style>