<template>
  <q-page class="q-pa-md">
    <div class="page-container">
      <!-- Encabezado -->
      <div class="row items-center q-mb-sm">
        <q-btn flat round dense icon="arrow_back" color="primary" class="q-mr-sm" @click="router.push('/')">
          <q-tooltip>Volver al inicio</q-tooltip>
        </q-btn>
        <q-icon name="calendar_month" size="28px" color="primary" class="q-mr-sm" />
        <div class="text-h5 text-weight-bold text-atd">Calendario ATD</div>
      </div>

      <p class="text-body2 text-grey-7 q-mb-md">{{ subtitulo }}</p>

      <!-- Barra de filtros -->
      <div class="row items-center justify-between q-col-gutter-md q-mb-lg">
        <div class="col-12 col-md-auto">
          <div class="col-12 col-md-auto">
            <q-select v-model="institucionFiltro" :options="opcionesInstitucion" label="Institución" outlined dense
              emit-value map-options clearable style="min-width: 240px" />
            <div class="text-caption text-grey-7 q-mt-xs">
              Mostrando las votaciones de la institución seleccionada.
            </div>
          </div>
        </div>

        <div class="col-12 col-md-auto row items-center justify-end no-wrap">
          <q-btn flat round dense icon="chevron_left" color="primary" @click="cambiarMes(-1)">
            <q-tooltip>Mes anterior</q-tooltip>
          </q-btn>
          <div class="text-subtitle1 text-weight-bold text-atd q-px-sm text-capitalize mes-label">
            {{ tituloMes }}
          </div>
          <q-btn flat round dense icon="chevron_right" color="primary" @click="cambiarMes(1)">
            <q-tooltip>Mes siguiente</q-tooltip>
          </q-btn>
          <q-btn flat dense size="sm" color="primary" label="Hoy" class="q-ml-sm" @click="irAHoy" />
        </div>
      </div>

      <div v-if="cargando" class="row justify-center q-pa-xl">
        <q-spinner-dots color="primary" size="40px" />
      </div>

      <div v-else-if="errorCarga" class="q-mb-md">
        <q-banner rounded class="bg-red-1 text-negative">
          <template #avatar>
            <q-icon name="error_outline" />
          </template>
          {{ errorCarga }}
          <template #action>
            <q-btn flat color="negative" label="Reintentar" @click="cargarEventos" />
          </template>
        </q-banner>
      </div>

      <div class="row q-col-gutter-lg">
        <!-- Calendario -->
        <div class="col-12 col-md-7 col-lg-8">
          <q-card class="calendar-card q-pa-md">
            <div class="calendar-grid calendar-header q-mb-xs">
              <div v-for="d in diasSemana" :key="d" class="text-caption text-weight-bold text-grey-7 text-center">
                {{ d }}
              </div>
            </div>

            <div class="calendar-grid">
              <div v-for="celda in celdasMes" :key="celda.fechaStr" class="cal-day" :class="{
                out: !celda.esMesActual,
                today: celda.esHoy,
                selected: celda.fechaStr === fechaSeleccionada,
                'has-event': celda.eventos.length > 0,
              }" @click="seleccionarDia(celda)">
                <div class="cal-day-num">{{ celda.dia }}</div>

                <div class="cal-day-events">
                  <div v-for="ev in celda.eventos.slice(0, 2)" :key="ev.id" class="cal-event-pill ellipsis"
                    :class="claseEvento(ev)">
                    {{ ev.hora }} {{ ev.titulo }}
                  </div>
                  <div v-if="celda.eventos.length > 2" class="cal-more">
                    +{{ celda.eventos.length - 2 }} más
                  </div>
                </div>
              </div>
            </div>
          </q-card>
        </div>

        <!-- Panel derecho -->
        <div class="col-12 col-md-5 col-lg-4">
          <q-card class="agenda-card q-pa-md">
            <div class="row items-center q-mb-md">
              <q-icon name="event" size="20px" color="primary" class="q-mr-xs" />
              <div class="col text-subtitle1 text-weight-bold text-atd">
                {{ tituloPanel }}
              </div>
              <q-badge color="blue-1" text-color="primary">
                {{ eventosPanel.length }}
              </q-badge>
            </div>

            <div v-if="eventosPanel.length" class="agenda-list scroll">
              <div v-for="ev in eventosPanel" :key="ev.id" class="agenda-item q-pa-sm q-mb-sm" :class="claseEvento(ev)"
                @click="seleccionarEvento(ev)">
                <div class="row items-center no-wrap">
                  <div class="fecha-chip text-center q-mr-sm">
                    <div class="fecha-dia">{{ diaDe(ev.fecha) }}</div>
                    <div class="fecha-mes">{{ mesCortoDe(ev.fecha) }}</div>
                  </div>

                  <div class="col" style="min-width: 0">
                    <div class="text-subtitle2 text-weight-bold text-atd ellipsis">
                      {{ ev.titulo }}
                    </div>
                    <div class="text-caption text-grey-7 ellipsis">
                      {{ ev.hora }} hs · {{ ev.institucion }}
                    </div>
                    <div class="text-caption text-grey-7 ellipsis">
                      {{ ev.lugar }}
                    </div>
                    <div class="row items-center q-gutter-xs q-mt-xs">
                      <q-badge v-for="b in badgesDe(ev)" :key="b.label" :color="b.color" :text-color="b.textColor">
                        {{ b.label }}
                      </q-badge>
                    </div>
                  </div>

                  <q-btn flat round dense size="sm" icon="event_available" color="primary" class="q-ml-xs"
                    @click.stop="descargarICS(ev)">
                    <q-tooltip>Agregar al calendario (.ics)</q-tooltip>
                  </q-btn>
                </div>
              </div>
            </div>

            <div v-else class="text-center q-pa-lg text-grey-7">
              <q-icon name="event_busy" size="48px" color="grey-4" class="q-mb-sm" />
              <div class="text-body2">
                No hay votaciones para
                {{ fechaSeleccionada ? formatearFecha(fechaSeleccionada) : 'este período' }}.
              </div>
              <q-btn v-if="fechaSeleccionada" flat dense size="sm" color="primary" label="Ver próximas fechas"
                class="q-mt-sm" @click="fechaSeleccionada = null" />
            </div>
          </q-card>
        </div>
      </div>
    </div>

    <!-- Dialog detalle -->
    <q-dialog v-model="detalleVisible">
      <q-card class="detalle-card" style="width: 460px; max-width: 95vw">
        <q-card-section class="bg-atd text-white row items-center q-pa-md">
          <q-icon name="event" size="22px" class="q-mr-sm" />
          <div class="text-subtitle1 text-weight-bold ellipsis">{{ eventoDetalle?.titulo }}</div>
          <q-space />
          <q-btn flat round dense icon="close" v-close-popup />
        </q-card-section>

        <q-card-section class="q-pa-md">
          <div class="row q-col-gutter-sm">
            <div v-for="campo in camposDetalle" :key="campo.label" class="col-12">
              <div class="text-caption text-grey-7">{{ campo.label }}</div>
              <div class="text-body2 text-atd text-weight-medium">{{ campo.valor }}</div>
            </div>
            <div class="col-12">
              <div class="text-caption text-grey-7">Descripción</div>
              <div class="text-body2 text-grey-8 q-mt-xs">{{ eventoDetalle?.descripcion }}</div>
            </div>
          </div>
        </q-card-section>

        <q-separator />

        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat color="primary" icon="open_in_new" label="Ver votación" @click="irAVotacion"
            :disable="!eventoDetalle?.votacionId" />
          <q-btn color="primary" icon="event_available" label="Agregar (.ics)" @click="descargarICS(eventoDetalle)" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useQuasar } from 'quasar';
import { useRouter } from 'vue-router';
import api from '@/services/api';

const $q = useQuasar();
const router = useRouter();

// ==========================================
// Estado y carga de eventos
// ==========================================

const eventos = ref([]);
const cargando = ref(false);
const errorCarga = ref('');
const institucionFiltro = ref('');

const subtitulo =
  'Calendario de votaciones de la Asamblea Técnico Docente. ' +
  'Seleccioná una institución para consultar sus próximas instancias.';

async function cargarEventos() {
  cargando.value = true;
  errorCarga.value = '';

  try {
    const respuesta = await api.get('/eventos');

    console.log('RESPUESTA COMPLETA:', respuesta.data);

    const lista = respuesta.data.eventos || [];

    console.log('FECHA DEL EVENTO:', lista[0]?.fecha);
    console.log('FECHA CONVERTIDA:', new Date(lista[0]?.fecha));
    console.log('FECHA VÁLIDA:', !Number.isNaN(new Date(lista[0]?.fecha).getTime()));

    console.log('LISTA ORIGINAL:', lista);

    console.log('EVENTOS TRANSFORMADOS:', eventos.value);
    console.log('INSTITUCIÓN SELECCIONADA:', institucionFiltro.value);

    eventos.value = lista.map((evento) => {
      console.log('EVENTO ORIGINAL:', evento);

      const fecha = new Date(evento.fecha);

      const resultado = {
        id: evento._id,
        titulo: evento.titulo || 'Votación sin título',
        institucion: evento.institucion || evento.subsistema || 'Sin institución',
        tipo: evento.tipo || 'votacion',
        fecha: toISO(fecha),
        hora: `${pad(fecha.getHours())}:${pad(fecha.getMinutes())}`,
        lugar: evento.lugar || 'No especificado',
        modalidad: evento.modalidad || 'No especificada',
        descripcion: evento.descripcion || 'Sin descripción disponible.',
        estado: evento.estado || 'sin_estado',
        votacionId: evento.votacionFK?._id || evento.votacionFK || null,
      };

      console.log('EVENTO RESULTANTE:', resultado);

      return resultado;
    });

    console.log('TOTAL EVENTOS:', eventos.value.length);

    // Si la institución seleccionada ya no está disponible,
    // volvemos a mostrar todas.
    if (
      institucionFiltro.value &&
      !eventos.value.some(
        (evento) => evento.institucion === institucionFiltro.value
      )
    ) {
      institucionFiltro.value = '';
    }
  } catch (error) {
    console.error('Error al cargar eventos del calendario:', error);

    errorCarga.value =
      error.response?.data?.mensaje ||
      'No se pudieron cargar los eventos del calendario.';
  } finally {
    cargando.value = false;
  }
}

onMounted(cargarEventos);

// ==========================================
// Instituciones y filtros
// ==========================================

const opcionesInstitucion = computed(() => {
  const instituciones = [
    ...new Set(
      eventos.value
        .map((evento) => evento.institucion)
        .filter(Boolean)
    ),
  ].sort((a, b) => a.localeCompare(b, 'es'));

  return [
    { label: 'Todas las instituciones', value: '' },
    ...instituciones.map((institucion) => ({
      label: institucion,
      value: institucion,
    })),
  ];
});

const eventosFiltrados = computed(() => {
  if (!institucionFiltro.value) return eventos.value;

  return eventos.value.filter(
    (evento) => evento.institucion === institucionFiltro.value
  );
});

// ==========================================
// Fechas
// ==========================================

const pad = (n) => String(n).padStart(2, '0');

const toISO = (fecha) =>
  `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(fecha.getDate())}`;

const parseISO = (str) => {
  const [year, month, day] = str.split('-').map(Number);
  return new Date(year, month - 1, day);
};

const hoyISO = toISO(new Date());
const fechaBase = new Date();

function formatearModalidad(modalidad) {
  const modalidades = {
    presencial: 'Presencial',
    virtual: 'Virtual',
    hibrida: 'Híbrida',
  };

  return modalidades[modalidad] || modalidad;
}

function formatearEstado(estado) {
  const estados = {
    preparacion: 'Preparación',
    trabajo_mesas: 'Trabajo de mesas',
    votacion: 'Votación',
    finalizada: 'Finalizada',
    sin_estado: 'Estado no disponible',
  };

  return estados[estado] || estado;
}

// ==========================================
// Calendario mensual
// ==========================================

const diasSemana = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

const fechaMesActual = ref(
  new Date(fechaBase.getFullYear(), fechaBase.getMonth(), 1)
);

const fechaSeleccionada = ref(null);

const tituloMes = computed(() =>
  new Intl.DateTimeFormat('es-UY', {
    month: 'long',
    year: 'numeric',
  }).format(fechaMesActual.value)
);

function cambiarMes(delta) {
  const fecha = new Date(fechaMesActual.value);
  fecha.setMonth(fecha.getMonth() + delta);

  fechaMesActual.value = new Date(
    fecha.getFullYear(),
    fecha.getMonth(),
    1
  );
}

function irAHoy() {
  const hoy = new Date();

  fechaMesActual.value = new Date(
    hoy.getFullYear(),
    hoy.getMonth(),
    1
  );

  fechaSeleccionada.value = null;
}

const celdasMes = computed(() => {
  const year = fechaMesActual.value.getFullYear();
  const month = fechaMesActual.value.getMonth();

  const primerDia = new Date(year, month, 1);
  const offset = (primerDia.getDay() + 6) % 7;
  const inicio = new Date(year, month, 1 - offset);

  const celdas = [];

  for (let i = 0; i < 42; i++) {
    const fecha = new Date(inicio);
    fecha.setDate(inicio.getDate() + i);

    const fechaStr = toISO(fecha);

    celdas.push({
      fecha,
      fechaStr,
      dia: fecha.getDate(),
      esMesActual: fecha.getMonth() === month,
      esHoy: fechaStr === hoyISO,
      eventos: eventosFiltrados.value
        .filter((evento) => evento.fecha === fechaStr)
        .sort((a, b) => a.hora.localeCompare(b.hora)),
    });
  }

  return celdas;
});

// ==========================================
// Agenda lateral
// ==========================================

const proximosEventos = computed(() =>
  [...eventosFiltrados.value]
    .filter((evento) => evento.fecha >= hoyISO)
    .sort(
      (a, b) =>
        a.fecha.localeCompare(b.fecha) ||
        a.hora.localeCompare(b.hora)
    )
);

const eventosDelDiaSeleccionado = computed(() => {
  if (!fechaSeleccionada.value) return [];

  return eventosFiltrados.value
    .filter((evento) => evento.fecha === fechaSeleccionada.value)
    .sort((a, b) => a.hora.localeCompare(b.hora));
});

const eventosPanel = computed(() =>
  fechaSeleccionada.value
    ? eventosDelDiaSeleccionado.value
    : proximosEventos.value
);

const tituloPanel = computed(() =>
  fechaSeleccionada.value
    ? `Eventos del ${formatearFecha(fechaSeleccionada.value)}`
    : 'Próximas votaciones'
);

function seleccionarDia(celda) {
  fechaSeleccionada.value = celda.eventos.length
    ? celda.fechaStr
    : null;
}

// ==========================================
// Detalle de votación
// ==========================================

const detalleVisible = ref(false);
const eventoDetalle = ref(null);

function seleccionarEvento(evento) {
  eventoDetalle.value = evento;
  detalleVisible.value = true;
}

function irAVotacion() {
  if (!eventoDetalle.value?.votacionId) return;

  detalleVisible.value = false;

  // Esta ruta presupone que el detalle de votación utiliza /votaciones/:id.
  router.push(`/votaciones/${eventoDetalle.value.votacionId}`);
}

function formatearFecha(iso) {
  const fecha = parseISO(iso);

  const texto = new Intl.DateTimeFormat('es-UY', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(fecha);

  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

const diaDe = (iso) => parseISO(iso).getDate();

const mesCortoDe = (iso) =>
  new Intl.DateTimeFormat('es-UY', { month: 'short' })
    .format(parseISO(iso))
    .replace('.', '')
    .toUpperCase();

const claseEvento = (evento) => {
  const clases = {
    preparacion: 'ev-preparacion',
    trabajo_mesas: 'ev-trabajo-mesas',
    votacion: 'ev-votacion',
    finalizada: 'ev-finalizada',
  };

  return clases[evento.estado] || 'ev-sin-estado';
};

const badgesDe = (evento) => [
  {
    label: evento.institucion,
    color: 'blue-1',
    textColor: 'primary',
  },
  {
    label: formatearEstado(evento.estado),
    color: 'grey-3',
    textColor: 'grey-9',
  },
];

const camposDetalle = computed(() => {
  const evento = eventoDetalle.value;

  if (!evento) return [];

  return [
    { label: 'Fecha', valor: formatearFecha(evento.fecha) },
    { label: 'Hora', valor: `${evento.hora} hs` },
    { label: 'Institución', valor: evento.institucion },
    { label: 'Estado', valor: formatearEstado(evento.estado) },
    { label: 'Lugar', valor: evento.lugar },
    { label: 'Modalidad', valor: evento.modalidad },
    { label: 'Tipo de instancia', valor: 'Votación ATD' },
  ];
});

// ==========================================
// Descarga de archivo .ics
// ==========================================

function escaparICS(texto) {
  return String(texto || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function descargarICS(evento) {
  if (!evento) return;

  const [year, month, day] = evento.fecha.split('-').map(Number);
  const [hours, minutes] = evento.hora.split(':').map(Number);

  const inicio = new Date(
    year,
    month - 1,
    day,
    hours,
    minutes
  );

  const fin = new Date(inicio.getTime() + 2 * 60 * 60 * 1000);

  const formatoUTC = (fecha) =>
    `${fecha.getUTCFullYear()}${pad(fecha.getUTCMonth() + 1)}${pad(fecha.getUTCDate())}T` +
    `${pad(fecha.getUTCHours())}${pad(fecha.getUTCMinutes())}00Z`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ATD//Calendario//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:atd-${evento.votacionId || evento.id}@atd.edu.uy`,
    `DTSTAMP:${formatoUTC(new Date())}`,
    `DTSTART:${formatoUTC(inicio)}`,
    `DTEND:${formatoUTC(fin)}`,
    `SUMMARY:${escaparICS(evento.titulo)} (${escaparICS(evento.institucion)})`,
    `LOCATION:${escaparICS(evento.lugar)}`,
    `DESCRIPTION:${escaparICS(evento.descripcion)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], {
    type: 'text/calendar;charset=utf-8',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = `atd-${evento.votacionId || evento.id}.ics`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);

  $q.notify({
    type: 'positive',
    message: 'Evento descargado (.ics)',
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

.system-toggle {
  border: 1px solid #e3e8f0;
  border-radius: 10px;
  overflow: hidden;
}

.mes-label {
  min-width: 170px;
  text-align: center;
}

.calendar-card,
.agenda-card,
.detalle-card {
  border-radius: 12px;
  border: 1px solid #e3e8f0;
  box-shadow: none;
}

.detalle-card {
  overflow: hidden;
}

/* Grilla calendario */
.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 6px;
}

.cal-day {
  min-height: 84px;
  border: 1px solid #e3e8f0;
  border-radius: 8px;
  padding: 6px;
  background: #fff;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
  display: flex;
  flex-direction: column;
}

.cal-day:hover {
  border-color: #c5d5ea;
  background: #f9fbff;
}

.cal-day.out {
  background: #fafbfc;
  opacity: 0.5;
}

.cal-day.today {
  border-color: #1976d2;
  background: #f1f8ff;
}

.cal-day.selected {
  border-color: #101d3d;
  box-shadow: inset 0 0 0 1px #101d3d;
}

.cal-day-num {
  font-size: 0.8rem;
  font-weight: 600;
  color: #101d3d;
  margin-bottom: 4px;
}

/* === Día con ATD: toda la celda azul, texto blanco === */
.cal-day.has-event {
  background: #1976d2;
  border-color: #1565c0;
  color: #ffffff;
}

.cal-day.has-event:hover {
  background: #1e88e5;
  border-color: #1565c0;
}

.cal-day.has-event .cal-day-num {
  color: #ffffff;
  font-weight: 700;
}

.cal-day.has-event .cal-event-pill {
  background: rgba(255, 255, 255, 0.22);
  border-left-color: rgba(255, 255, 255, 0.9);
  color: #ffffff;
}

.cal-day.has-event .cal-more {
  color: rgba(255, 255, 255, 0.9);
}

/* Hoy y seleccionado cuando además tiene ATD */
.cal-day.today.has-event {
  border-color: #ffffff;
}

.cal-day.has-event.selected {
  border-color: #ffffff;
  box-shadow: inset 0 0 0 2px #ffffff;
}

.cal-day-events {
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow: hidden;
}

.cal-event-pill {
  font-size: 0.65rem;
  line-height: 1.2;
  padding: 2px 5px;
  border-radius: 4px;
  font-weight: 600;
  white-space: nowrap;
}

.cal-more {
  font-size: 0.62rem;
  color: #757575;
  padding-left: 2px;
}

/* Colores de agenda según estado de la votación */
.ev-preparacion.agenda-item {
  background: #e3f2fd;
  border-left: 3px solid #1976d2;
  color: #101d3d;
}

.ev-trabajo-mesas.agenda-item {
  background: #fff3e0;
  border-left: 3px solid #ef6c00;
  color: #101d3d;
}

.ev-votacion.agenda-item {
  background: #e0f2f1;
  border-left: 3px solid #00897b;
  color: #101d3d;
}

.ev-finalizada.agenda-item {
  background: #eeeeee;
  border-left: 3px solid #757575;
  color: #101d3d;
}

.ev-sin-estado.agenda-item {
  background: #f5f5f5;
  border-left: 3px solid #9e9e9e;
  color: #101d3d;
}

/* Agenda */
.agenda-list {
  max-height: 520px;
  overflow-y: auto;
  padding-right: 2px;
}

.agenda-item {
  border-radius: 8px;
  border: 1px solid #e3e8f0;
  cursor: pointer;
  transition: box-shadow 0.15s ease, border-color 0.15s ease;
}

.agenda-item:hover {
  border-color: #c5d5ea;
  box-shadow: 0 2px 8px rgba(16, 29, 61, 0.08);
}

.fecha-chip {
  width: 42px;
  padding: 4px 0;
  border-radius: 8px;
  background: #fff;
  border: 1px solid #e3e8f0;
  flex-shrink: 0;
}

.fecha-dia {
  font-size: 1rem;
  font-weight: 700;
  color: #101d3d;
  line-height: 1;
}

.fecha-mes {
  font-size: 0.62rem;
  font-weight: 600;
  color: #757575;
}

@media (max-width: 600px) {
  .cal-day {
    min-height: 56px;
    padding: 4px;
  }

  .cal-event-pill {
    display: none;
  }

  .cal-day:has(.cal-event-pill) .cal-day-num::after {
    content: ' •';
    color: #1976d2;
  }

  .cal-day.has-event .cal-day-num::after {
    color: #ffffff;
  }

  .mes-label {
    min-width: 120px;
    font-size: 0.95rem;
  }
}
</style>