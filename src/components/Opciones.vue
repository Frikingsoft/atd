<template>
  <div class="row q-col-gutter-md justify-center">
    <!-- v-for para generar las tarjetas -->
    <div 
      class="col-12 col-sm-6 col-md-3" 
      v-for="(opcion, index) in opciones" 
      :key="index"
    >
      <q-card class="tarjeta-opcion cursor-pointer" @click="irA(opcion.link)">
        
        <q-card-section class="q-pa-md">
          <!-- Icono con fondo celeste -->
          <div class="icono-contenedor q-mb-md">
            <q-icon :name="opcion.icono" size="28px" class="icono-azul" />
          </div>

          <!-- Título -->
          <div class="titulo-tarjeta q-mb-sm">
            {{ opcion.titulo }}
          </div>

          <!-- Contenedor de descripción y botón de flecha -->
          <div class="row justify-between items-end">
            <!-- Descripción -->
            <div class="col-9 subtitulo-tarjeta">
              {{ opcion.descripcion }}
            </div>
            
            <!-- Botón de la flecha -->
            <div class="col-3 flex justify-end">
              <div class="boton-flecha flex flex-center">
                <q-icon name="arrow_forward" size="18px" />
              </div>
            </div>
          </div>
        </q-card-section>

      </q-card>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();

const opciones = ref([
  {
    titulo: 'Materiales',
    descripcion: 'Consultá y descargá documentos',
    icono: 'description',
    link: '/materiales'
  },
  {
    titulo: 'Votaciones',
    descripcion: 'Participá en las votaciones de la ATD',
    icono: 'how_to_vote',
    link: '/votaciones'
  },
  {
    titulo: 'Calendario',
    descripcion: 'Conocé las fechas importantes',
    icono: 'calendar_month',
    link: '/calendario'
  },
  {
    titulo: 'Resultados',
    descripcion: 'Visualizá los resultados de las votaciones',
    icono: 'bar_chart',
    link: '/resultados'
  }
]);

const irA = (link) => {
  router.push(link);
};
</script>

<style scoped>
/* Estilos de la tarjeta */
.tarjeta-opcion {
  background-color: #ffffff;
  border-radius: 16px;
  overflow: hidden; 
  position: relative;
  height: 100%; 
  
  /* 1. Sombra suave y moderna (azulada oscura con transparencia) */
  box-shadow: 0 4px 16px rgba(16, 29, 61, 0.06); 
  
  /* 2. Transición para que el hover sea fluido */
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  
  /* Borde sutil para darle definición sobre el fondo claro */
  border: 1px solid rgba(16, 29, 61, 0.04);
}

/* Efecto al pasar el mouse */
.tarjeta-opcion:hover {
  transform: translateY(-6px); /* Se eleva un poco más */
  /* Sombra un poco más grande y notoria al hacer hover */
  box-shadow: 0 12px 28px rgba(16, 29, 61, 0.12); 
}

/* Borde inferior azul */
.tarjeta-opcion::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 4px;
  background-color: #1976d2;
}

/* Contenedor del icono redondo */
.icono-contenedor {
  width: 50px;
  height: 50px;
  background-color: #e3f2fd;
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
}

.icono-azul {
  color: #1976d2;
}

/* Textos */
.titulo-tarjeta {
  font-size: 1.25rem;
  font-weight: 700;
  color: #101D3D;
}

.subtitulo-tarjeta {
  font-size: 0.85rem;
  color: #64748b;
  line-height: 1.2;
}

/* Botón de flecha */
.boton-flecha {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: #e3f2fd;
  color: #1976d2;
  transition: background-color 0.2s ease, transform 0.2s ease;
}

.tarjeta-opcion:hover .boton-flecha {
  background-color: #bbdefb;
  transform: translateX(2px); /* La flechita se mueve un poquito a la derecha */
}
</style>