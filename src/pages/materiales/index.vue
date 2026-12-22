<template>
  <q-page class="q-pa-md">
    <div class="page-container">
      <!-- Encabezado -->
      <div class="row items-center q-mb-sm">
        <q-icon name="folder_open" size="28px" color="primary" class="q-mr-sm" />
        <div class="text-h5 text-weight-bold text-atd">Materiales de Debate</div>
      </div>

      <p class="text-body2 text-grey-7 q-mb-md">{{ subtitulo }}</p>

      <!-- Búsqueda y filtros -->
      <div class="row q-col-gutter-sm q-mb-lg items-center">

        <!-- Búsqueda -->
        <div class="col-12 col-md-4">
          <q-input v-model="filtro" debounce="400" placeholder="Buscar material..." dense outlined clearable>
            <template v-slot:prepend>
              <q-icon name="search" />
            </template>
          </q-input>
        </div>

        <!-- Filtro por categoría -->
        <div class="col-12 col-sm-6 col-md-3">
          <q-select v-model="filtroCategoria" :options="categoriasDisponibles" label="Categoría" dense outlined
            clearable emit-value map-options>
            <template v-slot:prepend>
              <q-icon name="category" />
            </template>
          </q-select>
        </div>

        <!-- Filtro por tipo de archivo -->
        <div class="col-12 col-sm-6 col-md-2">
          <q-select v-model="filtroTipoArchivo" :options="tiposDisponibles" label="Tipo" dense outlined clearable
            emit-value map-options>
            <template v-slot:prepend>
              <q-icon name="description" />
            </template>
          </q-select>
        </div>

        <!-- Filtro por estado: solamente administrador -->
        <div v-if="esAdministrador" class="col-12 col-sm-6 col-md-2">
          <q-select v-model="filtroEstado" :options="estadosDisponibles" label="Estado" dense outlined emit-value
            map-options>
            <template v-slot:prepend>
              <q-icon name="visibility" />
            </template>
          </q-select>
        </div>

        <!-- Limpiar filtros -->
        <div class="col-auto">
          <q-btn flat round color="grey-7" icon="filter_alt_off" @click="limpiarFiltros">
            <q-tooltip>Limpiar filtros</q-tooltip>
          </q-btn>
        </div>

      </div>

      <!-- Cantidad y ordenamiento -->
      <div class="row items-center justify-between q-mb-md q-col-gutter-sm">

        <div class="col-auto">
          <div class="text-caption text-grey-7">
            {{ totalMateriales }}
            {{ totalMateriales === 1
              ? 'material encontrado'
              : 'materiales encontrados' }}
          </div>
        </div>

        <div class="col-12 col-sm-auto">
          <q-select v-model="ordenMateriales" :options="opcionesOrdenamiento" label="Ordenar por" dense outlined
            emit-value map-options style="min-width: 210px">
            <template v-slot:prepend>
              <q-icon name="sort" />
            </template>
          </q-select>
        </div>

      </div>


      <!-- Cargando materiales -->
      <div v-if="cargandoMateriales" class="flex flex-center q-pa-xl">
        <q-spinner-dots color="primary" size="48px" />
        <span class="q-ml-sm text-grey-7">Cargando materiales...</span>
      </div>

      <!-- Grilla de materiales -->
      <div v-else-if="materialesFiltrados.length > 0" class="materiales-grid">
        <q-card v-for="m in materialesFiltrados" :key="m.id" class="material-card"
          :class="{ 'material-card-inactivo': esAdministrador && !m.activo }">
          <div class="row no-wrap items-center q-pa-sm q-pl-md">
            <q-avatar size="40px" color="blue-1" text-color="primary" class="q-mr-md">
              <q-icon :name="m.icono" size="22px" />
            </q-avatar>

            <div class="col" style="min-width: 0">
              <div class="text-subtitle2 text-weight-bold text-atd ellipsis">
                {{ m.titulo }}
              </div>

              <div class="text-caption text-grey-7 ellipsis">
                {{ m.descripcion }}
              </div>

              <div class="row items-center q-gutter-x-xs q-mt-xs">
                <q-badge v-for="b in badgesDe(m)" :key="b.label" :color="b.color" :text-color="b.textColor"
                  class="q-px-xs">
                  {{ b.label }}
                </q-badge>
              </div>
            </div>

            <div class="col-auto row no-wrap items-center q-gutter-x-xs q-ml-sm">
              <q-btn v-for="a in accionesDe(m)" :key="a.label" :flat="a.flat" :round="a.round"
                :unelevated="!a.flat && !a.round" :dense="a.round" :color="a.color" :icon="a.icon"
                :label="a.round ? undefined : a.label" @click="a.handler(m)">
                <q-tooltip v-if="a.round">
                  {{ a.label }}
                </q-tooltip>
              </q-btn>
            </div>
          </div>
        </q-card>
      </div>

      <!-- Mensaje cuando no hay resultados -->
      <div v-else class="text-center q-pa-xl text-grey-7">
        <q-icon name="search_off" size="64px" color="grey-4" class="q-mb-md" />

        <div class="text-body1">
          No se encontraron materiales con los filtros seleccionados.
        </div>

        <q-btn flat color="primary" label="Limpiar filtros" icon="filter_alt_off" class="q-mt-md"
          @click="limpiarFiltros" />
      </div>

      <!-- Paginación: fuera de la grilla y del mensaje sin resultados -->
      <div v-if="!cargandoMateriales && totalMateriales > 0" class="row justify-center items-center q-mt-lg q-mb-xl">
        <q-pagination v-model="paginaActual" :max="Math.max(1, totalPaginas)" :max-pages="6" boundary-numbers
          direction-links color="primary" active-design="unelevated" :disable="totalPaginas <= 1" />
      </div>

      <!-- ============ PROPUESTA DE DOCUMENTO ============ -->
      <div class="q-mt-xl" id="proponer-material">
        <div class="row items-center q-mb-sm">
          <q-icon name="note_add" size="28px" color="primary" class="q-mr-sm" />
          <div class="text-h6 text-weight-bold text-atd">Proponer un nuevo material</div>
        </div>
        <p class="text-body2 text-grey-7 q-mb-md">
          Redactá un documento o adjuntá un archivo, definí quiénes podrán leerlo o
          editarlo y publicalo para su posterior votación.
        </p>

        <q-card class="form-card">
          <q-card-section class="q-pa-md">
            <div class="row q-col-gutter-md">
              <div class="col-12 col-md-6">
                <q-input v-model="nuevo.titulo" label="Título del documento *" outlined dense />
              </div>

              <div class="col-12 col-md-6">
                <q-input v-model="nuevo.categoria" label="Categoría *" placeholder="Ej.: Política educativa" outlined
                  dense />
              </div>

              <div class="col-12">
                <q-input v-model="nuevo.descripcion" label="Descripción breve" outlined dense />
              </div>
              <div class="col-12">
                <q-input v-model="nuevo.contenido" type="textarea" autogrow label="Contenido del documento" outlined
                  dense :input-style="{ minHeight: '90px' }" />
              </div>
              <div class="col-12">
                <q-file v-model="nuevo.archivo" label="Adjuntar archivo * (PDF, Word, Excel o imagen)" outlined dense
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp">
                  <template v-slot:prepend>
                    <q-icon name="attach_file" />
                  </template>
                </q-file>
              </div>
            </div>

            <!-- Permisos de acceso -->
            <div class="q-mt-lg">
              <div class="text-subtitle2 text-weight-bold text-atd q-mb-sm">
                <q-icon name="group" size="20px" class="q-mr-xs" />
                Permisos de acceso
              </div>

              <div class="q-mt-md text-caption text-grey-7">
                Vos serás el autor del material. Los permisos individuales de acceso
                estarán disponibles en una próxima etapa.
              </div>
            </div>
          </q-card-section>

          <q-separator />

          <q-card-actions align="right" class="q-pa-md">
            <q-btn flat color="grey-7" label="Limpiar" @click="limpiarFormulario" />
            <q-btn color="primary" icon="publish" label="Publicar documento"
              :disable="!formularioValido || publicandoMaterial" :loading="publicandoMaterial"
              @click="publicarDocumento" />
          </q-card-actions>
          <q-banner v-if="mensajePublicacion" rounded class="q-mt-md" :class="tipoMensajePublicacion === 'positive'
            ? 'bg-green-1 text-positive'
            : 'bg-red-1 text-negative'">
            {{ mensajePublicacion }}
          </q-banner>
        </q-card>
      </div>
    </div>

    <!-- ============ VISOR + RESUMEN IA ============ -->
    <q-dialog v-model="visorVisible" maximized transition-show="slide-up" transition-hide="slide-down"
      @hide="liberarPdfUrl">
      <q-card class="column" style="height: 100vh">
        <q-card-section class="row items-center q-pa-md bg-atd text-white">
          <q-icon name="description" size="24px" class="q-mr-sm" />
          <div class="text-subtitle1 text-weight-bold ellipsis">
            {{ documentoActual?.titulo }}
          </div>
          <q-space />
          <q-btn v-if="documentoActual?.url" flat round icon="download" @click="descargar(documentoActual)">
            <q-tooltip>Descargar</q-tooltip>
          </q-btn>
          <q-btn flat round icon="close" v-close-popup>
            <q-tooltip>Cerrar</q-tooltip>
          </q-btn>
        </q-card-section>

        <div class="visor-body">
          <!-- Visor -->
          <div class="pdf-container">
            <iframe v-if="documentoActual?.tipo === 'PDF'" :src="pdfUrl" class="pdf-frame" title="Visor de documento" />
            <div v-else-if="documentoActual?.contenido" class="full-height scroll q-pa-lg bg-white texto-doc">
              {{ documentoActual.contenido }}
            </div>
            <div v-else class="full-height flex flex-center column text-grey-7 q-pa-lg">
              <q-icon name="insert_drive_file" size="64px" color="grey-4" class="q-mb-md" />
              <div class="text-body2">Este tipo de archivo no se puede previsualizar.</div>
            </div>
          </div>

          <!-- Panel IA -->
          <div class="ia-container column bg-grey-1">
            <div class="q-pa-md row items-center">
              <q-icon name="auto_awesome" color="primary" size="22px" class="q-mr-sm" />
              <div class="text-subtitle2 text-weight-bold text-atd">Resumen IA</div>
            </div>
            <q-separator />

            <div class="col scroll q-pa-md">
              <div v-if="cargandoResumen" class="text-center q-pa-lg">
                <q-spinner-dots color="primary" size="48px" />
                <div class="text-body2 text-grey-7 q-mt-md">
                  El asistente IA está leyendo el documento...
                </div>
              </div>

              <div v-else-if="resumen">
                <div class="resumen-box q-pa-md text-body2">{{ resumen }}</div>
                <div class="row q-gutter-sm q-mt-md">
                  <q-btn v-for="b in accionesResumen" :key="b.label" flat dense size="sm" color="primary" :icon="b.icon"
                    :label="b.label" @click="b.handler" />
                </div>
              </div>

              <div v-else class="text-center q-pa-md text-grey-7">
                <q-icon name="smart_toy" size="56px" color="grey-4" class="q-mb-md" />
                <div class="text-body2 q-mb-md">
                  Solicita al asistente IA un resumen del documento.
                </div>
                <q-btn color="primary" icon="auto_awesome" label="Generar resumen" @click="generarResumen" />
              </div>
            </div>
          </div>
        </div>
      </q-card>
    </q-dialog>
    <!-- ============ DIÁLOGO DE EDICIÓN ============ -->
    <q-dialog v-model="dialogoEdicion" persistent>
      <q-card style="width: 600px; max-width: 95vw; border-radius: 12px;">

        <q-card-section class="row items-center bg-atd text-white">
          <q-icon name="edit" size="24px" class="q-mr-sm" />
          <div class="text-h6 text-weight-bold">
            Editar material
          </div>
          <q-space />
          <q-btn flat round dense icon="close" :disable="guardandoEdicion" v-close-popup />
        </q-card-section>

        <q-card-section class="q-pa-md">
          <div class="row q-col-gutter-md">

            <div class="col-12">
              <q-input v-model="materialEditado.titulo" label="Título del documento *" outlined dense maxlength="150" />
            </div>

            <div class="col-12">
              <q-input v-model="materialEditado.categoria" label="Categoría *" outlined dense />
            </div>

            <div class="col-12">
              <q-input v-model="materialEditado.descripcion" label="Descripción" outlined dense />
            </div>

            <div class="col-12">
              <q-file v-model="materialEditado.archivo" label="Reemplazar archivo (opcional)" outlined dense
                accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp">
                <template v-slot:prepend>
                  <q-icon name="attach_file" />
                </template>
              </q-file>

              <div class="text-caption text-grey-7 q-mt-xs">
                Si no seleccionás otro archivo, se conservará el documento actual.
              </div>
            </div>

          </div>

          <q-banner v-if="mensajeEdicion" rounded class="q-mt-md" :class="tipoMensajeEdicion === 'positive'
            ? 'bg-green-1 text-positive'
            : 'bg-red-1 text-negative'">
            {{ mensajeEdicion }}
          </q-banner>
        </q-card-section>

        <q-separator />

        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat color="grey-7" label="Cancelar" :disable="guardandoEdicion" v-close-popup />

          <q-btn color="primary" icon="save" label="Guardar cambios" :loading="guardandoEdicion"
            :disable="guardandoEdicion" @click="guardarEdicion" />
        </q-card-actions>

      </q-card>
    </q-dialog>
    <!-- Diálogo de confirmación de eliminación -->
    <q-dialog v-model="dialogoEliminar" persistent>
      <q-card style="width: 100%; max-width: 450px; border-radius: 16px;" class="q-pa-sm">
        <q-card-section class="row items-center q-pb-none">
          <q-avatar icon="warning" color="negative" text-color="white" size="42px" />

          <div class="q-ml-md text-h6">
            Eliminar material
          </div>
        </q-card-section>

        <q-card-section class="q-pt-md">
          <div class="text-body1">
            ¿Estás seguro de que querés eliminar definitivamente este material?
          </div>

          <div v-if="materialAEliminar" class="q-mt-md text-weight-medium">
            {{ materialAEliminar.titulo }}
          </div>

          <div class="text-caption text-negative q-mt-sm">
            Esta acción no se puede deshacer. También se eliminará el archivo
            almacenado en el servidor.
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-px-md q-pb-md">
          <q-btn flat label="Cancelar" color="grey" :disable="eliminandoMaterial" @click="dialogoEliminar = false" />

          <q-btn unelevated label="Eliminar definitivamente" color="negative" icon="delete"
            :loading="eliminandoMaterial" :disable="!materialAEliminar" @click="eliminarMaterial" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useRouter } from 'vue-router';
import api from '../../services/api';
import { useAuthStore } from '../../stores/auth';

const cargandoMateriales = ref(false);
const publicandoMaterial = ref(false);
const mensajePublicacion = ref('');
const tipoMensajePublicacion = ref('positive');
const $q = useQuasar();
const router = useRouter();
const authStore = useAuthStore();
const puedeEditarMaterial = computed(() =>
  ['admin', 'docente'].includes(authStore.rol)
);

const esAdministrador = computed(() => authStore.rol === 'admin');

const subtitulo =
  'Consulta, visualiza y descarga los documentos preparatorios para las sesiones ' +
  'de la ATD. El asistente IA puede resumir cada documento para agilizar la lectura previa.';

// === Datos desde el backend ===
const materiales = ref([]);

// === Paginación ===
const paginaActual = ref(1);
const limitePorPagina = 12;
const totalMateriales = ref(0);
const totalPaginas = ref(0);

// Control para evitar que una respuesta anterior
// sobrescriba los resultados de una solicitud más reciente.
let numeroSolicitud = 0;

function adaptarMaterial(material) {
  const fecha = material.fechaSubida
    ? new Date(material.fechaSubida).toLocaleDateString('es-UY', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
    : '';

  return {
    id: material._id,
    titulo: material.titulo,
    descripcion: material.descripcion || 'Sin descripción',
    tipo: material.tipoArchivo,
    tamano: 'Archivo',
    fecha,
    fechaOrden: material.fechaSubida
      ? new Date(material.fechaSubida).getTime()
      : 0,
    categoria: material.categoria,
    icono: {
      PDF: 'picture_as_pdf',
      Word: 'description',
      Excel: 'table_chart',
      Imagen: 'image'
    }[material.tipoArchivo] || 'insert_drive_file',
    url: material.archivoUrl
      ? new URL(material.archivoUrl, api.defaults.baseURL).href
      : '',
    nombreArchivo: material.titulo,
    activo: material.activo
  };
}

async function cargarMateriales() {
  const solicitudActual = ++numeroSolicitud;

  cargandoMateriales.value = true;

  try {
    const params = {
      pagina: paginaActual.value,
      limite: limitePorPagina,
      orden: ordenMateriales.value,
      estado: esAdministrador.value
        ? filtroEstado.value
        : 'todos'
    };

    // Agregar búsqueda solamente cuando tenga contenido.
    if (filtro.value.trim()) {
      params.busqueda = filtro.value.trim();
    }

    if (filtroCategoria.value) {
      params.categoria = filtroCategoria.value;
    }

    if (filtroTipoArchivo.value) {
      params.tipoArchivo = filtroTipoArchivo.value;
    }

    if (esAdministrador.value) {
      params.incluirInactivos = true;
    }

    const respuesta = await api.get('/materiales', { params });

    // Ignorar respuestas de solicitudes anteriores.
    if (solicitudActual !== numeroSolicitud) return;

    const datos = respuesta.data;

    totalMateriales.value = datos.total;
    totalPaginas.value = datos.totalPaginas;
    categoriasDisponibles.value = (datos.categorias || [])
      .sort((a, b) => a.localeCompare(b, 'es'))
      .map(categoria => ({
        label: categoria,
        value: categoria
      }));

    // Si se eliminó el último material de una página,
    // regresar a la última página que todavía tenga resultados.
    if (
      totalPaginas.value > 0 &&
      paginaActual.value > totalPaginas.value
    ) {
      paginaActual.value = totalPaginas.value;
      return;
    }

    materiales.value = datos.materiales.map(adaptarMaterial);

  } catch (error) {
    if (solicitudActual !== numeroSolicitud) return;

    console.error('Error al cargar materiales:', error);

    $q.notify({
      type: 'negative',
      message: error.response?.data?.mensaje ||
        'No se pudieron cargar los materiales.'
    });

  } finally {
    if (solicitudActual === numeroSolicitud) {
      cargandoMateriales.value = false;
    }
  }
}

onMounted(() => {
  cargarMateriales();
});

// === Búsqueda y filtros ===

const filtro = ref('');

const filtroCategoria = ref(null);
const filtroTipoArchivo = ref(null);

// Por defecto, el administrador visualiza todos los estados.
const filtroEstado = ref('todos');

// Ordenamiento de materiales.
const ordenMateriales = ref('recientes');

const opcionesOrdenamiento = [
  { label: 'Más recientes', value: 'recientes' },
  { label: 'Más antiguos', value: 'antiguos' },
  { label: 'Título: A - Z', value: 'az' },
  { label: 'Título: Z - A', value: 'za' }
];

// Categorías disponibles según los materiales cargados.
const categoriasDisponibles = ref([]);

// Tipos de archivo.
const tiposDisponibles = [
  { label: 'PDF', value: 'PDF' },
  { label: 'Word', value: 'Word' },
  { label: 'Excel', value: 'Excel' },
  { label: 'Imagen', value: 'Imagen' }
];

// Estados disponibles para el administrador.
const estadosDisponibles = [
  { label: 'Todos', value: 'todos' },
  { label: 'Activos', value: 'activo' },
  { label: 'Desactivados', value: 'inactivo' }
];

// Aplicación combinada de filtros.
const materialesFiltrados = computed(() => materiales.value);

// Cuando cambian los filtros o el orden,
// volver a la primera página y consultar al backend.
watch(
  [
    filtro,
    filtroCategoria,
    filtroTipoArchivo,
    filtroEstado,
    ordenMateriales
  ],
  () => {
    if (paginaActual.value !== 1) {
      paginaActual.value = 1;
    } else {
      cargarMateriales();
    }
  }
);

// Cuando cambia la página, consultar los nuevos materiales.
watch(paginaActual, () => {
  cargarMateriales();
});

// Restablecer todos los filtros.
function limpiarFiltros() {
  filtro.value = '';
  filtroCategoria.value = null;
  filtroTipoArchivo.value = null;
  filtroEstado.value = 'todos';
  ordenMateriales.value = 'recientes';
  paginaActual.value = 1;
}

// === Badges y acciones dinámicas (v-for) ===
const badgesDe = (m) => {
  const badges = [
    { label: m.tipo, color: 'blue-1', textColor: 'primary' },
    { label: m.categoria, color: 'grey-3', textColor: 'grey-8' },
    { label: m.fecha, color: 'grey-3', textColor: 'grey-8' }
  ];

  // El estado solo se muestra al administrador.
  if (esAdministrador.value) {
    badges.unshift(
      m.activo
        ? { label: 'Activo', color: 'green-1', textColor: 'positive' }
        : { label: 'Desactivado', color: 'red-1', textColor: 'negative' }
    );
  }

  return badges;
};

const accionesDe = (m) => {
  const list = [];
  if (m.url) {
    list.push({ label: 'Descargar', icon: 'download', flat: true, round: true, color: 'primary', handler: descargar });
  }
  list.push({ label: 'Visualizar', icon: 'visibility', flat: false, round: false, color: 'primary', handler: abrirDocumento });
  if (puedeEditarMaterial.value) {
    list.push({
      label: 'Editar',
      icon: 'edit',
      flat: false,
      round: false,
      color: 'secondary',
      handler: abrirEdicion
    });
  }

  if (m.estado === 'En votación') {
    list.push({
      label: 'Votar',
      icon: 'how_to_vote',
      flat: false,
      round: false,
      color: 'deep-orange',
      handler: irAVotar
    });
  }

  if (esAdministrador.value) {
    list.push({
      label: m.activo ? 'Desactivar' : 'Activar',
      icon: m.activo ? 'visibility_off' : 'visibility',
      flat: true,
      round: true,
      color: m.activo ? 'negative' : 'positive',
      handler: cambiarEstadoMaterial
    });
  }

  if (esAdministrador.value) {
    list.push({
      label: 'Eliminar',
      icon: 'delete',
      flat: true,
      round: true,
      color: 'negative',
      handler: confirmarEliminacion
    });
  }

  return list;
};

// === Edición de materiales ===
const dialogoEdicion = ref(false);
const guardandoEdicion = ref(false);

const mensajeEdicion = ref('');
const tipoMensajeEdicion = ref('positive');

const materialEditado = ref({
  id: null,
  titulo: '',
  descripcion: '',
  categoria: '',
  archivo: null
});

function abrirEdicion(material) {
  materialEditado.value = {
    id: material.id,
    titulo: material.titulo,
    descripcion: material.descripcion === 'Sin descripción'
      ? ''
      : material.descripcion,
    categoria: material.categoria,
    archivo: null
  };

  mensajeEdicion.value = '';
  tipoMensajeEdicion.value = 'positive';

  dialogoEdicion.value = true;
}

async function guardarEdicion() {
  if (guardandoEdicion.value) return;

  if (
    !materialEditado.value.titulo.trim() ||
    !materialEditado.value.categoria.trim()
  ) {
    mensajeEdicion.value = 'El título y la categoría son obligatorios.';
    tipoMensajeEdicion.value = 'negative';
    return;
  }

  guardandoEdicion.value = true;
  mensajeEdicion.value = '';

  try {
    const formData = new FormData();

    formData.append('titulo', materialEditado.value.titulo.trim());
    formData.append('descripcion', materialEditado.value.descripcion.trim());
    formData.append('categoria', materialEditado.value.categoria.trim());

    if (materialEditado.value.archivo) {
      formData.append('archivo', materialEditado.value.archivo);
    }

    const respuesta = await api.put(
      `/materiales/${materialEditado.value.id}`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      }
    );

    await cargarMateriales();

    mensajeEdicion.value =
      respuesta.data.mensaje || 'Material actualizado correctamente.';

    tipoMensajeEdicion.value = 'positive';

  } catch (error) {
    console.error('Error al editar material:', error);

    mensajeEdicion.value =
      error.response?.data?.mensaje ||
      'No se pudo actualizar el material.';

    tipoMensajeEdicion.value = 'negative';

  } finally {
    guardandoEdicion.value = false;
  }
}

async function cambiarEstadoMaterial(material) {
  const nuevoEstado = !material.activo;

  try {
    const respuesta = await api.patch(
      `/materiales/${material.id}/estado`,
      { activo: nuevoEstado }
    );

    await cargarMateriales();

    mensajePublicacion.value = respuesta.data.mensaje ||
      (nuevoEstado
        ? 'Material activado correctamente.'
        : 'Material desactivado correctamente.');

    tipoMensajePublicacion.value = 'positive';

  } catch (error) {
    console.error('Error al cambiar estado del material:', error);

    mensajePublicacion.value =
      error.response?.data?.mensaje ||
      'No se pudo cambiar el estado del material.';

    tipoMensajePublicacion.value = 'negative';
  }
}

// Estado del diálogo de eliminación
const dialogoEliminar = ref(false);
const eliminandoMaterial = ref(false);
const materialAEliminar = ref(null);

// Abrir la confirmación
function confirmarEliminacion(material) {
  materialAEliminar.value = material;
  dialogoEliminar.value = true;
}

// Eliminar definitivamente
async function eliminarMaterial() {
  if (eliminandoMaterial.value || !materialAEliminar.value) return;

  eliminandoMaterial.value = true;

  try {
    const id = materialAEliminar.value.id;

    const respuesta = await api.delete(`/materiales/${id}`);

    dialogoEliminar.value = false;
    materialAEliminar.value = null;

    await cargarMateriales();

    mensajePublicacion.value =
      respuesta.data.mensaje || 'Material eliminado correctamente.';
    tipoMensajePublicacion.value = 'positive';

  } catch (error) {
    console.error('Error al eliminar material:', error);

    mensajePublicacion.value =
      error.response?.data?.mensaje ||
      'No se pudo eliminar el material.';

    tipoMensajePublicacion.value = 'negative';

  } finally {
    eliminandoMaterial.value = false;
  }
}

// === Estado del visor ===
const visorVisible = ref(false);
const documentoActual = ref(null);
const pdfUrl = ref(null);
const resumen = ref('');
const cargandoResumen = ref(false);

// === Acciones del visor ===

function liberarPdfUrl() {
  if (pdfUrl.value) {
    URL.revokeObjectURL(pdfUrl.value);
    pdfUrl.value = null;
  }
}

async function abrirDocumento(m) {
  liberarPdfUrl();

  documentoActual.value = m;
  resumen.value = '';
  cargandoResumen.value = false;
  visorVisible.value = true;

  pdfUrl.value = null;

  if (m.tipo === 'PDF') {
    try {
      const respuesta = await api.get(
        `/materiales/${m.id}/descargar`,
        {
          responseType: 'blob'
        }
      );

      pdfUrl.value = URL.createObjectURL(respuesta.data);

    } catch (error) {
      console.error('Error al visualizar material:', error);

      $q.notify({
        type: 'negative',
        message: 'No se pudo cargar el documento.'
      });
    }
  }
}

async function descargar(m) {
  try {
    const respuesta = await api.get(
      `/materiales/${m.id}/descargar`,
      { responseType: 'blob' }
    );

    const extensiones = {
      PDF: 'pdf',
      Word: 'doc',
      Excel: 'xls',
      Imagen: 'jpg'
    };

    const extension = extensiones[m.tipo] || 'bin';

    const nombreArchivo = m.titulo.toLowerCase().endsWith(`.${extension}`)
      ? m.titulo
      : `${m.titulo}.${extension}`;

    const blob = new Blob([respuesta.data], {
      type: respuesta.headers['content-type'] || 'application/octet-stream'
    });

    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');

    enlace.href = url;
    enlace.download = nombreArchivo;

    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);

    setTimeout(() => URL.revokeObjectURL(url), 1000);

  } catch (error) {
    console.error('Error al descargar material:', error);
    mensajePublicacion.value = 'No se pudo descargar el documento.';
    tipoMensajePublicacion.value = 'negative';
  }
}

function irAVotar(m) {
  // 🔗 Cambiar '/votaciones' por la ruta real de tu página de votación
  router.push({ path: '/votaciones', query: { documentoId: m.id } });
}

async function generarResumen() {
  if (!documentoActual.value || cargandoResumen.value) return;
  cargandoResumen.value = true;
  resumen.value = '';

  try {
    // 🔌 Reemplazar por fetch a tu backend:
    // const res = await fetch('/api/ia/resumen', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({
    //     urlDocumento: documentoActual.value.url,
    //     contenido: documentoActual.value.contenido,
    //     titulo: documentoActual.value.titulo,
    //   }),
    // });
    // const data = await res.json();
    // resumen.value = data.resumen;

    await new Promise((r) => setTimeout(r, 2200));
    resumen.value =
      `El documento "${documentoActual.value.titulo}" establece los principales ` +
      `lineamientos para el debate de la ATD. Los ejes más relevantes son: ` +
      `(1) revisión del convenio colectivo vigente, (2) propuesta de mejora ` +
      `salarial, (3) condiciones laborales y edilicias, y (4) plan de formación ` +
      `docente continua. Se recomienda su lectura previa a la sesión.`;
  } catch (error) {
    console.error(error);
    $q.notify({ type: 'negative', message: 'No se pudo generar el resumen.' });
  } finally {
    cargandoResumen.value = false;
  }
}

function copiarResumen() {
  navigator.clipboard
    .writeText(resumen.value)
    .then(() => $q.notify({ type: 'positive', message: 'Resumen copiado' }))
    .catch(() => $q.notify({ type: 'warning', message: 'No se pudo copiar' }));
}

const accionesResumen = [
  { label: 'Regenerar', icon: 'refresh', handler: generarResumen },
  { label: 'Copiar', icon: 'content_copy', handler: copiarResumen },
];

// === Formulario de nuevo documento ===
const crearNuevo = () => ({
  titulo: '',
  descripcion: '',
  categoria: '',
  archivo: null
});

const nuevo = ref(crearNuevo());

const formularioValido = computed(
  () =>
    nuevo.value.titulo.trim().length > 0 &&
    nuevo.value.categoria.trim().length > 0 &&
    !!nuevo.value.archivo
);

function limpiarFormulario() {
  nuevo.value = crearNuevo();
}

async function publicarDocumento() {
  if (!formularioValido.value || publicandoMaterial.value) return;

  mensajePublicacion.value = '';
  publicandoMaterial.value = true;

  try {
    const formData = new FormData();

    formData.append('titulo', nuevo.value.titulo.trim());
    formData.append('descripcion', nuevo.value.descripcion.trim());
    formData.append('categoria', nuevo.value.categoria.trim());
    formData.append('archivo', nuevo.value.archivo);

    const respuesta = await api.post('/materiales', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });

    await cargarMateriales();
    limpiarFormulario();

    mensajePublicacion.value =
      respuesta.data.mensaje || 'Material publicado correctamente';

    tipoMensajePublicacion.value = 'positive';

  } catch (error) {
    console.error('Error al publicar material:', error);
    console.log('Respuesta del backend:', error.response?.data);

    const mensaje =
      error.response?.data?.mensaje ||
      error.message ||
      'No se pudo publicar el material.';

    mensajePublicacion.value = mensaje;
    tipoMensajePublicacion.value = 'negative';

  } finally {
    publicandoMaterial.value = false;
  }
}
</script>

<style scoped>
.text-atd {
  color: #101d3d;
}

.bg-atd {
  background-color: #101d3d;
}

.page-container {
  max-width: 1280px;
  margin: 0 auto;
}

.search-input {
  max-width: 480px;
}

/* Grilla de materiales */
.materiales-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(430px, 1fr));
  gap: 16px;
}

.material-card,
.form-card {
  border-radius: 12px;
  border: 1px solid #e3e8f0;
  box-shadow: none;
}

.material-card {
  transition: box-shadow 0.2s ease, border-color 0.2s ease;
}

.material-card:hover {
  border-color: #c5d5ea;
  box-shadow: 0 4px 12px rgba(16, 29, 61, 0.08);
}

/* Materiales desactivados */
.material-card-inactivo {
  background-color: #fafafa;
  border: 1px dashed #d32f2f;
  opacity: 0.85;
}

.material-card-inactivo:hover {
  border-color: #d32f2f;
  box-shadow: 0 4px 12px rgba(211, 47, 47, 0.08);
}

/* Filas de permisos */
.permiso-row {
  background: #f7f9fc;
  border: 1px solid #e3e8f0;
  border-radius: 8px;
  margin-bottom: 6px;
}

@media (max-width: 600px) {
  .materiales-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
}

/* Visor */
.visor-body {
  display: flex;
  flex: 1;
  overflow: hidden;
  gap: 4px;
  background: #f5f5f5;
}

.pdf-container {
  flex: 2;
  min-height: 0;
  min-width: 0;
}

.pdf-frame {
  width: 100%;
  height: 100%;
  border: none;
  background: #fff;
}

.texto-doc {
  white-space: pre-line;
  line-height: 1.7;
  color: #101d3d;
}

.ia-container {
  flex: 1;
  min-height: 0;
  min-width: 280px;
  max-width: 420px;
}

@media (max-width: 1023px) {
  .visor-body {
    flex-direction: column;
  }

  .pdf-container,
  .ia-container {
    flex: 1;
    max-width: none;
    min-width: 0;
  }
}

.resumen-box {
  background-color: #e3f2fd;
  border-left: 4px solid #1976d2;
  border-radius: 8px;
  line-height: 1.6;
  white-space: pre-line;
  color: #101d3d;
}
</style>