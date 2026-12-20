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
          <div v-if="sistemaFiltro === usuarioActual.sistema" class="text-caption text-grey-7 q-mt-xs">
            <q-icon name="check_circle" size="14px" color="primary" class="q-mr-xs" />
            Mostrando el sistema asignado a tu perfil ({{ usuarioActual.sistema }})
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

      <div class="row q-col-gutter-lg">
        <!-- Calendario -->
        <div class="col-12 col-md-7 col-lg-8">
          <q-card class="calendar-card q-pa-md">
            <div class="calendar-grid calendar-header q-mb-xs">
              <div
                v-for="d in diasSemana"
                :key="d"
                class="text-caption text-weight-bold text-grey-7 text-center"
              >
                {{ d }}
              </div>
            </div>

            <div class="calendar-grid">
              <div
                v-for="celda in celdasMes"
                :key="celda.fechaStr"
                class="cal-day"
                :class="{
                  out: !celda.esMesActual,
                  today: celda.esHoy,
                  selected: celda.fechaStr === fechaSeleccionada,
                  'has-event': celda.eventos.length > 0,
                }"
                @click="seleccionarDia(celda)"
              >
                <div class="cal-day-num">{{ celda.dia }}</div>

                <div class="cal-day-events">
                  <div
                    v-for="ev in celda.eventos.slice(0, 2)"
                    :key="ev.id"
                    class="cal-event-pill ellipsis"
                    :class="claseEvento(ev)"
                  >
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
              <div
                v-for="ev in eventosPanel"
                :key="ev.id"
                class="agenda-item q-pa-sm q-mb-sm"
                :class="claseEvento(ev)"
                @click="seleccionarEvento(ev)"
              >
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
                      {{ ev.hora }} hs · {{ ev.lugar }}
                    </div>
                    <div class="row items-center q-gutter-xs q-mt-xs">
                      <q-badge
                        v-for="b in badgesDe(ev)"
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
                    round
                    dense
                    size="sm"
                    icon="event_available"
                    color="primary"
                    class="q-ml-xs"
                    @click.stop="descargarICS(ev)"
                  >
                    <q-tooltip>Agregar al calendario (.ics)</q-tooltip>
                  </q-btn>
                </div>
              </div>
            </div>

            <div v-else class="text-center q-pa-lg text-grey-7">
              <q-icon name="event_busy" size="48px" color="grey-4" class="q-mb-sm" />
              <div class="text-body2">
                No hay fechas ATD para {{ fechaSeleccionada ? formatearFecha(fechaSeleccionada) : 'este mes' }}.
              </div>
              <q-btn
                v-if="fechaSeleccionada"
                flat
                dense
                size="sm"
                color="primary"
                label="Ver próximas fechas"
                class="q-mt-sm"
                @click="fechaSeleccionada = null"
              />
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
          <q-btn
            flat
            color="primary"
            icon="folder_open"
            label="Ver materiales"
            @click="irAMateriales"
          />
          <q-btn
            color="primary"
            icon="event_available"
            label="Agregar (.ics)"
            @click="descargarICS(eventoDetalle)"
          />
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
    'Próximas sesiones de la Asamblea Técnico Docente. Elegí tu sistema ' +
    '(Primaria, Secundaria o UTU) para ver únicamente las fechas que te corresponden.';

  const usuarioActual = {
    id: 1,
    nombre: 'Nicolás Barone',
    sistema: 'Secundaria',
  };

  const sistemas = [
    { valor: 'Primaria', label: 'Primaria', bgClass: 'ev-primaria', badgeBg: 'blue-1', badgeText: 'primary' },
    { valor: 'Secundaria', label: 'Secundaria', bgClass: 'ev-secundaria', badgeBg: 'teal-1', badgeText: 'teal-9' },
    { valor: 'UTU', label: 'UTU', bgClass: 'ev-utu', badgeBg: 'orange-1', badgeText: 'deep-orange-9' },
  ];

  const opcionesSistema = sistemas.map((s) => ({
    label: s.label,
    value: s.valor,
    icon: s.valor === 'Primaria' ? 'school' : s.valor === 'Secundaria' ? 'menu_book' : 'engineering',
  }));

  const sistemaDe = (valor) => sistemas.find((s) => s.valor === valor) ?? sistemas[0];

  const sistemaFiltro = ref(usuarioActual.sistema);

  // === Helpers de fecha ===
  const pad = (n) => String(n).padStart(2, '0');
  const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseISO = (str) => {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const hoyISO = toISO(new Date());

  const sumarDias = (base, dias) => {
    const d = new Date(base);
    d.setDate(d.getDate() + dias);
    return toISO(d);
  };

  const fechaBase = new Date();

  const eventos = ref([
    {
      id: 1,
      titulo: 'ATD Nacional Extraordinaria',
      sistema: 'Secundaria',
      tipo: 'Nacional',
      fecha: sumarDias(fechaBase, 3),
      hora: '09:00',
      lugar: 'Salón de Actos, ANEP - Montevideo',
      modalidad: 'Presencial',
      descripcion:
        'Sesión extraordinaria para tratar la propuesta salarial 2025 y el informe de condiciones laborales.',
    },
    {
      id: 2,
      titulo: 'ATD Primaria Departamental',
      sistema: 'Primaria',
      tipo: 'Departamental',
      fecha: sumarDias(fechaBase, 5),
      hora: '14:00',
      lugar: 'Inspección Departamental - Canelones',
      modalidad: 'Híbrida',
      descripcion:
        'Análisis de los documentos preparatorios para la instancia nacional de Primaria.',
    },
    {
      id: 3,
      titulo: 'ATD UTU - Plan de Formación',
      sistema: 'UTU',
      tipo: 'Departamental',
      fecha: sumarDias(fechaBase, 8),
      hora: '10:30',
      lugar: 'Escuela Técnica Central - Montevideo',
      modalidad: 'Presencial',
      descripcion:
        'Discusión sobre el plan de formación docente continua y condiciones edilicias de los centros UTU.',
    },
    {
      id: 4,
      titulo: 'ATD Nacional Ordinaria',
      sistema: 'Secundaria',
      tipo: 'Nacional',
      fecha: sumarDias(fechaBase, 14),
      hora: '09:30',
      lugar: 'Sede ANEP - Montevideo',
      modalidad: 'Presencial',
      descripcion:
        'Votación de los documentos aprobados en las instancias departamentales.',
    },
    {
      id: 5,
      titulo: 'ATD Primaria Nacional',
      sistema: 'Primaria',
      tipo: 'Nacional',
      fecha: sumarDias(fechaBase, 18),
      hora: '09:00',
      lugar: 'Sede ANEP - Montevideo',
      modalidad: 'Presencial',
      descripcion:
        'Instancia nacional de Primaria para definición de resoluciones finales.',
    },
    {
      id: 6,
      titulo: 'ATD UTU Nacional',
      sistema: 'UTU',
      tipo: 'Nacional',
      fecha: sumarDias(fechaBase, 22),
      hora: '09:00',
      lugar: 'Sede ANEP - Montevideo',
      modalidad: 'Híbrida',
      descripcion:
        'Instancia nacional de UTU: debate y votación de las propuestas de los centros técnicos.',
    },
    {
      id: 7,
      titulo: 'ATD Secundaria Departamental',
      sistema: 'Secundaria',
      tipo: 'Departamental',
      fecha: sumarDias(fechaBase, 27),
      hora: '15:00',
      lugar: 'Liceo N° 1 - Maldonado',
      modalidad: 'Presencial',
      descripcion:
        'Preparación de los aportes departamentales para la próxima ATD Nacional.',
    },
    {
      id: 8,
      titulo: 'Plazo envío propuestas',
      sistema: 'Primaria',
      tipo: 'Plazo',
      fecha: sumarDias(fechaBase, 10),
      hora: '23:59',
      lugar: 'Plataforma virtual ATD',
      modalidad: 'Virtual',
      descripcion:
        'Último día para subir propuestas de documentos para ser debatidos.',
    },
  ]);

  const eventosFiltrados = computed(() =>
    eventos.value.filter((e) => e.sistema === sistemaFiltro.value),
  );

  // === Calendario ===
  const diasSemana = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const fechaMesActual = ref(new Date(fechaBase.getFullYear(), fechaBase.getMonth(), 1));
  const fechaSeleccionada = ref(null);

  const tituloMes = computed(() =>
    new Intl.DateTimeFormat('es-UY', { month: 'long', year: 'numeric' }).format(fechaMesActual.value),
  );

  function cambiarMes(delta) {
    const d = new Date(fechaMesActual.value);
    d.setMonth(d.getMonth() + delta);
    fechaMesActual.value = new Date(d.getFullYear(), d.getMonth(), 1);
  }

  function irAHoy() {
    const hoy = new Date();
    fechaMesActual.value = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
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
      const d = new Date(inicio);
      d.setDate(inicio.getDate() + i);
      const str = toISO(d);
      celdas.push({
        fecha: d,
        fechaStr: str,
        dia: d.getDate(),
        esMesActual: d.getMonth() === month,
        esHoy: str === hoyISO,
        eventos: eventosFiltrados.value
          .filter((e) => e.fecha === str)
          .sort((a, b) => a.hora.localeCompare(b.hora)),
      });
    }
    return celdas;
  });

  const proximosEventos = computed(() =>
    [...eventosFiltrados.value]
      .filter((e) => e.fecha >= hoyISO)
      .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.hora.localeCompare(b.hora)),
  );

  const eventosDelDiaSeleccionado = computed(() => {
    if (!fechaSeleccionada.value) return [];
    return eventosFiltrados.value
      .filter((e) => e.fecha === fechaSeleccionada.value)
      .sort((a, b) => a.hora.localeCompare(b.hora));
  });

  const eventosPanel = computed(() =>
    fechaSeleccionada.value ? eventosDelDiaSeleccionado.value : proximosEventos.value,
  );

  const tituloPanel = computed(() =>
    fechaSeleccionada.value
      ? `Eventos del ${formatearFecha(fechaSeleccionada.value)}`
      : 'Próximas fechas ATD',
  );

  const detalleVisible = ref(false);
  const eventoDetalle = ref(null);

  function seleccionarDia(celda) {
    fechaSeleccionada.value = celda.eventos.length ? celda.fechaStr : null;
  }

  function seleccionarEvento(ev) {
    eventoDetalle.value = ev;
    detalleVisible.value = true;
  }

  function irAMateriales() {
    detalleVisible.value = false;
    router.push('/materiales');
  }

  function formatearFecha(iso) {
    const d = parseISO(iso);
    const txt = new Intl.DateTimeFormat('es-UY', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(d);
    return txt.charAt(0).toUpperCase() + txt.slice(1);
  }

  const diaDe = (iso) => parseISO(iso).getDate();
  const mesCortoDe = (iso) =>
    new Intl.DateTimeFormat('es-UY', { month: 'short' })
      .format(parseISO(iso))
      .replace('.', '')
      .toUpperCase();

  const claseEvento = (ev) => sistemaDe(ev.sistema).bgClass;

  const badgesDe = (ev) => [
    { label: ev.sistema, color: sistemaDe(ev.sistema).badgeBg, textColor: sistemaDe(ev.sistema).badgeText },
    { label: ev.tipo, color: 'grey-3', textColor: 'grey-8' },
    { label: ev.modalidad, color: 'grey-3', textColor: 'grey-8' },
  ];

  const camposDetalle = computed(() => {
    const ev = eventoDetalle.value;
    if (!ev) return [];
    return [
      { label: 'Fecha', valor: formatearFecha(ev.fecha) },
      { label: 'Hora', valor: `${ev.hora} hs` },
      { label: 'Lugar', valor: ev.lugar },
      { label: 'Sistema', valor: ev.sistema },
      { label: 'Modalidad', valor: ev.modalidad },
      { label: 'Tipo de instancia', valor: ev.tipo },
    ];
  });

  function descargarICS(ev) {
    if (!ev) return;
    const [y, m, d] = ev.fecha.split('-').map(Number);
    const [hh, mm] = ev.hora.split(':').map(Number);
    const inicio = new Date(y, m - 1, d, hh, mm);
    const fin = new Date(inicio.getTime() + 2 * 60 * 60 * 1000);

    const fmt = (dt) =>
      `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}T` +
      `${pad(dt.getUTCHours())}${pad(dt.getUTCMinutes())}00Z`;

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ATD//Calendario//ES',
      'BEGIN:VEVENT',
      `UID:atd-${ev.id}@atd.edu.uy`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(inicio)}`,
      `DTEND:${fmt(fin)}`,
      `SUMMARY:${ev.titulo} (${ev.sistema})`,
      `LOCATION:${ev.lugar}`,
      `DESCRIPTION:${ev.descripcion}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `atd-${ev.id}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);

    $q.notify({ type: 'positive', message: 'Evento descargado (.ics)' });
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

  /* Colores por sistema (agenda) */
  .ev-primaria.agenda-item {
    background: #e3f2fd;
    border-left: 3px solid #1976d2;
    color: #101d3d;
  }

  .ev-secundaria.agenda-item {
    background: #e0f2f1;
    border-left: 3px solid #00897b;
    color: #101d3d;
  }

  .ev-utu.agenda-item {
    background: #fff3e0;
    border-left: 3px solid #ef6c00;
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