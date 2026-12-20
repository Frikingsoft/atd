<template>
  <q-page class="q-pa-md">
    <div class="page-container">
      <!-- Encabezado -->
      <div class="row items-center q-mb-sm">
        <q-btn flat round dense icon="arrow_back" color="primary" class="q-mr-sm" @click="router.push('/')">
          <q-tooltip>Volver al inicio</q-tooltip>
        </q-btn>
        <q-icon name="manage_accounts" size="28px" color="primary" class="q-mr-sm" />
        <div class="text-h5 text-weight-bold text-atd">Mi Perfil</div>
      </div>

      <p class="text-body2 text-grey-7 q-mb-lg">{{ subtitulo }}</p>

      <div class="row q-col-gutter-lg">
        <!-- Columna izquierda: foto + resumen -->
        <div class="col-12 col-md-4">
          <q-card class="perfil-card q-pa-md text-center">
            <div class="foto-wrap q-mx-auto">
              <q-avatar size="120px" color="blue-1" text-color="primary" class="foto-avatar">
                <img v-if="form.foto" :src="form.foto" alt="Foto de perfil" />
                <q-icon v-else name="person" size="64px" />
              </q-avatar>
              <q-btn
                round
                size="sm"
                color="primary"
                icon="photo_camera"
                class="foto-btn"
                @click="seleccionarFoto"
              >
                <q-tooltip>Cambiar foto</q-tooltip>
              </q-btn>
              <input
                ref="fileInput"
                type="file"
                accept="image/*"
                class="hidden-input"
                @change="onFotoSeleccionada"
              />
            </div>

            <div class="text-subtitle1 text-weight-bold text-atd q-mt-md ellipsis">
              {{ nombreCompleto }}
            </div>
            <div class="text-caption text-grey-7 ellipsis">{{ form.email }}</div>

            <div class="row justify-center q-gutter-xs q-mt-sm">
              <q-badge :color="sistemaBadge.bg" :text-color="sistemaBadge.text">
                {{ form.sistema }}
              </q-badge>
              <q-badge color="grey-3" text-color="grey-8">
                {{ form.cargo || 'Docente' }}
              </q-badge>
            </div>

            <q-btn
              v-if="form.foto"
              flat
              dense
              size="sm"
              color="grey-7"
              icon="delete"
              label="Quitar foto"
              class="q-mt-sm"
              @click="quitarFoto"
            />

            <q-separator class="q-my-md" />

            <div class="text-left">
              <div class="text-caption text-grey-7 text-weight-bold q-mb-xs">RESUMEN</div>
              <div
                v-for="item in resumenItems"
                :key="item.label"
                class="row items-center no-wrap q-py-xs"
              >
                <q-icon :name="item.icon" size="16px" color="grey-7" class="q-mr-sm" />
                <div class="col text-caption text-grey-7 ellipsis">{{ item.label }}</div>
                <div class="col-auto text-caption text-atd text-weight-medium ellipsis resumen-val">
                  {{ item.valor || '—' }}
                </div>
              </div>
            </div>
          </q-card>
        </div>

        <!-- Columna derecha: formularios -->
        <div class="col-12 col-md-8">
          <q-form ref="formRef" @submit.prevent="guardar">
            <q-card
              v-for="seccion in secciones"
              :key="seccion.key"
              class="form-card q-mb-md"
            >
              <q-card-section class="q-pa-md">
                <div class="row items-center q-mb-md">
                  <q-icon :name="seccion.icon" size="20px" color="primary" class="q-mr-xs" />
                  <div class="text-subtitle1 text-weight-bold text-atd">
                    {{ seccion.titulo }}
                  </div>
                </div>

                <div class="row q-col-gutter-md">
                  <div
                    v-for="campo in seccion.campos"
                    :key="campo.key"
                    :class="campo.col || 'col-12 col-sm-6'"
                  >
                    <q-select
                      v-if="campo.tipo === 'select'"
                      v-model="form[campo.key]"
                      :label="campo.label"
                      :options="campo.opciones"
                      :rules="campo.rules || []"
                      outlined
                      dense
                    />
                    <q-input
                      v-else
                      v-model="form[campo.key]"
                      :type="campo.tipo || 'text'"
                      :label="campo.label"
                      :rules="campo.rules || []"
                      :stack-label="campo.tipo === 'date'"
                      outlined
                      dense
                    />
                  </div>
                </div>
              </q-card-section>
            </q-card>

            <!-- Barra de acciones -->
            <div class="row items-center">
              <div class="col text-caption text-grey-7">
                <template v-if="hayCambios">
                  <q-icon name="info" size="14px" class="q-mr-xs" />
                  Tenés cambios sin guardar.
                </template>
              </div>
              <div class="col-auto q-gutter-sm">
                <q-btn
                  flat
                  color="grey-7"
                  label="Descartar"
                  :disable="!hayCambios || guardando"
                  @click="descartar"
                />
                <q-btn
                  type="submit"
                  color="primary"
                  icon="save"
                  label="Guardar cambios"
                  :loading="guardando"
                  :disable="!hayCambios"
                />
              </div>
            </div>
          </q-form>

          <!-- Seguridad: cambio de contraseña -->
          <q-form ref="passRef" class="q-mt-lg" @submit.prevent="cambiarPassword">
            <q-card class="form-card">
              <q-card-section class="q-pa-md">
                <div class="row items-center q-mb-md">
                  <q-icon name="lock" size="20px" color="primary" class="q-mr-xs" />
                  <div class="text-subtitle1 text-weight-bold text-atd">Seguridad</div>
                </div>

                <div class="row q-col-gutter-md">
                  <div
                    v-for="(campo, i) in passCampos"
                    :key="campo.key"
                    class="col-12 col-sm-4"
                  >
                    <q-input
                      v-model="passForm[campo.key]"
                      :type="verPass[i] ? 'text' : 'password'"
                      :label="campo.label"
                      :rules="campo.rules"
                      outlined
                      dense
                    >
                      <template v-slot:append>
                        <q-icon
                          :name="verPass[i] ? 'visibility_off' : 'visibility'"
                          class="cursor-pointer"
                          @click="verPass[i] = !verPass[i]"
                        />
                      </template>
                    </q-input>
                  </div>
                </div>
              </q-card-section>

              <q-separator />

              <q-card-actions align="right" class="q-pa-sm q-px-md">
                <q-btn
                  type="submit"
                  color="primary"
                  icon="lock_reset"
                  label="Actualizar contraseña"
                  :loading="actualizandoPass"
                />
              </q-card-actions>
            </q-card>
          </q-form>
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup>
  import { ref, computed } from 'vue';
  import { useQuasar } from 'quasar';
  import { useRouter } from 'vue-router';

  const $q = useQuasar();
  const router = useRouter();

  const subtitulo =
    'Actualizá tu foto de perfil, correo electrónico, datos personales, domicilio ' +
    'y datos laborales. Los cambios se reflejan en tu cuenta de la ATD.';

  // === Reglas de validación reutilizables ===
  const requerido = (msg = 'Este campo es obligatorio') => (v) =>
    (v !== null && v !== undefined && String(v).trim().length > 0) || msg;

  const emailValido = (v) =>
    !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'Ingresá un correo válido';

  // === Opciones ===
  const departamentos = [
    'Artigas', 'Canelones', 'Cerro Largo', 'Colonia', 'Durazno',
    'Flores', 'Florida', 'Lavalleja', 'Maldonado', 'Montevideo',
    'Paysandú', 'Río Negro', 'Rivera', 'Rocha', 'Salto',
    'San José', 'Soriano', 'Tacuarembó', 'Treinta y Tres',
  ];

  const sistemas = ['Primaria', 'Secundaria', 'UTU'];

  // === Datos iniciales (mock — reemplazar por GET /api/perfil) ===
  const usuarioInicial = {
    foto: '',
    nombre: 'Nicolás',
    apellido: 'Barone',
    cedula: '4.123.456-7',
    fechaNacimiento: '1990-05-12',
    telefono: '099 123 456',
    email: 'nicolas.barone@atd.edu.uy',
    emailAlternativo: '',
    departamento: 'Montevideo',
    localidad: 'Montevideo',
    direccion: 'Av. 18 de Julio 1234',
    sistema: 'Secundaria',
    cargo: 'Docente de Historia',
    establecimiento: 'Liceo N° 35 - Montevideo',
  };

  const form = ref({ ...usuarioInicial });
  const original = ref(JSON.stringify(usuarioInicial));

  // === Secciones del formulario (v-for) ===
  const secciones = [
    {
      key: 'personales',
      titulo: 'Datos personales',
      icon: 'badge',
      campos: [
        { key: 'nombre', label: 'Nombre', rules: [requerido()] },
        { key: 'apellido', label: 'Apellido', rules: [requerido()] },
        { key: 'cedula', label: 'Cédula de identidad' },
        { key: 'fechaNacimiento', label: 'Fecha de nacimiento', tipo: 'date' },
      ],
    },
    {
      key: 'contacto',
      titulo: 'Contacto',
      icon: 'mail',
      campos: [
        {
          key: 'email',
          label: 'Correo electrónico',
          rules: [requerido('Ingresá tu correo'), emailValido],
        },
        { key: 'emailAlternativo', label: 'Correo alternativo', rules: [emailValido] },
        { key: 'telefono', label: 'Teléfono' },
      ],
    },
    {
      key: 'domicilio',
      titulo: 'Domicilio',
      icon: 'home',
      campos: [
        {
          key: 'departamento',
          label: 'Departamento',
          tipo: 'select',
          opciones: departamentos,
          rules: [requerido('Seleccioná tu departamento')],
        },
        { key: 'localidad', label: 'Localidad' },
        { key: 'direccion', label: 'Dirección', col: 'col-12' },
      ],
    },
    {
      key: 'laborales',
      titulo: 'Datos laborales',
      icon: 'work',
      campos: [
        {
          key: 'sistema',
          label: 'Sistema',
          tipo: 'select',
          opciones: sistemas,
          rules: [requerido('Seleccioná tu sistema')],
        },
        { key: 'cargo', label: 'Cargo' },
        { key: 'establecimiento', label: 'Establecimiento', col: 'col-12' },
      ],
    },
  ];

  // === Computados ===
  const nombreCompleto = computed(
    () => `${form.value.nombre} ${form.value.apellido}`.trim() || 'Sin nombre',
  );

  const hayCambios = computed(() => JSON.stringify(form.value) !== original.value);

  const sistemaBadges = {
    Primaria: { bg: 'blue-1', text: 'primary' },
    Secundaria: { bg: 'teal-1', text: 'teal-9' },
    UTU: { bg: 'orange-1', text: 'deep-orange-9' },
  };
  const sistemaBadge = computed(
    () => sistemaBadges[form.value.sistema] ?? { bg: 'grey-3', text: 'grey-8' },
  );

  const resumenItems = computed(() => [
    { icon: 'mail', label: 'Correo', valor: form.value.email },
    { icon: 'call', label: 'Teléfono', valor: form.value.telefono },
    {
      icon: 'home',
      label: 'Domicilio',
      valor: [form.value.localidad, form.value.departamento].filter(Boolean).join(', '),
    },
    { icon: 'school', label: 'Sistema', valor: form.value.sistema },
    { icon: 'work', label: 'Cargo', valor: form.value.cargo },
  ]);

  // === Foto de perfil ===
  const fileInput = ref(null);

  function seleccionarFoto() {
    fileInput.value?.click();
  }

  function onFotoSeleccionada(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      $q.notify({ type: 'warning', message: 'Seleccioná una imagen válida.' });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      $q.notify({ type: 'warning', message: 'La imagen no puede superar 2 MB.' });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      form.value.foto = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = ''; // permitir seleccionar el mismo archivo otra vez
  }

  function quitarFoto() {
    form.value.foto = '';
  }

  // === Guardar / descartar ===
  const formRef = ref(null);
  const guardando = ref(false);

  async function guardar() {
    const valido = await formRef.value?.validate();
    if (!valido) {
      $q.notify({ type: 'warning', message: 'Revisá los campos marcados.' });
      return;
    }

    guardando.value = true;
    try {
      // 🔌 Reemplazar por PUT /api/perfil con JSON de form.value
      await new Promise((r) => setTimeout(r, 800));

      original.value = JSON.stringify(form.value);
      $q.notify({ type: 'positive', message: 'Perfil actualizado' });
    } catch (error) {
      console.error(error);
      $q.notify({ type: 'negative', message: 'No se pudo guardar el perfil.' });
    } finally {
      guardando.value = false;
    }
  }

  function descartar() {
    form.value = JSON.parse(original.value);
    formRef.value?.resetValidation();
  }

  // === Seguridad: cambio de contraseña ===
  const passForm = ref({ actual: '', nueva: '', confirmar: '' });
  const passRef = ref(null);
  const verPass = ref([false, false, false]);
  const actualizandoPass = ref(false);

  const passCampos = [
    {
      key: 'actual',
      label: 'Contraseña actual',
      rules: [requerido('Ingresá tu contraseña actual')],
    },
    {
      key: 'nueva',
      label: 'Nueva contraseña',
      rules: [
        requerido('Ingresá la nueva contraseña'),
        (v) => (v && v.length >= 8) || 'Mínimo 8 caracteres',
      ],
    },
    {
      key: 'confirmar',
      label: 'Confirmar nueva contraseña',
      rules: [
        requerido('Confirmá la nueva contraseña'),
        (v) => v === passForm.value.nueva || 'Las contraseñas no coinciden',
      ],
    },
  ];

  async function cambiarPassword() {
    const valido = await passRef.value?.validate();
    if (!valido) return;

    actualizandoPass.value = true;
    try {
      // 🔌 Reemplazar por POST /api/perfil/password { actual, nueva }
      await new Promise((r) => setTimeout(r, 600));

      passForm.value = { actual: '', nueva: '', confirmar: '' };
      passRef.value?.resetValidation();
      $q.notify({ type: 'positive', message: 'Contraseña actualizada' });
    } catch (error) {
      console.error(error);
      $q.notify({ type: 'negative', message: 'No se pudo actualizar la contraseña.' });
    } finally {
      actualizandoPass.value = false;
    }
  }
</script>

<style scoped>
  .text-atd {
    color: #101d3d;
  }

  .page-container {
    max-width: 1280px;
    margin: 0 auto;
  }

  /* Tarjetas */
  .perfil-card,
  .form-card {
    border-radius: 12px;
    border: 1px solid #e3e8f0;
    box-shadow: none;
  }

  /* Foto de perfil */
  .foto-wrap {
    position: relative;
    width: 120px;
    height: 120px;
  }

  .foto-avatar {
    font-size: 64px;
  }

  .foto-avatar :deep(img) {
    object-fit: cover;
  }

  .foto-btn {
    position: absolute;
    bottom: -2px;
    right: -2px;
    border: 2px solid #fff;
  }

  .hidden-input {
    display: none;
  }

  /* Resumen lateral */
  .resumen-val {
    max-width: 55%;
    text-align: right;
  }
</style>