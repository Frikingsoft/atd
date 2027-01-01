
<template>
  <q-card class="tarjeta-panel full-height">

    <!-- Cabecera -->
    <div class="row items-center justify-between q-pa-md border-bottom">
      <div class="row items-center text-weight-bold titulo-panel">
        <q-icon name="campaign" size="24px" class="q-mr-sm" />
        Novedades
      </div>

      <div class="texto-cantidad text-grey-6">
        {{ novedades.length }} publicaciones
      </div>
    </div>

    <!-- Cargando -->
    <div
      v-if="cargando"
      class="column items-center justify-center q-pa-xl"
    >
      <q-spinner color="primary" size="32px" />
      <div class="text-grey-7 q-mt-sm">
        Cargando novedades...
      </div>
    </div>

    <!-- Error -->
    <div
      v-else-if="error"
      class="column items-center justify-center q-pa-lg"
    >
      <q-icon name="error_outline" color="negative" size="32px" />

      <div class="text-grey-7 text-center q-mt-sm">
        No se pudieron cargar las novedades.
      </div>

      <q-btn
        flat
        dense
        color="primary"
        label="Reintentar"
        class="q-mt-sm"
        @click="cargarNovedades"
      />
    </div>

    <!-- Sin novedades -->
    <div
      v-else-if="!novedades.length"
      class="column items-center justify-center q-pa-xl"
    >
      <q-icon
        name="campaign"
        size="40px"
        color="grey-5"
      />

      <div class="text-grey-7 text-center q-mt-sm">
        Todavía no hay novedades publicadas.
      </div>
    </div>

    <!-- Lista de novedades -->
    <div
      v-else
      class="q-pa-md q-gutter-y-md"
    >
      <div
        v-for="item in novedades"
        :key="item._id"
        class="row items-start"
      >

        <!-- Fecha -->
        <div class="fecha-badge flex column flex-center q-mr-md">
          <span class="dia">
            {{ obtenerDia(item) }}
          </span>

          <span class="mes">
            {{ obtenerMes(item) }}
          </span>
        </div>

        <!-- Contenido -->
        <div class="col">

          <div class="titulo-novedad text-weight-bold">
            {{ item.titulo }}
          </div>

          <div class="subtitulo-novedad text-grey-7">
            {{ item.contenido }}
          </div>

          <!-- Enlace de acción -->
          <div
            v-if="item.enlaceAccion"
            class="q-mt-xs"
          >
            <q-btn
              flat
              dense
              no-caps
              color="primary"
              :label="item.textoEnlace || 'Ver más'"
              icon-right="arrow_forward"
              class="q-pa-none"
              @click="abrirEnlace(item.enlaceAccion)"
            />
          </div>

        </div>

      </div>
    </div>

  </q-card>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import api from '@/services/api';

const router = useRouter();

const novedades = ref([]);
const cargando = ref(false);
const error = ref(false);

async function cargarNovedades() {
  cargando.value = true;
  error.value = false;

  try {
    const { data } = await api.get('/novedades?limite=5');

    novedades.value = data.novedades || [];

  } catch (err) {
    console.error('Error al cargar novedades:', err);

    error.value = true;
    novedades.value = [];

  } finally {
    cargando.value = false;
  }
}

function obtenerFecha(item) {
  return item.fechaEvento || item.createdAt;
}

function obtenerDia(item) {
  const fecha = obtenerFecha(item);

  if (!fecha) return '--';

  return new Date(fecha).toLocaleDateString('es-UY', {
    day: '2-digit',
    timeZone: 'UTC'
  });
}

function obtenerMes(item) {
  const fecha = obtenerFecha(item);

  if (!fecha) return '';

  return new Date(fecha).toLocaleDateString('es-UY', {
    month: 'short',
    timeZone: 'UTC'
  }).replace('.', '');
}

function abrirEnlace(enlace) {
  if (!enlace) return;

  if (enlace.startsWith('http://') || enlace.startsWith('https://')) {
    window.open(enlace, '_blank', 'noopener,noreferrer');
    return;
  }

  router.push(enlace);
}

onMounted(() => {
  cargarNovedades();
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

.texto-cantidad {
  font-size: 0.75rem;
}

.fecha-badge {
  background-color: #F0F4FF;
  border-radius: 8px;
  width: 48px;
  height: 48px;
  flex-shrink: 0;
}

.dia {
  font-weight: 800;
  color: #101D3D;
  line-height: 1;
  font-size: 1.1rem;
}

.mes {
  font-size: 0.75rem;
  color: #64748b;
  text-transform: capitalize;
}

.titulo-novedad {
  font-size: 0.9rem;
  color: #101D3D;
  line-height: 1.2;
  margin-bottom: 4px;
}

.subtitulo-novedad {
  font-size: 0.8rem;
  line-height: 1.4;
  white-space: pre-line;
  overflow-wrap: anywhere;
}
</style>
