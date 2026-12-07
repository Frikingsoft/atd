<template>
  <q-card class="tarjeta-panel full-height">
    <!-- Cabecera -->
    <div class="row items-center justify-between q-pa-md border-bottom">
      <div class="row items-center text-weight-bold titulo-panel">
        <q-icon name="campaign" size="24px" class="q-mr-sm" />
        Novedades
      </div>
      <a href="#" class="enlace-ver-mas text-weight-medium flex items-center">
        Ver todas <q-icon name="arrow_forward" size="16px" class="q-ml-xs" />
      </a>
    </div>

    <!-- Lista de Novedades -->
    <div class="q-pa-md q-gutter-y-md">
      <div v-for="(item, index) in novedades" :key="index" class="row items-start">
        <!-- Fecha -->
        <div class="fecha-badge flex column flex-center q-mr-md">
          <span class="dia">{{ item.dia }}</span>
          <span class="mes">{{ item.mes }}</span>
        </div>
        
        <!-- Contenido -->
        <div class="col">
          <div class="titulo-novedad text-weight-bold">{{ item.titulo }}</div>
          <div class="subtitulo-novedad text-grey-7">{{ item.descripcion }}</div>
        </div>
      </div>
    </div>
  </q-card>
</template>

<script setup>
import { ref } from 'vue';

const novedades = ref([
  {
    dia: '03',
    mes: 'Dic',
    titulo: 'Convocatoria a Asamblea General',
    descripcion: 'Se realizará el próximo 10 de diciembre de 2026.'
  },
  {
    dia: '28',
    mes: 'Nov',
    titulo: 'Nuevo material: Planes y Programas 2026',
    descripcion: 'Disponible en la sección Materiales.'
  },
  {
    dia: '20',
    mes: 'Nov',
    titulo: 'Resultados de la última votación',
    descripcion: 'Consultar en la sección Resultados.'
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

.fecha-badge {
  background-color: #F0F4FF; /* Azul muy clarito */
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
  line-height: 1.3;
}
</style>