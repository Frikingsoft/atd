<template>
  <q-card class="tarjeta-panel full-height">
    <!-- Cabecera -->
    <div class="row items-center justify-between q-pa-md border-bottom">
      <div class="row items-center text-weight-bold titulo-panel">
        <q-icon name="calendar_month" size="24px" class="q-mr-sm" />
        Próximas Actividades
      </div>
      <a href="#" class="enlace-ver-mas text-weight-medium flex items-center">
        Ver calendario <q-icon name="arrow_forward" size="16px" class="q-ml-xs" />
      </a>
    </div>

    <!-- Lista de Actividades (Línea de tiempo) -->
    <div class="q-pa-md">
      <div v-for="(item, index) in actividades" :key="index" class="row relative-position q-mb-md linea-tiempo">
        <!-- Punto de la línea de tiempo -->
        <div class="punto-timeline absolute" v-if="index !== actividades.length - 1"></div>
        
        <!-- Fecha -->
        <div class="fecha-actividad flex flex-center q-mr-md text-weight-bold">
          {{ item.fecha }}
        </div>
        
        <!-- Contenido -->
        <div class="col q-pb-sm">
          <div class="titulo-novedad text-weight-bold">{{ item.titulo }}</div>
          <div class="subtitulo-novedad text-grey-7">{{ item.descripcion }}</div>
        </div>
      </div>
    </div>
  </q-card>
</template>

<script setup>
import { ref } from 'vue';

const actividades = ref([
  {
    fecha: '10 Dic',
    titulo: 'Asamblea Departamental',
    descripcion: 'Lugar: Polo Tecnológico Melo'
  },
  {
    fecha: '15 Dic',
    titulo: 'Plazo para presentación de propuestas',
    descripcion: 'Dirigido a todos los docentes'
  },
  {
    fecha: '20 Dic',
    titulo: 'Votación de propuestas',
    descripcion: 'Modalidad en línea'
  }
]);
</script>

<style scoped>
.tarjeta-panel {
  background-color: #ffffff;
  border-radius: 16px;
  box-shadow: 0 4px 16px rgba(16, 29, 61, 0.06);
  border: 1px solid rgba(16, 29, 61, 0.04);
}

.border-bottom {
  border-bottom: 1px solid #f1f5f9;
}

.titulo-panel {
  font-size: 1.1rem;
  color: #101D3D;
}

.enlace-ver-mas {
  font-size: 0.85rem;
  color: #1976d2;
  text-decoration: none;
}

/* Estilos de la línea de tiempo */
.linea-timeline {
  padding-left: 10px; /* Espacio para la línea */
}

/* Línea vertical que conecta los items */
.linea-timeline::before {
  content: '';
  position: absolute;
  top: 20px;
  bottom: -10px; /* Se extiende hacia el siguiente */
  left: 0;
  width: 2px;
  background-color: #E2E8F0;
}

/* El último item no tiene línea hacia abajo */
.linea-timeline:last-child::before {
  display: none;
}

/* Punto azul en la línea */
.punto-timeline {
  left: -4px; /* Centrado en la línea de 2px */
  top: 15px;
  width: 10px;
  height: 10px;
  background-color: #1976d2;
  border-radius: 50%;
  z-index: 1;
}

.fecha-actividad {
  background-color: #F8FAFC; /* Gris muy clarito */
  border: 1px solid #E2E8F0;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 0.8rem;
  color: #101D3D;
  min-width: 65px;
}

.titulo-novedad {
  font-size: 0.9rem;
  color: #101D3D;
  line-height: 1.2;
  margin-bottom: 4px;
}

.subtitulo-novedad {
  font-size: 0.8rem;
  line-height: 1.3;
}
</style>