<template>
  <q-drawer v-model="abrir_menu" show-if-above class="fondo_menu">

    <div class="column full-height no-wrap">
      
      <!-- PARTE SUPERIOR: Menú principal -->
      <div class="col-auto">
        <q-card class="card row justify-center menu_atd opciones_items">
            <h4 class="col-12 flex flex-center q-mb-none q-mt-md">
            <img src="/icons/libro.png" class="q-mr-sm"> ATD
          </h4> 
                   
          <q-item-label header class="col-12 asamblea flex flex-center q-pa-none q-mt-sm q-mb-md"> 
            Asamblea Tecnico Docente 
          </q-item-label>
        </q-card>
       
        <q-list>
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
      </div>

      <!-- PARTE MEDIA: Subsistemas -->
      <!-- 1. Quitamos el 'q-px-md' de este contenedor -->
      <div class="col seccion-subsistemas">
        <!-- 2. Le agregamos 'q-px-md' al título para mantener la alineación -->
        <div class="text-subtitle2 text-grey-4 q-mb-sm q-px-md text-weight-bold">Subsistema</div>
        
        <q-list>
          <q-item
            v-for="sub in subsistemas"
            :key="sub.nombre"
            clickable
            v-ripple
            :to="sub.url"
            class="sub-item"
            active-class="sub-item-activo"
          >
            <q-item-section avatar style="min-width: 32px;">
               <q-icon :name="sub.logo" size="20px" />
            </q-item-section>
            <q-item-section class="text-weight-medium">
              {{ sub.nombre }}
            </q-item-section>
          </q-item>
        </q-list>
      </div>

      <!-- PARTE INFERIOR: Logo ANEP -->
      <div class="col-auto q-pa-md flex items-center q-mt-auto">
        <img src="/icons/anep.png" style="height: 45px; object-fit: contain;" class="q-mr-md" alt="ANEP">
        
        <div class="flex column">
          <div class="text-h6 text-white text-weight-bold" style="line-height: 1;">ANEP</div>
          <div class="text-caption text-grey-4" style="font-size: 0.65rem; line-height: 1.2;">
            Administración Nacional<br>de Educación Pública
          </div>
        </div>
      </div>

    </div>

  </q-drawer>
</template>

<script setup>
import { inject } from 'vue';

const abrir_menu = inject("abrir_menu")

const subsistemas = [
  {nombre:"Primaria", logo:"fas fa-graduation-cap", url:"/primaria"},
  {nombre:"Secundaria", logo:"fas fa-book-open", url:"/secundaria"},
  {nombre:"UTU", logo:"fas fa-cog", url:"/utu"}
]

const opciones_menu = [
  { label: "Inicio", icon: "fas fa-home", link: "/" },
  { label: "Materiales", icon: "fas fa-file-zipper", link: "/materiales" },
  { label: "Votaciones", icon: "fas fa-check-to-slot", link: "/votaciones" },
  { label: "Calendario", icon: "fas fa-calendar-days", link: "/calendario" },
  { label: "resultados", icon: "fas fa-chart-column", link: "/resultados" },
  { label: "Administracion", icon: "fas fa-solid fa-gear", link: "/administracion" },
]
</script>

<style>
  .fondo_menu {
    background-color: #101D3D !important;
    box-shadow: 1px 1px 1px rgb(73, 73, 73),2px 2px 2px rgb(255, 255, 255),
    3px 3px 3px rgb(42, 41, 41),4px 4px 2px rgb(255, 255, 255),5px 5px 2px rgb(15, 15, 15);
  }
  
  .menu_atd {
    background-color: transparent;
    box-shadow: none !important;
    border: none !important;
  }
  
  .opciones_items {
    color: white;
  }

  .asamblea {
    font-size: 1rem;
  }
  
  .boton_cerrar {
    position: absolute;    
    top: 50%;              
    transform: translateY(-50%);
    right: 0px;           
    z-index: 10;             
  }

  .seccion-subsistemas {
    margin-top: 100px; 
  }

  .sub-item {
    color: white;
    /* Opcional: si quieres que el fondo azul respete un poquito el borde del drawer, 
       puedes agregar un padding lateral aquí, pero al quitarlo en el html, ya ocupa el 100% */
  }

  .sub-item:hover {
    background-color: rgba(255, 255, 255, 0.1);
  }

  .sub-item-activo {
    background-color: #2563EB !important; 
    color: white !important;
  }
</style>