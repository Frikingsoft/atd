<template>
  <q-page class="q-pa-md">
    <div class="page-container">
      <!-- Encabezado -->
      <div class="row items-center q-mb-sm">
        <q-icon name="folder_open" size="28px" color="primary" class="q-mr-sm" />
        <div class="text-h5 text-weight-bold text-atd">Materiales de Debate</div>
      </div>

      <p class="text-body2 text-grey-7 q-mb-md">{{ subtitulo }}</p>

      <q-input
        v-model="filtro"
        placeholder="Buscar material..."
        dense
        outlined
        clearable
        class="q-mb-lg search-input"
      >
        <template v-slot:prepend>
          <q-icon name="search" />
        </template>
      </q-input>

      <!-- Grilla de materiales -->
      <div v-if="materialesFiltrados.length" class="materiales-grid">
        <q-card
          v-for="m in materialesFiltrados"
          :key="m.id"
          class="material-card"
        >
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
                <q-badge
                  v-for="b in badgesDe(m)"
                  :key="b.label"
                  :color="b.color"
                  :text-color="b.textColor"
                  class="q-px-xs"
                >
                  {{ b.label }}
                </q-badge>
              </div>
            </div>

            <div class="col-auto row no-wrap items-center q-gutter-x-xs q-ml-sm">
              <q-btn
                v-for="a in accionesDe(m)"
                :key="a.label"
                :flat="a.flat"
                :round="a.round"
                :unelevated="!a.flat && !a.round"
                :dense="a.round"
                :color="a.color"
                :icon="a.icon"
                :label="a.round ? undefined : a.label"
                @click="a.handler(m)"
              >
                <q-tooltip v-if="a.round">{{ a.label }}</q-tooltip>
              </q-btn>
            </div>
          </div>
        </q-card>
      </div>

      <div v-else class="text-center q-pa-xl text-grey-7">
        <q-icon name="search_off" size="64px" color="grey-4" class="q-mb-md" />
        <div class="text-body1">No se encontraron materiales.</div>
      </div>

      <!-- ============ PROPUESTA DE DOCUMENTO ============ -->
      <div class="q-mt-xl">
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
                <q-input
                  v-model="nuevo.titulo"
                  label="Título del documento *"
                  outlined
                  dense
                />
              </div>
              <div class="col-12 col-md-6">
                <q-input
                  v-model="nuevo.descripcion"
                  label="Descripción breve"
                  outlined
                  dense
                />
              </div>
              <div class="col-12">
                <q-input
                  v-model="nuevo.contenido"
                  type="textarea"
                  autogrow
                  label="Contenido del documento"
                  outlined
                  dense
                  :input-style="{ minHeight: '90px' }"
                />
              </div>
              <div class="col-12">
                <q-file
                  v-model="nuevo.archivo"
                  label="Adjuntar archivo (opcional — PDF, DOC, DOCX)"
                  outlined
                  dense
                  accept=".pdf,.doc,.docx"
                >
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

              <div class="row q-col-gutter-sm items-center">
                <div class="col-12 col-md-5">
                  <q-select
                    v-model="usuarioSeleccionado"
                    :options="usuariosDisponibles"
                    label="Agregar usuario"
                    outlined
                    dense
                    emit-value
                    map-options
                    option-label="nombre"
                    option-value="id"
                    :disable="!usuariosDisponibles.length"
                  />
                </div>
                <div class="col-7 col-md-3">
                  <q-select
                    v-model="permisoSeleccionado"
                    :options="permisos"
                    label="Permiso"
                    outlined
                    dense
                  />
                </div>
                <div class="col-5 col-md-2">
                  <q-btn
                    color="primary"
                    outline
                    icon="add"
                    label="Agregar"
                    class="full-width"
                    :disable="!usuarioSeleccionado"
                    @click="agregarPermiso"
                  />
                </div>
              </div>

              <div v-if="nuevo.permisos.length" class="q-mt-md">
                <div
                  v-for="p in nuevo.permisos"
                  :key="p.id"
                  class="permiso-row row no-wrap items-center q-px-sm q-py-xs"
                >
                  <q-avatar size="26px" color="blue-1" text-color="primary" class="q-mr-sm">
                    <q-icon name="person" size="15px" />
                  </q-avatar>
                  <div class="col text-body2 text-atd ellipsis">{{ p.nombre }}</div>
                  <q-badge
                    :color="p.permiso === 'Escritura' ? 'blue-1' : 'grey-3'"
                    :text-color="p.permiso === 'Escritura' ? 'primary' : 'grey-8'"
                    class="q-mr-sm"
                  >
                    {{ p.permiso }}
                  </q-badge>
                  <q-btn
                    flat
                    round
                    dense
                    size="sm"
                    icon="close"
                    color="grey-7"
                    @click="quitarPermiso(p.id)"
                  >
                    <q-tooltip>Quitar permiso</q-tooltip>
                  </q-btn>
                </div>
              </div>
              <div v-else class="text-caption text-grey-7 q-mt-sm">
                Vos serás el autor con permiso de escritura. El resto de los
                integrantes puede ver el documento en modo lectura por defecto.
              </div>
            </div>
          </q-card-section>

          <q-separator />

          <q-card-actions align="right" class="q-pa-md">
            <q-btn flat color="grey-7" label="Limpiar" @click="limpiarFormulario" />
            <q-btn
              color="primary"
              icon="publish"
              label="Publicar documento"
              :disable="!formularioValido"
              @click="publicarDocumento"
            />
          </q-card-actions>
        </q-card>
      </div>
    </div>

    <!-- ============ VISOR + RESUMEN IA ============ -->
    <q-dialog v-model="visorVisible" maximized transition-show="slide-up" transition-hide="slide-down">
      <q-card class="column" style="height: 100vh">
        <q-card-section class="row items-center q-pa-md bg-atd text-white">
          <q-icon name="description" size="24px" class="q-mr-sm" />
          <div class="text-subtitle1 text-weight-bold ellipsis">
            {{ documentoActual?.titulo }}
          </div>
          <q-space />
          <q-btn
            v-if="documentoActual?.url"
            flat
            round
            icon="download"
            @click="descargar(documentoActual)"
          >
            <q-tooltip>Descargar</q-tooltip>
          </q-btn>
          <q-btn flat round icon="close" v-close-popup>
            <q-tooltip>Cerrar</q-tooltip>
          </q-btn>
        </q-card-section>

        <div class="visor-body">
          <!-- Visor -->
          <div class="pdf-container">
            <iframe
              v-if="documentoActual?.tipo === 'PDF'"
              :src="documentoActual.url"
              class="pdf-frame"
              title="Visor de documento"
            />
            <div
              v-else-if="documentoActual?.contenido"
              class="full-height scroll q-pa-lg bg-white texto-doc"
            >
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
                  <q-btn
                    v-for="b in accionesResumen"
                    :key="b.label"
                    flat
                    dense
                    size="sm"
                    color="primary"
                    :icon="b.icon"
                    :label="b.label"
                    @click="b.handler"
                  />
                </div>
              </div>

              <div v-else class="text-center q-pa-md text-grey-7">
                <q-icon name="smart_toy" size="56px" color="grey-4" class="q-mb-md" />
                <div class="text-body2 q-mb-md">
                  Solicita al asistente IA un resumen del documento.
                </div>
                <q-btn
                  color="primary"
                  icon="auto_awesome"
                  label="Generar resumen"
                  @click="generarResumen"
                />
              </div>
            </div>
          </div>
        </div>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
  import { ref, computed } from 'vue';
  import { useQuasar } from 'quasar';
  import { useRouter } from 'vue-router';

  const $q = useQuasar();
  const router = useRouter();

  const subtitulo =
    'Consulta, visualiza y descarga los documentos preparatorios para las sesiones ' +
    'de la ATD. El asistente IA puede resumir cada documento para agilizar la lectura previa.';

  // === Datos ===
  const materiales = ref([
    {
      id: 1,
      titulo: 'Documento Base ATD 2025',
      descripcion: 'Marco general y puntos de partida para el debate de la Asamblea.',
      tipo: 'PDF',
      tamano: '1.2 MB',
      fecha: 'Mar 2025',
      icono: 'picture_as_pdf',
      url: '/documentos/documento-base-atd.pdf',
      nombreArchivo: 'documento-base-atd-2025.pdf',
    },
    {
      id: 2,
      titulo: 'Propuesta Salarial 2025',
      descripcion: 'Detalle de la propuesta de mejora salarial para el sector docente.',
      tipo: 'PDF',
      tamano: '850 KB',
      fecha: 'Mar 2025',
      icono: 'picture_as_pdf',
      url: '/documentos/propuesta-salarial.pdf',
      nombreArchivo: 'propuesta-salarial-2025.pdf',
    },
    {
      id: 3,
      titulo: 'Informe de Condiciones Laborales',
      descripcion: 'Relevamiento edilicio y laboral por establecimiento educativo.',
      tipo: 'PDF',
      tamano: '2.4 MB',
      fecha: 'Feb 2025',
      icono: 'picture_as_pdf',
      url: '/documentos/condiciones-laborales.pdf',
      nombreArchivo: 'condiciones-laborales-2025.pdf',
    },
    {
      id: 4,
      titulo: 'Plan de Formación Docente',
      descripcion: 'Lineamientos para el plan de capacitación y formación continua.',
      tipo: 'PDF',
      tamano: '1.8 MB',
      fecha: 'Feb 2025',
      icono: 'picture_as_pdf',
      url: '/documentos/plan-formacion.pdf',
      nombreArchivo: 'plan-formacion-2025.pdf',
    },
  ]);

  // === Búsqueda ===
  const filtro = ref('');
  const materialesFiltrados = computed(() => {
    const q = filtro.value?.toLowerCase().trim() ?? '';
    if (!q) return materiales.value;
    return materiales.value.filter(
      (m) =>
        m.titulo.toLowerCase().includes(q) ||
        m.descripcion.toLowerCase().includes(q),
    );
  });

  // === Badges y acciones dinámicas (v-for) ===
  const badgesDe = (m) => {
    const list = [
      { label: m.tipo, color: 'blue-1', textColor: 'primary' },
      { label: m.tamano, color: 'grey-3', textColor: 'grey-8' },
      { label: m.fecha, color: 'grey-3', textColor: 'grey-8' },
    ];
    if (m.estado) list.push({ label: m.estado, color: 'amber-2', textColor: 'amber-9' });
    return list;
  };

  const accionesDe = (m) => {
    const list = [];
    if (m.url) {
      list.push({ label: 'Descargar', icon: 'download', flat: true, round: true, color: 'primary', handler: descargar });
    }
    list.push({ label: 'Visualizar', icon: 'visibility', flat: false, round: false, color: 'primary', handler: abrirDocumento });
    if (m.estado === 'En votación') {
      list.push({ label: 'Votar', icon: 'how_to_vote', flat: false, round: false, color: 'deep-orange', handler: irAVotar });
    }
    return list;
  };

  // === Estado del visor ===
  const visorVisible = ref(false);
  const documentoActual = ref(null);
  const resumen = ref('');
  const cargandoResumen = ref(false);

  // === Acciones del visor ===
  function abrirDocumento(m) {
    documentoActual.value = m;
    resumen.value = '';
    cargandoResumen.value = false;
    visorVisible.value = true;
  }

  function descargar(m) {
    if (!m?.url) return;
    const link = document.createElement('a');
    link.href = m.url;
    link.download = m.nombreArchivo || m.titulo;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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

  // === Usuarios y permisos ===
  // En producción: fetch('/api/usuarios')
  const usuarios = ref([
    { id: 1, nombre: 'Nicolás Barone' },
    { id: 2, nombre: 'Laura Giménez' },
    { id: 3, nombre: 'Martín Sosa' },
    { id: 4, nombre: 'Carla Méndez' },
    { id: 5, nombre: 'Diego Fernández' },
    { id: 6, nombre: 'Sofía Ramírez' },
  ]);

  const permisos = ['Lectura', 'Escritura'];
  const usuarioSeleccionado = ref(null);
  const permisoSeleccionado = ref('Lectura');

  const usuariosDisponibles = computed(() =>
    usuarios.value.filter((u) => !nuevo.value.permisos.some((p) => p.id === u.id)),
  );

  // === Formulario de nuevo documento ===
  const crearNuevo = () => ({
    titulo: '',
    descripcion: '',
    contenido: '',
    archivo: null,
    permisos: [],
  });

  const nuevo = ref(crearNuevo());

  const formularioValido = computed(
    () =>
      nuevo.value.titulo.trim().length > 0 &&
      (nuevo.value.contenido.trim().length > 0 || !!nuevo.value.archivo),
  );

  function agregarPermiso() {
    const u = usuarios.value.find((x) => x.id === usuarioSeleccionado.value);
    if (!u) return;
    nuevo.value.permisos.push({
      id: u.id,
      nombre: u.nombre,
      permiso: permisoSeleccionado.value,
    });
    usuarioSeleccionado.value = null;
    permisoSeleccionado.value = 'Lectura';
  }

  function quitarPermiso(id) {
    nuevo.value.permisos = nuevo.value.permisos.filter((p) => p.id !== id);
  }

  function limpiarFormulario() {
    nuevo.value = crearNuevo();
    usuarioSeleccionado.value = null;
    permisoSeleccionado.value = 'Lectura';
  }

  function publicarDocumento() {
    if (!formularioValido.value) return;

    const { titulo, descripcion, contenido, archivo, permisos: permisosDoc } = nuevo.value;

    const esArchivo = !!archivo;
    const doc = {
      id: Date.now(),
      titulo: titulo.trim(),
      descripcion: descripcion.trim() || 'Documento propuesto para votación.',
      contenido: contenido.trim(),
      tipo: esArchivo ? (archivo.name.toLowerCase().endsWith('.pdf') ? 'PDF' : 'Archivo') : 'Documento',
      tamano: esArchivo ? `${Math.max(1, Math.round(archivo.size / 1024))} KB` : '—',
      fecha: 'Hoy',
      icono: esArchivo ? 'picture_as_pdf' : 'article',
      url: esArchivo ? URL.createObjectURL(archivo) : '',
      nombreArchivo: archivo?.name,
      estado: 'En votación',
      autor: 'Nicolás Barone', // reemplazar por usuario logueado
      permisos: [...permisosDoc],
    };

    // 🔌 Acá iría el POST al backend:
    // await fetch('/api/materiales', { method: 'POST', body: ... });

    materiales.value.unshift(doc);
    limpiarFormulario();

    $q.notify({
      type: 'positive',
      message: 'Documento publicado',
      caption: 'Ya está disponible para visualización y votación.',
      actions: [
        { label: 'Ir a votar', color: 'white', handler: () => irAVotar(doc) },
      ],
    });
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