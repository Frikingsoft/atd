<template>
  <q-page class="flex flex-center q-pa-md">
    <!-- 1. Cambiamos a q-pa-lg para reducir el relleno interno -->
    <q-card class="login-card shadow-8 q-pa-lg">
      <!-- 2. Reducimos el margen inferior del encabezado a q-mb-md y el logo a 60px -->
      <div class="text-center q-mb-md">
        <img src="/icons/libro.png" style="height: 60px" class="q-mb-sm" alt="ATD" />
        <div class="text-h4 text-weight-bold texto-titulo q-mb-xs">Crear Cuenta</div>
        <div class="text-subtitle1 text-grey-7">Completa tus datos para registrarte</div>
      </div>

      <!-- 3. Reducimos el espacio entre inputs de q-gutter-y-lg a q-gutter-y-md -->
      <q-form @submit.prevent="onSubmit" class="q-gutter-y-md">
        <q-input v-model="nombre" label="Nombre" outlined bg-color="blue-1" color="primary" class="input-custom"
          :rules="[(val) => !!val?.trim() || 'El nombre es obligatorio']">
          <template v-slot:prepend>
            <div class="icono-input flex flex-center">
              <q-icon name="person" color="white" size="20px" />
            </div>
          </template>
        </q-input>

        <q-input v-model="apellido" label="Apellido" outlined bg-color="blue-1" color="primary" class="input-custom"
          :rules="[(val) => !!val?.trim() || 'El apellido es obligatorio']">
          <template v-slot:prepend>
            <div class="icono-input flex flex-center">
              <q-icon name="person" color="white" size="20px" />
            </div>
          </template>
        </q-input>

        <q-input v-model="cedula" label="Cédula de identidad" outlined bg-color="blue-1" color="primary"
          class="input-custom" maxlength="8" inputmode="numeric" mask="########" :rules="[
            (val) => !!val || 'La cédula es obligatoria',
            (val) => /^\d{8}$/.test(val) || 'Debe contener exactamente 8 números',
            (val) => validarCedulaUruguaya(val) || 'El dígito verificador no es válido'
          ]">
          <template v-slot:prepend>
            <div class="icono-input flex flex-center">
              <q-icon name="badge" color="white" size="20px" />
            </div>
          </template>
        </q-input>

        <q-input v-model="email" label="Correo electrónico" type="email" outlined bg-color="blue-1" color="primary"
          class="input-custom" :rules="[
            (val) => !!val || 'El correo es obligatorio',
            (val) => /.+@.+\..+/.test(val) || 'Correo inválido',
          ]">
          <template v-slot:prepend>
            <div class="icono-input flex flex-center">
              <q-icon name="email" color="white" size="20px" />
            </div>
          </template>
        </q-input>

        <q-input v-model="institucion" label="Institución" outlined bg-color="blue-1" color="primary"
          class="input-custom">
          <template v-slot:prepend>
            <div class="icono-input flex flex-center">
              <q-icon name="school" color="white" size="20px" />
            </div>
          </template>
        </q-input>

        <q-select v-model="departamento" label="Departamento" outlined bg-color="blue-1" color="primary"
          class="input-custom" :options="departamentosUruguay" emit-value map-options clearable :rules="[
            (val) => !!val || 'Debes seleccionar un departamento'
          ]">
          <template v-slot:prepend>
            <div class="icono-input flex flex-center">
              <q-icon name="location_on" color="white" size="20px" />
            </div>
          </template>
        </q-select>

        <q-input v-model="password" label="Contraseña" :type="isPwd ? 'password' : 'text'" outlined bg-color="blue-1"
          color="primary" class="input-custom" :rules="reglasPassword">
          <template v-slot:prepend>
            <div class="icono-input flex flex-center">
              <q-icon name="lock" color="white" size="20px" />
            </div>
          </template>
          <template v-slot:append>
            <q-icon :name="isPwd ? 'visibility_off' : 'visibility'" class="cursor-pointer text-grey-6"
              @click="isPwd = !isPwd" />
          </template>
        </q-input>

        <q-input v-model="confirmPassword" label="Confirmar contraseña" :type="isPwdConfirm ? 'password' : 'text'"
          outlined bg-color="blue-1" color="primary" class="input-custom" :rules="[
            (val) => !!val || 'Debes confirmar la contraseña',
            (val) => val === password || 'Las contraseñas no coinciden',
          ]">
          <template v-slot:prepend>
            <div class="icono-input flex flex-center">
              <q-icon name="lock_reset" color="white" size="20px" />
            </div>
          </template>
          <template v-slot:append>
            <q-icon :name="isPwdConfirm ? 'visibility_off' : 'visibility'" class="cursor-pointer text-grey-6"
              @click="isPwdConfirm = !isPwdConfirm" />
          </template>
        </q-input>

        <div v-if="errorRegistro" class="text-negative text-center">
          {{ errorRegistro }}
        </div>

        <div v-if="registroExitoso" class="text-positive text-center">
          {{ registroExitoso }}
        </div>

        <!-- 4. Reducimos el margen superior del botón de q-mt-xl a q-mt-lg -->
        <q-btn label="REGISTRARSE" type="submit" color="primary" class="full-width btn-login text-weight-bold q-mt-lg"
          rounded unelevated size="lg" :loading="cargando" :disable="cargando" />
      </q-form>

      <!-- 5. Reducimos el margen superior del texto final -->
      <div class="text-center q-mt-md text-subtitle2 text-grey-8">
        ¿Ya tienes cuenta?
        <router-link to="/login" class="texto-titulo text-weight-bold enlace-registro">
          Inicia sesión aquí
        </router-link>
      </div>
    </q-card>
  </q-page>
</template>

<script setup>

import { ref } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "../../stores/auth";

const router = useRouter();
const authStore = useAuthStore();

const nombre = ref("");
const apellido = ref("");
const cedula = ref("");
const email = ref("");
const institucion = ref("");
const departamento = ref("");
const password = ref("");
const confirmPassword = ref("");

const isPwd = ref(true);
const isPwdConfirm = ref(true);

const cargando = ref(false);
const errorRegistro = ref("");
const registroExitoso = ref("");

const departamentosUruguay = [
  "Artigas",
  "Canelones",
  "Cerro Largo",
  "Colonia",
  "Durazno",
  "Flores",
  "Florida",
  "Lavalleja",
  "Maldonado",
  "Montevideo",
  "Paysandú",
  "Río Negro",
  "Rivera",
  "Rocha",
  "Salto",
  "San José",
  "Soriano",
  "Tacuarembó",
  "Treinta y Tres"
];

// Validación de cédula uruguaya
const validarCedulaUruguaya = (cedula) => {
  if (
    typeof cedula !== "string" ||
    !/^\d{8}$/.test(cedula)
  ) {
    return false;
  }

  const pesos = [2, 9, 8, 7, 6, 3, 4];

  const suma = pesos.reduce(
    (total, peso, index) =>
      total + Number(cedula[index]) * peso,
    0
  );

  const digitoVerificador = (10 - (suma % 10)) % 10;

  return Number(cedula[7]) === digitoVerificador;
};

const reglasPassword = [
  (val) => !!val || "La contraseña es obligatoria",
  (val) => val.length >= 8 || "Debe tener al menos 8 caracteres",
  (val) => /[A-Z]/.test(val) || "Debe incluir al menos una mayúscula",
  (val) => /[a-z]/.test(val) || "Debe incluir al menos una minúscula",
  (val) => /[0-9]/.test(val) || "Debe incluir al menos un número",
  (val) => /[^A-Za-z0-9]/.test(val) || "Debe incluir al menos un carácter especial",
];

const onSubmit = async () => {
  errorRegistro.value = "";
  registroExitoso.value = "";

  if (!validarCedulaUruguaya(cedula.value)) {
    errorRegistro.value =
      "La cédula debe contener 8 números y tener un dígito verificador válido.";
    return;
  }

  if (!departamentosUruguay.includes(departamento.value)) {
    errorRegistro.value = "Debes seleccionar un departamento válido.";
    return;
  }

  if (password.value !== confirmPassword.value) {
    errorRegistro.value = "Las contraseñas no coinciden";
    return;
  }

  cargando.value = true;

  try {
    const respuesta = await authStore.register({
      nombre: nombre.value.trim(),
      apellido: apellido.value.trim(),
      cedula: cedula.value,
      email: email.value.trim(),
      password: password.value,
      institucion: institucion.value.trim(),
      departamento: departamento.value,
    });

    registroExitoso.value =
      respuesta.mensaje +
      ". Tu cuenta está pendiente de habilitación por un administrador.";

    nombre.value = "";
    apellido.value = "";
    cedula.value = "";
    email.value = "";
    institucion.value = "";
    departamento.value = "";
    password.value = "";
    confirmPassword.value = "";

    setTimeout(() => {
      router.push("/login");
    }, 3000);

  } catch (error) {
    errorRegistro.value =
      error.response?.data?.mensaje ||
      "No se pudo completar el registro. Verificá la conexión con el servidor.";
  } finally {
    cargando.value = false;
  }
};

</script>

<style scoped>
.login-card {
  width: 100%;
  max-width: 500px;
  /* Lo hice un poquito más angosto también, de 550 a 500 */
  border-radius: 20px;
  background-color: #ffffff;
}

.texto-titulo {
  color: #101d3d;
}

/* 6. Reducimos la altura de los inputs de 60px a 50px */
.input-custom :deep(.q-field__control) {
  height: 50px;
}

/* Ajustamos el tamaño del icono para que encaje en el input más chico */
.icono-input {
  background-color: #1976d2;
  width: 34px;
  height: 34px;
  border-radius: 6px;
  margin-left: -6px;
  margin-right: 8px;
}

.btn-login {
  background-color: #1976d2 !important;
  height: 50px;
  /* Botón un poco más fino */
  font-size: 0.95rem;
  letter-spacing: 0.5px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.btn-login:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(25, 118, 210, 0.3);
}

.enlace-registro {
  text-decoration: none;
}

.enlace-registro:hover {
  text-decoration: underline;
}
</style>
