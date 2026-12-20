<template>
  <q-page class="q-pa-md">
    <div class="page-container">
      <!-- Encabezado -->
      <div class="row items-center q-mb-sm">
        <q-btn flat round dense icon="arrow_back" color="primary" class="q-mr-sm" @click="router.push('/')">
          <q-tooltip>Volver al inicio</q-tooltip>
        </q-btn>
        <q-icon name="bar_chart" size="28px" color="primary" class="q-mr-sm" />
        <div class="text-h5 text-weight-bold text-atd">Resultados de Votaciones</div>
      </div>

      <p class="text-body2 text-grey-7 q-mb-md">{{ subtitulo }}</p>

      <!-- Filtros -->
      <div class="row q-col-gutter-md items-center q-mb-lg">
        <div class="col-12 col-md-auto">
          <q-btn-toggle
            v-model="sistemaFiltro"
            :options="opcionesSistema"
            unelevated
            no-caps
            toggle-color="primary"
            color="white"
            text-color="grey-8"
            class="system-toggle"
          />
        </div>
        <div class="col-12 col-md">
          <q-input
            v-model="filtro"
            placeholder="Buscar votación..."
            dense
            outlined
            clearable
            class="search-input"
          >
            <template v-slot:prepend>
              <q-icon name="search" />
            </template>
          </q-input>
        </div>
      </div>

      <!-- Resumen -->
      <div class="row q-col-gutter-md q-mb-lg">
        <div v-for="s in stats" :key="s.label" class="col-6 col-md-3">
          <q-card class="stat-card q-pa-md">
            <div class="row items-center no-wrap">
              <q-avatar size="38px" color="blue-1" text-color="primary" class="q-mr-sm">
                <q-icon :name="s.icon" size="20px" />
              </q-avatar>
              <div style="min-width: 0">
                <div class="text-h6 text-weight-bold text-atd" style="line-height: 1.1">
                  {{ s.value }}
                </div>
                <div class="text-caption text-grey-7 ellipsis">{{ s.label }}</div>
              </div>
            </div>
          </q-card>
        </div>
      </div>

      <!-- Grilla de resultados -->
      <div v-if="votacionesFiltradas.length" class="resultados-grid">
        <q-card v-for="v in votacionesFiltradas" :key="v.id" class="resultado-card">
          <div class="q-pa-md">
            <div class="row items-start no-wrap">
              <q-avatar size="40px" color="blue-1" text-color="primary" class="q-mr-md">
                <q-icon :name="v.icono || 'how_to_vote'" size="22px" />
              </q-avatar>

              <div class="col" style="min-width: 0">
                <div class="row items-center no-wrap">
                  <div class="col text-subtitle2 text-weight-bold text-atd ellipsis">
                    {{ v.titulo }}
                  </div>
                  <q-badge
                    :color="badgeEstado(v).color"
                    :text-color="badgeEstado(v).textColor"
                    class="q-ml-sm"
                  >
                    {{ estadoDe(v) }}
                  </q-badge>
                </div>
                <div class="text-caption text-grey-7 ellipsis">{{ v.descripcion }}</div>
                <div class="row q-mt-xs q-gutter-xs">
                  <q-badge
                    v-for="b in badgesDe(v)"
                    :key="b.label"
                    :color="b.color"
                    :text-color="b.textColor"
                  >
                    {{ b.label }}
                  </q-badge>
                </div>
              </div>
            </div>

            <!-- Barras de resultados -->
            <div class="q-mt-md">
              <div v-for="r in resultadosDe(v)" :key="r.valor" class="q-mb-sm">
                <div class="row items-center no-wrap q-mb-xs">
                  <q-icon :name="r.icon" :color="r.color" size="16px" class="q-mr-xs" />
                  <div class="col text-caption text-grey-8 ellipsis">{{ r.label }}</div>
                  <div class="col-auto text-caption text-weight-bold text-atd q-ml-sm">
                    {{ r.count }}
                  </div>
                  <div class="col-auto text-caption text-grey-7 q-ml-sm pct-col">
                    {{ r.porcentaje }}%
                  </div>
                </div>
                <q-linear-progress
                  :value="r.porcentaje / 100"
                  :color="r.color"
                  track-color="grey-3"
                  rounded
                  size="6px"
                />
              </div>
            </div>

            <q-separator class="q-my-sm" />

            <!-- Participación -->
            <div class="row items-center">
              <div class="col text-caption text-grey-7">Participación</div>
              <div class="col-auto text-caption text-weight-bold text-grey-8">
                {{ v.votos.length }} / {{ v.habilitados }} ({{ participacionDe(v) }}%)
              </div>
            </div>
            <q-linear-progress
              :value="participacionDe(v) / 100"
              color="blue-5"
              track-color="grey-3"
              rounded
              size="5px"
              class="q-mt-xs"
            />
          </div>

          <q-separator />

          <q-card-actions align="right" class="q-pa-sm q-px-md">
            <q-btn
              v-for="a in accionesDe(v)"
              :key="a.label"
              flat
              size="sm"
              :color="a.color"
              :icon="a.icon"
              :label="a.label"
              @click="a.handler(v)"
            />
          </q-card-actions>
        </q-card>
      </div>

      <!-- Sin resultados -->
      <div v-else class="text-center q-pa-xl text-grey-7">
        <q-icon name="search_off" size="64px" color="grey-4" class="q-mb-md" />
        <div class="text-body1">No se encontraron votaciones finalizadas.</div>
      </div>
    </div>

    <!-- Dialog detalle -->
    <q-dialog v-model="detalleVisible">
      <q-card class="detalle-card" style="width: 660px; max-width: 95vw">
        <q-card-section class="bg-atd text-white row items-center q-pa-md">
          <q-icon name="bar_chart" size="22px" class="q-mr-sm" />
          <div class="text-subtitle1 text-weight-bold ellipsis">
            {{ votacionDetalle?.titulo }}
          </div>
          <q-space />
          <q-btn flat round dense icon="close" v-close-popup />
        </q-card-section>

        <q-card-section v-if="votacionDetalle" class="q-pa-md scroll" style="max-height: 68vh">
          <div class="row items-center q-mb-sm">
            <q-badge
              v-for="b in badgesDe(votacionDetalle)"
              :key="b.label"
              :color="b.color"
              :text-color="b.textColor"
              class="q-mr-xs"
            >
              {{ b.label }}
            </q-badge>
            <q-space />
            <q-badge
              :color="badgeEstado(votacionDetalle).color"
              :text-color="badgeEstado(votacionDetalle).textColor"
            >
              {{ estadoDe(votacionDetalle) }}
            </q-badge>
          </div>

          <div class="text-body2 text-grey-8 q-mb-md">
            {{ votacionDetalle.descripcion }}
          </div>

          <!-- Campos -->
          <div class="row q-col-gutter-sm q-mb-md">
            <div v-for="campo in camposDetalle" :key="campo.label" class="col-6 col-sm-4">
              <div class="text-caption text-grey-7">{{ campo.label }}</div>
              <div class="text-body2 text-atd text-weight-medium">{{ campo.valor }}</div>
            </div>
          </div>

          <!-- Barras -->
          <div class="q-mb-md">
            <div v-for="r in resultadosDe(votacionDetalle)" :key="r.valor" class="q-mb-sm">
              <div class="row items-center no-wrap q-mb-xs">
                <q-icon :name="r.icon" :color="r.color" size="16px" class="q-mr-xs" />
                <div class="col text-caption text-grey-8 ellipsis">{{ r.label }}</div>
                <div class="col-auto text-caption text-weight-bold text-atd q-ml-sm">
                  {{ r.count }}
                </div>
                <div class="col-auto text-caption text-grey-7 q-ml-sm pct-col">
                  {{ r.porcentaje }}%
                </div>
              </div>
              <q-linear-progress
                :value="r.porcentaje / 100"
                :color="r.color"
                track-color="grey-3"
                rounded
                size="6px"
              />
            </div>
          </div>

          <!-- Votos emitidos -->
          <div class="text-subtitle2 text-weight-bold text-atd q-mb-sm">
            <q-icon name="groups" size="18px" class="q-mr-xs" />
            Votos emitidos
          </div>

          <div class="votantes-list">
            <div
              v-for="voto in votacionDetalle.votos"
              :key="voto.usuarioId"
              class="votante-row row no-wrap items-center q-px-sm q-py-xs"
            >
              <q-avatar size="26px" color="blue-1" text-color="primary" class="q-mr-sm">
                <q-icon name="person" size="15px" />
              </q-avatar>
              <div class="col text-body2 text-atd ellipsis">{{ voto.nombre }}</div>
              <q-badge
                :color="badgeDe(voto.voto).color"
                :text-color="badgeDe(voto.voto).textColor"
              >
                {{ labelDe(voto.voto) }}
              </q-badge>
            </div>
          </div>
        </q-card-section>

        <q-separator />

        <q-card-actions align="right" class="q-pa-md">
          <q-btn
            flat
            color="primary"
            icon="download"
            label="Descargar CSV"
            @click="descargarCSV(votacionDetalle)"
          />
          <q-btn color="primary" label="Cerrar" v-close-popup />
        </q-card-actions>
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
    'Historial de votaciones finalizadas de la ATD con el detalle de resultados ' +
    'por la positiva, por la negativa y abstenciones.';

  // === Usuarios (mock — reemplazar por /api/usuarios) ===
  const usuarios = [
    { id: 1, nombre: 'Nicolás Barone' },
    { id: 2, nombre: 'Laura Giménez' },
    { id: 3, nombre: 'Martín Sosa' },
    { id: 4, nombre: 'Carla Méndez' },
    { id: 5, nombre: 'Diego Fernández' },
    { id: 6, nombre: 'Sofía Ramírez' },
    { id: 7, nombre: 'Javier Torres' },
    { id: 8, nombre: 'Paula Ríos' },
  ];

  function crearVotos(pos, neg, abs) {
    const votos = [];
    let idx = 0;
    const push = (voto, n) => {
      for (let k = 0; k < n; k++) {
        const u = usuarios[idx++ % usuarios.length];
        votos.push({ usuarioId: u.id, nombre: u.nombre, voto });
      }
    };
    push('positiva', pos);
    push('negativa', neg);
    push('abstencion', abs);
    return votos;
  }

  // === Votaciones finalizadas (mock — reemplazar por GET /api/resultados) ===
  const votaciones = ref([
    {
      id: 1,
      titulo: 'Documento Base ATD 2024',
      descripcion: 'Marco general y puntos de partida debatidos en la Asamblea 2024.',
      sistema: 'Secundaria',
      tipo: 'Nacional',
      fecha: 'Dic 2024',
      habilitados: 10,
      icono: 'picture_as_pdf',
      url: '/documentos/documento-base-atd-2024.pdf',
      votos: crearVotos(5, 2, 1),
    },
    {
      id: 2,
      titulo: 'Propuesta Salarial 2024',
      descripcion: 'Mejora salarial para el sector docente elevada a la instancia nacional.',
      sistema: 'Primaria',
      tipo: 'Nacional',
      fecha: 'Nov 2024',
      habilitados: 9,
      icono: 'picture_as_pdf',
      url: '/documentos/propuesta-salarial-2024.pdf',
      votos: crearVotos(4, 2, 1),
    },
    {
      id: 3,
      titulo: 'Reglamento Interno ATD',
      descripcion: 'Actualización del reglamento de funcionamiento de las asambleas.',
      sistema: 'UTU',
      tipo: 'Nacional',
      fecha: 'Oct 2024',
      habilitados: 8,
      icono: 'article',
      url: '',
      votos: crearVotos(2, 4, 1),
    },
    {
      id: 4,
      titulo: 'Plan Edilicio 2024',
      descripcion: 'Prioridades de obras y mantenimiento por departamento.',
      sistema: 'Secundaria',
      tipo: 'Departamental',
      fecha: 'Set 2024',
      habilitados: 7,
      icono: 'picture_as_pdf',
      url: '/documentos/plan-edilicio-2024.pdf',
      votos: crearVotos(5, 1, 0),
    },
    {
      id: 5,
      titulo: 'Plan de Formación Docente 2024',
      descripcion: 'Lineamientos de capacitación y formación continua para el año.',
      sistema: 'UTU',
      tipo: 'Departamental',
      fecha: 'Ago 2024',
      habilitados: 8,
      icono: 'article',
      url: '',
      votos: crearVotos(3, 3, 1),
    },
    {
      id: 6,
      titulo: 'Informe de Condiciones Laborales 2024',
      descripcion: 'Relevamiento edilicio y laboral por establecimiento educativo.',
      sistema: 'Primaria',
      tipo: 'Nacional',
      fecha: 'Jul 2024',
      habilitados: 8,
      icono: 'picture_as_pdf',
      url: '/documentos/condiciones-laborales-2024.pdf',
      votos: crearVotos(6, 1, 0),
    },
  ]);

  // === Opciones de voto ===
  const opcionesVoto = [
    { valor: 'positiva', label: 'Por la positiva', icon: 'thumb_up', color: 'positive', badgeColor: 'green-2', badgeTextColor: 'green-9' },
    { valor: 'negativa', label: 'Por la negativa', icon: 'thumb_down', color: 'negative', badgeColor: 'red-2', badgeTextColor: 'red-9' },
    { valor: 'abstencion', label: 'Abstención', icon: 'remove_circle_outline', color: 'grey-7', badgeColor: 'grey-3', badgeTextColor: 'grey-8' },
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

  // === Sistemas ===
  const sistemas = {
    Primaria: { badgeBg: 'blue-1', badgeText: 'primary' },
    Secundaria: { badgeBg: 'teal-1', badgeText: 'teal-9' },
    UTU: { badgeBg: 'orange-1', badgeText: 'deep-orange-9' },
  };
  const sistemaBadge = (s) => sistemas[s] ?? { badgeBg: 'grey-3', badgeText: 'grey-8' };

  const opcionesSistema = [
    { label: 'Todos', value: 'Todos' },
    { label: 'Primaria', value: 'Primaria', icon: 'school' },
    { label: 'Secundaria', value: 'Secundaria', icon: 'menu_book' },
    { label: 'UTU', value: 'UTU', icon: 'engineering' },
  ];

  // === Filtros ===
  const sistemaFiltro = ref('Todos');
  const filtro = ref('');

  const votacionesFiltradas = computed(() => {
    const q = filtro.value?.toLowerCase().trim() ?? '';
    return votaciones.value.filter((v) => {
      const okSistema = sistemaFiltro.value === 'Todos' || v.sistema === sistemaFiltro.value;
      const okTexto =
        !q ||
        v.titulo.toLowerCase().includes(q) ||
        v.descripcion.toLowerCase().includes(q);
      return okSistema && okTexto;
    });
  });

  // === Helpers de resultado ===
  const estadoDe = (v) => {
    const pos = v.votos.filter((x) => x.voto === 'positiva').length;
    const neg = v.votos.filter((x) => x.voto === 'negativa').length;
    return pos > neg ? 'Aprobada' : 'Rechazada';
  };

  const badgeEstado = (v) =>
    estadoDe(v) === 'Aprobada'
      ? { color: 'green-2', textColor: 'green-9' }
      : { color: 'red-2', textColor: 'red-9' };

  const participacionDe = (v) =>
    v.habilitados ? Math.round((v.votos.length / v.habilitados) * 100) : 0;

  const resultadosDe = (v) => {
    const total = v.votos.length;
    return opcionesVoto.map((op) => {
      const count = v.votos.filter((x) => x.voto === op.valor).length;
      const porcentaje = total ? Math.round((count / total) * 100) : 0;
      return { ...op, count, porcentaje };
    });
  };

  const badgesDe = (v) => {
    const sb = sistemaBadge(v.sistema);
    return [
      { label: v.sistema, color: sb.badgeBg, textColor: sb.badgeText },
      { label: v.fecha, color: 'grey-3', textColor: 'grey-8' },
      { label: v.tipo, color: 'grey-3', textColor: 'grey-8' },
    ].filter((b) => !!b.label);
  };

  // === Estadísticas (sobre el listado filtrado) ===
  const stats = computed(() => {
    const list = votacionesFiltradas.value;
    const total = list.length;
    const aprobadas = list.filter((v) => estadoDe(v) === 'Aprobada').length;
    const rechazadas = total - aprobadas;
    const prom = total
      ? Math.round(list.reduce((acc, v) => acc + participacionDe(v), 0) / total)
      : 0;
    return [
      { label: 'Votaciones finalizadas', value: total, icon: 'how_to_vote' },
      { label: 'Aprobadas', value: aprobadas, icon: 'check_circle' },
      { label: 'Rechazadas', value: rechazadas, icon: 'cancel' },
      { label: 'Participación prom.', value: `${prom}%`, icon: 'groups' },
    ];
  });

  // === Detalle ===
  const detalleVisible = ref(false);
  const votacionDetalle = ref(null);

  function verDetalle(v) {
    votacionDetalle.value = v;
    detalleVisible.value = true;
  }

  const camposDetalle = computed(() => {
    const v = votacionDetalle.value;
    if (!v) return [];
    return [
      { label: 'Fecha', valor: v.fecha },
      { label: 'Sistema', valor: v.sistema },
      { label: 'Tipo de instancia', valor: v.tipo },
      { label: 'Habilitados', valor: v.habilitados },
      { label: 'Votos emitidos', valor: v.votos.length },
      { label: 'Participación', valor: `${participacionDe(v)}%` },
    ];
  });

  // === Acciones por tarjeta ===
  const accionesDe = (v) => [
    { label: 'Ver detalle', icon: 'bar_chart', color: 'primary', handler: verDetalle },
    { label: 'Descargar CSV', icon: 'download', color: 'primary', handler: descargarCSV },
  ];

  // === Exportar CSV ===
  function descargarCSV(v) {
    if (!v) return;
    const esc = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const positivos = v.votos.filter((x) => x.voto === 'positiva').length;
    const negativos = v.votos.filter((x) => x.voto === 'negativa').length;
    const abstenciones = v.votos.filter((x) => x.voto === 'abstencion').length;

    const lines = [
      [esc('Documento'), esc(v.titulo)].join(';'),
      [esc('Sistema'), esc(v.sistema)].join(';'),
      [esc('Tipo de instancia'), esc(v.tipo)].join(';'),
      [esc('Fecha'), esc(v.fecha)].join(';'),
      [esc('Estado'), esc(estadoDe(v))].join(';'),
      [esc('Habilitados'), esc(v.habilitados)].join(';'),
      [esc('Votos emitidos'), esc(v.votos.length)].join(';'),
      [esc('Participación %'), esc(participacionDe(v))].join(';'),
      '',
      [esc('Positiva'), esc(positivos)].join(';'),
      [esc('Negativa'), esc(negativos)].join(';'),
      [esc('Abstención'), esc(abstenciones)].join(';'),
      '',
      [esc('Usuario'), esc('Voto')].join(';'),
      ...v.votos.map((x) => [esc(x.nombre), esc(labelDe(x.voto))].join(';')),
    ];

    const blob = new Blob(['\ufeff' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `resultado-${v.id}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);

    $q.notify({ type: 'positive', message: 'Resultados exportados (.csv)' });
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

  .system-toggle {
    border: 1px solid #e3e8f0;
    border-radius: 10px;
    overflow: hidden;
  }

  .search-input {
    max-width: 480px;
  }

  /* Tarjetas */
  .stat-card,
  .resultado-card,
  .detalle-card {
    border-radius: 12px;
    border: 1px solid #e3e8f0;
    box-shadow: none;
  }

  .detalle-card {
    overflow: hidden;
  }

  /* Grilla */
  .resultados-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(430px, 1fr));
    gap: 16px;
  }

  .resultado-card {
    transition: box-shadow 0.2s ease, border-color 0.2s ease;
  }

  .resultado-card:hover {
    border-color: #c5d5ea;
    box-shadow: 0 4px 12px rgba(16, 29, 61, 0.08);
  }

  .pct-col {
    min-width: 42px;
    text-align: right;
  }

  /* Votos en dialog */
  .votantes-list {
    max-height: 220px;
    overflow-y: auto;
  }

  .votante-row {
    background: #f7f9fc;
    border: 1px solid #e3e8f0;
    border-radius: 8px;
    margin-bottom: 6px;
  }

  @media (max-width: 600px) {
    .resultados-grid {
      grid-template-columns: 1fr;
      gap: 12px;
    }
  }
</style>