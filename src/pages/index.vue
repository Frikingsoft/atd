<template>
  <q-page class="q-pa-md">
    
    <!-- Contenedor principal -->
    <div class="row justify-center">
      
      <!-- 1. Carrusel -->
      <div class="col-11">
        <Carrusel/>
      </div>

      <!-- 2. Tarjetas de Opciones -->
      <div class="col-11 q-mt-md">
        <Opciones />
      </div>

      <!-- 3. Sección de Novedades, Actividades y Tarjeta Promocional (5 - 5 - 2) -->
      <!-- Usamos q-mt-lg para dar un poco más de aire respecto a las opciones -->
      <div class="col-11 q-mt-lg row q-col-gutter-md">
        
        <!-- Novedades: 5 columnas -->
        <div class="col-12 col-md-5">
          <Novedades />
        </div>

        <!-- Actividades: 5 columnas -->
        <div class="col-12 col-md-5">
          <Actividades />
        </div>

        <!-- Tarjeta Promocional: 2 columnas -->
        <div class="col-12 col-md-2">
          <div class="promo-card full-height flex column flex-center q-pa-md">
            <q-icon name="diversity_3" size="64px" class="q-mb-md icono-promo" />
            
            <div class="text-center text-weight-bold texto-promo">
              Construyamos juntos una educación mejor
            </div>
            
            <div class="linea-curva q-mt-md"></div>
          </div>
        </div>

      </div>

    </div>

  </q-page>
</template>

<script setup>
  import Carrusel from '@/components/Carrusel.vue';
  import Opciones from '@/components/Opciones.vue';
  import Novedades from '@/components/Novedades.vue';
  import Actividades from '@/components/Actividades.vue';
</script>

<style scoped>
/* Estilos para la tarjeta de la derecha (Promocional) */
.promo-card {
  background-color: #E3F2FD; /* Azul muy clarito */
  border-radius: 16px;
  height: 100%;
  min-height: 250px; /* Para que no se vea muy chica si el texto es corto */
}

.icono-promo {
  color: #101D3D;
}

.texto-promo {
  color: #101D3D;
  font-size: 1rem;
  line-height: 1.2;
}

/* Efecto de línea curva dibujada a mano (CSS puro) */
.linea-curva {
  width: 80px;
  height: 20px;
  border-bottom: 3px solid #1976d2;
  border-radius: 50%;
  transform: rotate(-5deg);
}
</style>