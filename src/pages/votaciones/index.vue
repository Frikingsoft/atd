<template>
  <q-page class="q-pa-md">
    <div class="page-container">
      <!-- Encabezado -->
      <div class="row items-center q-mb-sm">
        <q-btn flat round dense icon="arrow_back" color="primary" class="q-mr-sm" @click="router.push('/materiales')">
          <q-tooltip>Volver a materiales</q-tooltip>
        </q-btn>
        <q-icon name="how_to_vote" size="28px" color="primary" class="q-mr-sm" />
        <div class="text-h5 text-weight-bold text-atd">Votaciones</div>
      </div>

      <p class="text-body2 text-grey-7 q-mb-md">{{ subtitulo }}</p>

      <!-- Selector de documento -->
      <div class="row q-col-gutter-md items-center q-mb-lg">
        <div class="col-12 col-md-6">
          <q-select
            v-model="documentoSeleccionado"
            :options="documentos"
            option-label="titulo"
            label="Documento en votación"
            outlined
            dense
            :disable="!documentos.length"
          >
            <template v-slot:prepend>
              <q-icon name="description" />
            </template>
          </q-select>
        </div>
      </div>

      <template v-if="documentoSeleccionado">
        <div class="row q-col-gutter-lg">
          <!-- Columna izquierda: documento + voto -->
          <div class="col-12 col-md-7">
            <!-- Info del documento -->
            <q-card class="info-card q-pa-md q-mb-lg">
              <div class="row items-start no-wrap">
                <q-avatar size="44px" color="blue-1" text-color="primary" class="q-mr-md">
                  <q-icon :name="documentoSeleccionado.icono || 'description'" size="24px" />
                </q-avatar>

                <div class="col" style="min-width: 0">
                  <div class="text-subtitle1 text-weight-bold text-atd ellipsis">
                    {{ documentoSeleccionado.titulo }}
                  </div>
                  <div class="text-body2 text-grey-7">
                    {{ documentoSeleccionado.descripcion }}
                  </div>
                  <div class="row q-mt-xs q-gutter-xs">
                    <q-badge
                      v-for="b in badgesDoc"
                      :key="b.label"
                      :color="b.color"
                      :text-color="b.textColor"
                    >
                      {{ b.label }}
                    </q-badge>
                  </div>
                </div>

                <q-btn
                  flat
                  color="primary"
                  icon="visibility"
                  label="Ver documento"
                  class="q-ml-sm"
                  @click="visorVisible = true"
                />
              </div>
            </q-card>

            <!-- Panel de voto -->
            <q-card class="voto-card q-pa-md">
              <div class="text-subtitle1 text-weight-bold text-atd q-mb-md">
                <q-icon name="ballot" size="20px" class="q-mr-xs" />
                Emití tu voto
              </div>

              <div class="row q-col-gutter-md">
                <div v-for="op in opcionesVoto" :key="op.valor" class="col-12 col-sm-4">
                  <div
                    class="voto-option"
                    :class="[op.valor, { selected: votoSeleccionado === op.valor }]"
                    @click="votoSeleccionado = op.valor"
                  >
                    <q-icon :name="op.icon" size="36px" :color="op.color" class="q-mb-xs" />
                    <div class="text-body2 text-weight-bold text-atd">{{ op.label }}</div>
                    <q-icon
                      v-if="votoSeleccionado === op.valor"
                      name="check_circle"
                      color="primary"
                      size="18px"
                      class="q-mt-xs"
                    />
                  </div>
                </div>
              </div>

              <div class="row items-center q-mt-lg q-col-gutter-sm">
                <div class="col-12 col-sm">
                  <div v-if="miVoto" class="text-body2 text-grey-8">
                    Tu voto registrado:
                    <q-badge
                      :color="badgeDe(miVoto.voto).color"
                      :text-color="badgeDe(miVoto.voto).textColor"
                      class="q-ml-xs"
                    >
                      {{ labelDe(miVoto.voto) }}
                    </q-badge>
                  </div>
                  <div v-else class="text-body2 text-grey-7">
                    Todavía no registraste tu voto.
                  </div>
                </div>

                <div class="col-12 col-sm-auto">
                  <q-btn
                    color="primary"
                    :icon="miVoto ? 'swap_horiz' : 'how_to_vote'"
                    :label="miVoto ? 'Cambiar voto' : 'Confirmar voto'"
                    :disable="!puedeConfirmar"
                    @click="confirmarVoto"
                  />
                </div>
              </div>
            </q-card>
          </div>

          <!-- Columna derecha: resultados + votos -->
          <div class="col-12 col-md-5">
            <!-- Resultados -->
            <q-card class="result-card q-pa-md">
              <div class="row items-center q-mb-md">
                <div class="col text-subtitle1 text-weight-bold text-atd">
                  <q-icon name="bar_chart" size="20px" class="q-mr-xs" />
                  Resultados parciales
                </div>
                <div class="col-auto text-caption text-grey-7">
                  {{ totalVotos }} {{ totalVotos === 1 ? 'voto' : 'votos' }}
                </div>
              </div>

              <div v-for="r in resultados" :key="r.valor" class="q-mb-md">
                <div class="row items-center q-mb-xs">
                  <q-icon :name="r.icon" :color="r.color" size="18px" class="q-mr-xs" />
                  <div class="col text-body2 text-atd">{{ r.label }}</div>
                  <div class="col-auto text-body2 text-weight-bold text-atd">{{ r.count }}</div>
                  <div class="col-auto text-caption text-grey-7 q-ml-sm pct-col">
                    {{ r.porcentaje }}%
                  </div>
                </div>
                <q-linear-progress
                  :value="r.porcentaje / 100"
                  :color="r.color"
                  track-color="grey-3"
                  rounded
                  size="8px"
                />
              </div>

              <q-separator class="q-my-md" />

              <div class="row items-center">
                <div class="col text-caption text-grey-7">Participación</div>
                <div class="col-auto text-caption text-grey-8 text-weight-bold">
                  {{ totalVotos }} / {{ totalHabilitados }} ({{ participacion }}%)
                </div>
              </div>
              <q-linear-progress
                :value="participacion / 100"
                color="blue-5"
                track-color="grey-3"
                rounded
                size="6px"
                class="q-mt-xs"
              />
            </q-card>

            <!-- Votos emitidos -->
            <q-card class="votantes-card q-pa-md q-mt-lg">
              <div class="text-subtitle1 text-weight-bold text-atd q-mb-sm">
                <q-icon name="groups" size="20px" class="q-mr-xs" />
                Votos emitidos
              </div>

              <div v-if="documentoSeleccionado.votos.length" class="votantes-list scroll">
                <div
                  v-for="v in documentoSeleccionado.votos"
                  :key="v.usuarioId"
                  class="votante-row row no-wrap items-center q-px-sm q-py-xs"
                >
                  <q-avatar size="26px" color="blue-1" text-color="primary" class="q-mr-sm">
                    <q-icon name="person" size="15px" />
                  </q-avatar>
                  <div class="col text-body2 text-atd ellipsis">
                    {{ v.nombre }}
                    <span v-if="v.usuarioId === usuarioActual.id" class="text-caption text-primary">
                      (vos)
                    </span>
                  </div>
                  <q-badge
                    :color="badgeDe(v.voto).color"
                    :text-color="badgeDe(v.voto).textColor"
                  >
                    {{ labelDe(v.voto) }}
                  </q-badge>
                </div>
              </div>

              <div v-else class="text-caption text-grey-7">
                Aún no hay votos registrados.
              </div>
            </q-card>
          </div>
        </div>
      </template>

      <!-- Sin documentos -->
      <div v-else class="text-center q-pa-xl text-grey-7">
        <q-icon name="how_to_vote" size="64px" color="grey-4" class="q-mb-md" />
        <div class="text-body1">No hay documentos en votación.</div>
      </div>
    </div>

    <!-- Visor de documento -->
    <q-dialog v-model="visorVisible" maximized transition-show="slide-up" transition-hide="slide-down">
      <q-card class="column" style="height: 100vh">
        <q-card-section class="row items-center q-pa-md bg-atd text-white">
          <q-icon name="description" size="24px" class="q-mr-sm" />
          <div class="text-subtitle1 text-weight-bold ellipsis">
            {{ documentoSeleccionado?.titulo }}
          </div>
          <q-space />
          <q-btn flat round icon="close" v-close-popup>
            <q-tooltip>Cerrar</q-tooltip>
          </q-btn>
        </q-card-section>

        <div class="visor-body">
          <div class="pdf-container">
            <iframe
              v-if="documentoSeleccionado?.url"
              :src="documentoSeleccionado.url"
              class="pdf-frame"
              title="Visor de documento"
            />
            <div
              v-else-if="documentoSeleccionado?.contenido"
              class="full-height scroll q-pa-lg bg-white texto-doc"
            >
              {{ documentoSeleccionado.contenido }}
            </div>
            <div v-else class="full-height flex flex-center column text-grey-7 q-pa-lg">
              <q-icon name="insert_drive_file" size="64px" color="grey-4" class="q-mb-md" />
              <div class="text-body2">Este documento no tiene vista previa.</div>
            </div>
          </div>
        </div>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
  import { ref, computed, watch, onMounted } from 'vue';
  import { useQuasar } from 'quasar';
  import { useRoute, useRouter } from 'vue-router';

  const $q = useQuasar();
  const route = useRoute();
  const router = useRouter();

  const subtitulo =
    'Votá los documentos propuestos por la positiva, por la negativa o mediante ' +
    'abstención. Los resultados se actualizan a medida que se registran los votos.';

  // === Usuario actual (reemplazar por store/auth) ===
  const usuarioActual = { id: 1, nombre: 'Nicolás Barone' };

  const usuarios = ref([
    { id: 1, nombre: 'Nicolás Barone' },
    { id: 2, nombre: 'Laura Giménez' },
    { id: 3, nombre: 'Martín Sosa' },
    { id: 4, nombre: 'Carla Méndez' },
    { id: 5, nombre: 'Diego Fernández' },
    { id: 6, nombre: 'Sofía Ramírez' },
    { id: 7, nombre: 'Javier Torres' },
    { id: 8, nombre: 'Paula Ríos' },
  ]);

  // === Documentos en votación (mock — reemplazar por GET /api/votaciones) ===
  const documentos = ref([
    {
      id: 1,
      titulo: 'Documento Base ATD 2025',
      descripcion: 'Marco general y puntos de partida para el debate de la Asamblea.',
      tipo: 'PDF',
      fecha: 'Mar 2025',
      estado: 'En votación',
      icono: 'picture_as_pdf',
      url: '/documentos/documento-base-atd.pdf',
      contenido: '',
      votos: [
        { usuarioId: 2, nombre: 'Laura Giménez', voto: 'positiva' },
        { usuarioId: 3, nombre: 'Martín Sosa', voto: 'negativa' },
        { usuarioId: 4, nombre: 'Carla Méndez', voto: 'abstencion' },
        { usuarioId: 5, nombre: 'Diego Fernández', voto: 'positiva' },
        { usuarioId: 6, nombre: 'Sofía Ramírez', voto: 'positiva' },
      ],
    },
    {
      id: 2,
      titulo: 'Propuesta Salarial 2025',
      descripcion: 'Detalle de la propuesta de mejora salarial para el sector docente.',
      tipo: 'PDF',
      fecha: 'Mar 2025',
      estado: 'En votación',
      icono: 'picture_as_pdf',
      url: '/documentos/propuesta-salarial.pdf',
      contenido: '',
      votos: [
        { usuarioId: 2, nombre: 'Laura Giménez', voto: 'positiva' },
        { usuarioId: 3, nombre: 'Martín Sosa', voto: 'positiva' },
        { usuarioId: 4, nombre: 'Carla Méndez', voto: 'negativa' },
        { usuarioId: 7, nombre: 'Javier Torres', voto: 'abstencion' },
      ],
    },
  ]);

  // === Opciones de voto ===
  const opcionesVoto = [
    {
      valor: 'positiva',
      label: 'Por la positiva',
      icon: 'thumb_up',
      color: 'positive',
      badgeColor: 'green-2',
      badgeTextColor: 'green-9',
    },
    {
      valor: 'negativa',
      label: 'Por la negativa',
      icon: 'thumb_down',
      color: 'negative',
      badgeColor: 'red-2',
      badgeTextColor: 'red-9',
    },
    {
      valor: 'abstencion',
      label: 'Abstención',
      icon: 'remove_circle_outline',
      color: 'grey-7',
      badgeColor: 'grey-3',
      badgeTextColor: 'grey-8',
    },
  ];

  const opcionDe = (valor) => opcionesVoto.find((o) => o.valor === valor);
  const labelDe = (valor) => opcionDe(valor)?.label ?? valor;
  const badgeDe = (valor) => {
    const op = opcionDe(valor);
    return {
      color: op?.badgeColor ?? 'grey-3',
      textColor: op?.badgeTextColor ?? 'grey-8',
    };
  };

  // === Estado de selección ===
  const documentoSeleccionado = ref(null);
  const votoSeleccionado = ref(null);
  const visorVisible = ref(false);

  // === Computados ===
  const totalVotos = computed(() => documentoSeleccionado.value?.votos.length ?? 0);
  const totalHabilitados = computed(() => usuarios.value.length);
  const participacion = computed(() =>
    totalHabilitados.value
      ? Math.round((totalVotos.value / totalHabilitados.value) * 100)
      : 0,
  );

  const miVoto = computed(() => {
    const doc = documentoSeleccionado.value;
    if (!doc) return null;
    return doc.votos.find((v) => v.usuarioId === usuarioActual.id) ?? null;
  });

  const puedeConfirmar = computed(
    () => !!votoSeleccionado.value && votoSeleccionado.value !== miVoto.value?.voto,
  );

  const resultados = computed(() => {
    const doc = documentoSeleccionado.value;
    return opcionesVoto.map((op) => {
      const count = doc ? doc.votos.filter((v) => v.voto === op.valor).length : 0;
      const porcentaje = totalVotos.value
        ? Math.round((count / totalVotos.value) * 100)
        : 0;
      return { ...op, count, porcentaje };
    });
  });

  const badgesDoc = computed(() => {
    const doc = documentoSeleccionado.value;
    if (!doc) return [];
    return [
      { label: doc.tipo, color: 'blue-1', textColor: 'primary' },
      { label: doc.fecha, color: 'grey-3', textColor: 'grey-8' },
      { label: doc.estado, color: 'amber-2', textColor: 'amber-9' },
    ].filter((b) => !!b.label);
  });

  // === Sincronización con la URL (?documentoId=) ===
  onMounted(() => {
    const id = route.query.documentoId;
    const doc =
      documentos.value.find((d) => String(d.id) === String(id)) ||
      documentos.value[0] ||
      null;
    documentoSeleccionado.value = doc;
  });

  watch(documentoSeleccionado, (doc) => {
    if (!doc) return;
    if (String(route.query.documentoId) !== String(doc.id)) {
      router.replace({ query: { ...route.query, documentoId: doc.id } });
    }
    votoSeleccionado.value = miVoto.value?.voto ?? null;
  });

  watch(
    () => route.query.documentoId,
    (id) => {
      if (!id) return;
      if (String(documentoSeleccionado.value?.id) === String(id)) return;
      const doc = documentos.value.find((d) => String(d.id) === String(id));
      if (doc) documentoSeleccionado.value = doc;
    },
  );

  // === Acciones ===
  function confirmarVoto() {
    const doc = documentoSeleccionado.value;
    const voto = votoSeleccionado.value;
    if (!doc || !voto) return;

    const existente = doc.votos.find((v) => v.usuarioId === usuarioActual.id);

    // 🔌 Reemplazar por POST /api/votaciones { documentoId, usuarioId, voto }
    if (existente) {
      existente.voto = voto;
    } else {
      doc.votos.push({
        usuarioId: usuarioActual.id,
        nombre: usuarioActual.nombre,
        voto,
      });
    }

    $q.notify({
      type: 'positive',
      message: existente ? 'Voto actualizado' : 'Voto registrado',
      caption: `Tu voto: ${labelDe(voto)}`,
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

  /* Tarjetas */
  .info-card,
  .voto-card,
  .result-card,
  .votantes-card {
    border-radius: 12px;
    border: 1px solid #e3e8f0;
    box-shadow: none;
  }

  /* Opciones de voto */
  .voto-option {
    border: 2px solid #e3e8f0;
    border-radius: 12px;
    background: #fff;
    cursor: pointer;
    padding: 16px 8px;
    text-align: center;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    user-select: none;
    transition: border-color 0.15s ease, background-color 0.15s ease, transform 0.15s ease;
  }

  .voto-option:hover {
    border-color: #c5d5ea;
    transform: translateY(-1px);
  }

  .voto-option.positiva.selected {
    border-color: #2e7d32;
    background: #e8f5e9;
  }

  .voto-option.negativa.selected {
    border-color: #c62828;
    background: #ffebee;
  }

  .voto-option.abstencion.selected {
    border-color: #616161;
    background: #f5f5f5;
  }

  .pct-col {
    min-width: 42px;
    text-align: right;
  }

  /* Lista de votos */
  .votantes-list {
    max-height: 260px;
    overflow-y: auto;
  }

  .votante-row {
    background: #f7f9fc;
    border: 1px solid #e3e8f0;
    border-radius: 8px;
    margin-bottom: 6px;
  }

  /* Visor */
  .visor-body {
    display: flex;
    flex: 1;
    overflow: hidden;
    background: #f5f5f5;
  }

  .pdf-container {
    flex: 1;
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
</style>