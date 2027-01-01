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

    <!-- Cargando -->
    <div v-if="cargando" class="column items-center justify-center q-pa-xl">
      <q-spinner color="primary" size="32px" />
      <div class="text-grey-7 q-mt-sm">
        Cargando actividades...
      </div>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="column items-center justify-center q-pa-lg">
      <q-icon name="error_outline" color="negative" size="32px" />

      <div class="text-grey-7 text-center q-mt-sm">
        No se pudieron cargar las actividades.
      </div>

      <q-btn flat dense color="primary" label="Reintentar" class="q-mt-sm" @click="cargarActividades" />
    </div>

    <!-- Sin actividades -->
    <div v-else-if="!actividades.length" class="column items-center justify-center q-pa-xl">
      <q-icon name="calendar_month" size="40px" color="grey-5" />

      <div class="text-grey-7 text-center q-mt-sm">
        No hay próximas actividades.
      </div>
    </div>

    <!-- Lista de actividades -->
    <div v-else class="q-pa-md">
      <div v-for="(item, index) in actividades" :key="item.id" class="row relative-position q-mb-md linea-timeline">
        <div class="punto-timeline absolute" v-if="index !== actividades.length - 1"></div>

        <div class="fecha-actividad flex flex-center q-mr-md text-weight-bold">
          {{ item.fecha }}
        </div>

        <div class="col q-pb-sm">
          <div class="titulo-novedad text-weight-bold">
            {{ item.titulo }}
          </div>

          <div class="subtitulo-novedad text-grey-7">
            {{ item.descripcion }}
          </div>
        </div>
      </div>
    </div>
  </q-card>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import api from '@/services/api';

const actividades = ref([]);
const cargando = ref(false);
const error = ref(false);

async function cargarActividades() {
  cargando.value = true;
  error.value = false;

  try {
    const { data } = await api.get('/eventos/proximos?limite=5');

    actividades.value = (data.eventos || []).map(evento => ({
      id: evento._id,
      fecha: formatearFecha(evento.fecha),
      titulo: evento.titulo,
      descripcion: obtenerDescripcion(evento)
    }));

  } catch (err) {
    console.error('Error al cargar próximas actividades:', err);

    actividades.value = [];
    error.value = true;

  } finally {
    cargando.value = false;
  }
}

function formatearFecha(fecha) {
  if (!fecha) return '--';

  return new Date(fecha).toLocaleDateString('es-UY', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC'
  }).replace('.', '');
}

function obtenerDescripcion(evento) {
  const partes = [];

  if (evento.descripcion) {
    partes.push(evento.descripcion);
  }

  if (evento.lugar) {
    partes.push(`Lugar: ${evento.lugar}`);
  }

  if (evento.modalidad) {
    const modalidades = {
      presencial: 'Presencial',
      virtual: 'Virtual',
      hibrida: 'Híbrida'
    };

    partes.push(`Modalidad: ${modalidades[evento.modalidad] || evento.modalidad}`);
  }

  return partes.join(' · ');
}

onMounted(() => {
  cargarActividades();
});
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
  padding-left: 10px;
  /* Espacio para la línea */
}

/* Línea vertical que conecta los items */
.linea-timeline::before {
  content: '';
  position: absolute;
  top: 20px;
  bottom: -10px;
  /* Se extiende hacia el siguiente */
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
  left: -4px;
  /* Centrado en la línea de 2px */
  top: 15px;
  width: 10px;
  height: 10px;
  background-color: #1976d2;
  border-radius: 50%;
  z-index: 1;
}

.fecha-actividad {
  background-color: #F8FAFC;
  /* Gris muy clarito */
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