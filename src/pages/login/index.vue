<template>
  <!-- Fondo transparente, centrado vertical y horizontalmente -->
  <q-page class="flex flex-center q-pa-md">
    
    <!-- Tarjeta del Login (Más grande y centrada) -->
    <q-card class="login-card shadow-8 q-pa-xl">
      
      <!-- Encabezado: Logo y Títulos -->
      <div class="text-center q-mb-xl">
        <img src="/icons/libro.png" style="height: 80px;" class="q-mb-md" alt="ATD" />
        <div class="text-h4 text-weight-bold texto-titulo q-mb-sm">Iniciar Sesión</div>
        <div class="text-subtitle1 text-grey-7">Ingresa tus credenciales para continuar</div>
      </div>

      <!-- Formulario -->
      <q-form @submit.prevent="onSubmit" class="q-gutter-y-lg">
        
        <!-- Input Correo Electrónico -->
        <q-input
          v-model="email"
          label="Correo electrónico"
          type="email"
          outlined
          bg-color="blue-1"
          color="primary"
          class="input-custom"
          :rules="[val => !!val || 'El correo es obligatorio', val => /.+@.+\..+/.test(val) || 'Correo inválido']"
        >
          <template v-slot:prepend>
            <!-- Icono con fondo azul simulado -->
            <div class="icono-input flex flex-center">
              <q-icon name="email" color="white" size="20px" />
            </div>
          </template>
        </q-input>

        <!-- Input Contraseña -->
        <q-input
          v-model="password"
          label="Contraseña"
          :type="isPwd ? 'password' : 'text'"
          outlined
          bg-color="blue-1"
          color="primary"
          class="input-custom"
          :rules="[val => !!val || 'La contraseña es obligatoria']"
        >
          <template v-slot:prepend>
            <div class="icono-input flex flex-center">
              <q-icon name="lock" color="white" size="20px" />
            </div>
          </template>
          <template v-slot:append>
            <q-icon
              :name="isPwd ? 'visibility_off' : 'visibility'"
              class="cursor-pointer text-grey-6"
              @click="isPwd = !isPwd"
            />
          </template>
        </q-input>

        <!-- Botón de Ingresar -->
        <q-btn
          label="INGRESAR AL SISTEMA"
          type="submit"
          color="primary"
          class="full-width btn-login text-weight-bold q-mt-xl"
          rounded
          unelevated
          size="lg"
        />
      </q-form>

      <!-- Enlace a Registro -->
      <div class="text-center q-mt-xl text-subtitle1 text-grey-8">
        ¿No tienes cuenta? 
        <a href="/registro" class="texto-titulo text-weight-bold enlace-registro">
          Regístrate aquí
        </a>
      </div>

    </q-card>

  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

// Variables del formulario (con los datos de ejemplo de tu imagen)
const email = ref('admin@gmail.com')
const password = ref('12345678')
const isPwd = ref(true)

// Función que se ejecuta al enviar el formulario
const onSubmit = () => {
  console.log('Intentando iniciar sesión con:', email.value, password.value)
  // Aquí iría tu lógica de autenticación
}
</script>

<style scoped>
/* =========================================
   TARJETA PRINCIPAL
   ========================================= */
.login-card {
  width: 100%;
  max-width: 550px; /* Hace el cuadro más grande */
  border-radius: 24px; /* Bordes bien redondeados */
  background-color: #ffffff;
}

.texto-titulo {
  color: #101D3D; /* El azul oscuro de tu paleta */
}

/* =========================================
   ESTILOS DE LOS INPUTS
   ========================================= */
/* Hace que los inputs sean un poco más altos */
.input-custom :deep(.q-field__control) {
  height: 60px; 
}

/* El cuadradito azul a la izquierda del input */
.icono-input {
  background-color: #1976d2;
  width: 40px;
  height: 40px;
  border-radius: 8px;
  margin-left: -8px; /* Lo pega un poco al borde */
  margin-right: 8px;
}

/* =========================================
   BOTÓN
   ========================================= */
.btn-login {
  background-color: #1976d2 !important; 
  height: 56px;
  font-size: 1rem;
  letter-spacing: 0.5px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.btn-login:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(25, 118, 210, 0.3);
}

/* =========================================
   ENLACE DE REGISTRO
   ========================================= */
.enlace-registro {
  text-decoration: none;
}

.enlace-registro:hover {
  text-decoration: underline;
}
</style>