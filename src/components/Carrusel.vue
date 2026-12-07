<template>
  <div class="carrusel-wrapper">
    <q-carousel
      v-model="slide"
      animated
      arrows
      navigation
      infinite
      :autoplay="5000" 
      control-color="primary"
      class="mi-carrusel shadow-2 q-ma-md"
    >
      <!-- Iteramos sobre el array de imágenes -->
      <q-carousel-slide
        v-for="(item, index) in imagenes"
        :key="index"
        :name="index"
        class="q-pa-none"
      >
        <!-- Contenedor de 12 columnas -->
        <div class="row fit items-center full-height relative-position">
          
          <!-- 6 Columnas para el Texto (Izquierda) -->
          <div class="col-12 col-md-6 q-pa-xl bg-texto flex column justify-center">
            <!-- Línea azul decorativa -->
            <div class="linea-azul q-mb-md"></div>
            
            <h2 class="titulo q-mt-none q-ml-md q-mb-sm">{{ item.nombre }}</h2>
            <p class="subtitulo q-mb-none">{{ item.texto }}</p>
          </div>

          <!-- 6 Columnas para la Imagen (Derecha) -->
          <!-- Agregamos flex y justify-center para centrar la imagen -->
          <div class="col-12 col-md-6 full-height relative-position overflow-hidden flex justify-center items-center">
            <img 
              :src="item.imagen" 
              class="imagen-real"
              alt="Imagen del carrusel"
            />
          </div>

        </div>
      </q-carousel-slide>
    </q-carousel>
  </div>
</template>

<script setup>
import { ref } from 'vue';

// Estado para controlar el slide actual
const slide = ref(0);

// Array de datos
const imagenes = ref([
  {
    texto: "Un espacio de participación, análisis y propuestas para una educación de calidad.",
    nombre: "Asamblea Técnico Docente",
    imagen: "/imagenes/atd.png", 
    url: "/"
  },
  {
    texto: "Accede a todos los materiales y documentos necesarios para tu labor diaria.",
    nombre: "Materiales de Estudio",
    imagen: "/imagenes/estudio.png", 
    url: "/materiales"
  },
  {
    texto: "Participa en las votaciones y toma decisiones importantes para la institución.",
    nombre: "Votaciones 2026",
    imagen: "/imagenes/votaciones.png", 
    url: "/votaciones"
  }
]);
</script>

<style scoped>
.carrusel-wrapper {
  width: 100%;
  max-width: 100%;
  padding: 0;
}

.mi-carrusel {
  height: 300px; /* Usamos height fijo en vez de max-height para que no colapse */
  border-radius: 12px; 
  overflow: hidden;
  background-color: #ECF1FE;

}

/* Estilos de la sección de texto */
.bg-texto {
  background-color: #ECF1FE; 
  height: 100%;
  color: #101D3D;
}

.linea-azul {
  width: 45px;
  height: 4px;
  background-color: #1D4ED8; 
  border-radius: 2px;
}

.titulo {
  font-size: 2.6rem; 
  font-weight: 800;
  color: #101D3D; 
  line-height: 1.1;
  letter-spacing: -0.5px; 
}

.subtitulo {
  font-size: 1.15rem;
  color: #101D3D; 
  line-height: 1.5;
  max-width: 95%;
}

/* =========================================
   NUEVOS ESTILOS PARA LA IMAGEN
   ========================================= */
.imagen-real {
  width: 100%;
  height: 100%;
  /* CAMBIO CLAVE: 'contain' muestra la imagen completa sin recortarla */
  object-fit: contain; 
  object-position: center; 
  /* Un pequeño padding para que no toque los bordes si no quieres */
  padding: 10px; 
}

/* Ajustes responsivos para celulares */
@media (max-width: 599px) {
  .mi-carrusel {
    height: auto;
    min-height: 450px; /* Damos más altura en celular porque el texto y la imagen van uno sobre otro */
  }
  .titulo {
    font-size: 1.8rem;
  }
  .subtitulo {
    font-size: 1rem;
  }
  .bg-texto {
    padding: 2rem !important; 
  }
  .imagen-real {
    min-height: 200px; 
    padding-bottom: 20px;
  }
}
</style>