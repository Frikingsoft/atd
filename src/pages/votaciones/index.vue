<template>
  <q-page class="q-pa-md">
    <div class="page-container">

      <!-- Encabezado -->
      <div class="row items-center q-mb-sm">
        <q-btn flat round dense icon="arrow_back" color="primary" class="q-mr-sm" @click="router.push('/materiales')">
          <q-tooltip>Volver a materiales</q-tooltip>
        </q-btn>

        <q-icon name="how_to_vote" size="28px" color="primary" class="q-mr-sm" />

        <div class="text-h5 text-weight-bold text-atd">
          Votaciones
        </div>

        <q-space />

        <q-btn v-if="rolUsuario === 'admin'" unelevated color="primary" icon="settings" label="Administrar votaciones"
          class="q-mr-sm" @click="router.push('/votaciones/administrar')" />

        <q-btn flat round dense icon="refresh" color="primary" :loading="cargando" @click="cargarDatos">
          <q-tooltip>Actualizar información</q-tooltip>
        </q-btn>
      </div>

      <p class="text-body2 text-grey-7 q-mb-md">
        Consultá las votaciones de tu institución, revisá los documentos
        de las mesas y participá de la votación general.
      </p>

      <!-- Mensajes -->
      <q-banner v-if="mensaje" rounded :class="[
        'q-mb-md',
        mensaje.tipo === 'error'
          ? 'bg-red-1 text-negative'
          : 'bg-green-1 text-positive'
      ]">
        {{ mensaje.texto }}

        <template v-slot:action>
          <q-btn flat dense round icon="close" @click="mensaje = null" />
        </template>
      </q-banner>

      <!-- Carga -->
      <div v-if="cargando && !votaciones.length" class="flex flex-center q-pa-xl">
        <q-spinner-dots size="48px" color="primary" />
      </div>

      <template v-else>

        <!-- Filtros y selector de votación -->
        <div class="q-mb-lg">

          <div class="row q-col-gutter-md items-center q-mb-md">

            <!-- Buscar por nombre -->
            <div class="col-12 col-md-4">
              <q-input v-model="busquedaVotacion" outlined dense clearable label="Buscar votación por nombre"
                placeholder="Escribí el nombre...">
                <template v-slot:prepend>
                  <q-icon name="search" />
                </template>
              </q-input>
            </div>

            <!-- Filtrar por institución -->
            <div class="col-12 col-md-4">
              <q-select v-model="filtroInstitucion" :options="opcionesInstitucion" outlined dense clearable emit-value
                map-options label="Filtrar por institución">
                <template v-slot:prepend>
                  <q-icon name="account_balance" />
                </template>
              </q-select>
            </div>

            <!-- Filtrar por estado -->
            <div class="col-12 col-md-4">
              <q-select v-model="filtroEstado" :options="opcionesEstado" outlined dense clearable emit-value map-options
                label="Filtrar por estado">
                <template v-slot:prepend>
                  <q-icon name="filter_list" />
                </template>
              </q-select>
            </div>

          </div>

          <!-- Selector -->
          <div class="row items-center">
            <div class="col-12 col-md-7">
              <q-select v-model="votacionSeleccionada" :options="votacionesFiltradas" option-label="titulo"
                label="Seleccionar votación" outlined dense :loading="cargando" :disable="!votacionesFiltradas.length"
                @update:model-value="seleccionarVotacion">
                <template v-slot:prepend>
                  <q-icon name="ballot" />
                </template>

                <template v-slot:option="scope">
                  <q-item v-bind="scope.itemProps">
                    <q-item-section>
                      <q-item-label>
                        {{ scope.opt.titulo }}
                      </q-item-label>

                      <q-item-label caption>
                        {{ scope.opt.institucion }} · {{ scope.opt.estadoLabel }}
                      </q-item-label>
                    </q-item-section>
                  </q-item>
                </template>
              </q-select>
            </div>

            <div class="col-auto q-ml-md text-caption text-grey-7">
              {{ votacionesFiltradas.length }}
              {{ votacionesFiltradas.length === 1 ? 'votación encontrada' : 'votaciones encontradas' }}
            </div>
          </div>

        </div>

        <!-- Sin votaciones -->
        <div v-if="!votacionesFiltradas.length" class="text-center q-pa-xl text-grey-7">
          <q-icon name="how_to_vote" size="64px" color="grey-4" class="q-mb-md" />

          <div class="text-body1">
            No se encontraron votaciones con los filtros seleccionados.
          </div>
        </div>

        <template v-else-if="votacionSeleccionada">

          <!-- Información general -->
          <q-card class="info-card q-pa-md q-mb-lg">
            <div class="row items-start no-wrap">
              <q-avatar size="48px" color="blue-1" text-color="primary" class="q-mr-md">
                <q-icon name="how_to_vote" size="26px" />
              </q-avatar>

              <div class="col" style="min-width: 0">
                <div class="text-h6 text-weight-bold text-atd">
                  {{ votacionSeleccionada.titulo }}
                </div>

                <div v-if="votacionSeleccionada.descripcion" class="text-body2 text-grey-7 q-mt-xs">
                  {{ votacionSeleccionada.descripcion }}
                </div>

                <div class="row q-gutter-xs q-mt-sm">
                  <q-badge :color="estadoColor(votacionSeleccionada.estado)"
                    :label="votacionSeleccionada.estadoLabel" />

                  <q-badge color="grey-3" text-color="grey-8" :label="votacionSeleccionada.institucion" />
                </div>
              </div>
            </div>

            <q-separator class="q-my-md" />

            <div class="row q-col-gutter-md">
              <div class="col-12 col-sm-6">
                <div class="text-caption text-grey-7">
                  Fecha de inicio
                </div>
                <div class="text-body2 text-weight-medium">
                  {{ formatearFecha(votacionSeleccionada.fechaInicio) }}
                </div>
              </div>
            </div>
          </q-card>


          <!-- Materiales relacionados -->
          <q-card class="info-card q-pa-md q-mb-lg">
            <div class="text-subtitle1 text-weight-bold text-atd q-mb-md">
              <q-icon name="folder_open" size="20px" class="q-mr-xs" />
              Materiales relacionados
            </div>

            <div v-if="materiales.length" class="column q-gutter-sm">
              <div v-for="material in materiales" :key="material._id" class="material-row q-pa-sm">
                <div class="row items-center no-wrap">
                  <q-avatar size="36px" color="blue-1" text-color="primary" class="q-mr-sm">
                    <q-icon :name="iconoMaterial(material.tipoArchivo)" />
                  </q-avatar>

                  <div class="col" style="min-width: 0">
                    <div class="text-body2 text-weight-medium text-atd ellipsis">
                      {{ material.nombreOriginal || material.titulo || 'Archivo sin nombre' }}
                    </div>

                    <div class="text-caption text-grey-7">
                      {{ material.extension?.toUpperCase() || material.tipoArchivo }}
                      <span v-if="material.tamano">
                        · {{ (material.tamano / 1024 / 1024).toFixed(2) }} MB
                      </span>
                    </div>

                    <div class="text-caption text-grey-6">
                      {{ material.tipoArchivo || 'Documento' }}
                    </div>
                  </div>
                </div>

                <div class="row justify-end q-gutter-sm q-mt-sm">
                  <q-btn v-if="material.tipoArchivo === 'PDF' || material.tipoArchivo === 'Imagen'" dense outline
                    color="primary" icon="visibility" label="Visualizar" :loading="cargandoMaterial === material._id"
                    @click="visualizarMaterial(material)" />

                  <q-btn dense unelevated color="primary" icon="download" label="Descargar"
                    :loading="descargandoMaterial === material._id" @click="descargarMaterial(material)" />
                </div>
              </div>
            </div>

            <div v-else class="text-body2 text-grey-7">
              No hay materiales relacionados.
            </div>
          </q-card>


          <!-- Puntos a tratar -->
          <q-card class="info-card q-pa-md q-mb-lg">
            <div class="text-subtitle1 text-weight-bold text-atd q-mb-md">
              <q-icon name="format_list_numbered" size="20px" class="q-mr-xs" />
              Puntos a tratar
            </div>

            <div v-if="puntos.length">
              <q-list separator>
                <q-item v-for="(punto, index) in puntos" :key="punto._id || index" class="q-px-none">
                  <q-item-section avatar>
                    <q-avatar color="blue-1" text-color="primary" size="32px">
                      {{ index + 1 }}
                    </q-avatar>
                  </q-item-section>

                  <q-item-section>
                    <q-item-label class="text-weight-medium text-atd">
                      {{ punto.texto }}
                    </q-item-label>

                    <q-item-label v-if="punto.descripcion" caption class="text-grey-7">
                      {{ punto.descripcion }}
                    </q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>
            </div>

            <div v-else class="text-body2 text-grey-7">
              No hay puntos registrados.
            </div>
          </q-card>

          <!-- Mesas -->
          <q-card class="info-card q-pa-md q-mb-lg">
            <div class="row items-center q-mb-md">
              <div class="col text-subtitle1 text-weight-bold text-atd">
                <q-icon name="groups" size="20px" class="q-mr-xs" />
                Mesas de trabajo
              </div>

              <q-btn flat round dense icon="refresh" color="primary" :loading="cargandoMesas" @click="cargarMesas">
                <q-tooltip>Actualizar mesas</q-tooltip>
              </q-btn>
            </div>

            <div v-if="cargandoMesas" class="flex flex-center q-pa-md">
              <q-spinner-dots color="primary" size="32px" />
            </div>

            <div v-else-if="mesas.length">
              <q-expansion-item v-for="mesa in mesas" :key="mesa._id" expand-separator icon="table_chart"
                :label="mesa.nombre" :caption="mesa.descripcion || 'Mesa de trabajo'"
                header-class="text-atd text-weight-medium" :default-opened="esDocente && esIntegranteMesa(mesa)">
                <div class="q-pa-md bg-grey-1">

                  <div class="text-caption text-grey-7 q-mb-xs">
                    Integrantes
                  </div>

                  <div v-if="mesa.integrantes?.length" class="row q-gutter-xs q-mb-md">
                    <q-chip v-for="integrante in mesa.integrantes" :key="integrante._id" dense color="blue-1"
                      text-color="primary" icon="person">
                      {{ nombreUsuario(integrante) }}
                    </q-chip>
                  </div>

                  <div v-else class="text-caption text-grey-7 q-mb-md">
                    Sin integrantes asignados.
                  </div>

                  <div class="text-caption text-grey-7 q-mb-xs">
                    Puntos asignados
                  </div>

                  <div v-if="mesa.puntosAsignados?.length" class="column q-gutter-xs q-mb-md">
                    <div v-for="idPunto in mesa.puntosAsignados" :key="String(idPunto)" class="text-body2">
                      <q-icon name="check_circle" color="positive" size="16px" />
                      {{ nombrePunto(idPunto) }}
                    </div>
                  </div>

                  <div v-else class="text-caption text-grey-7 q-mb-md">
                    Sin puntos asignados.
                  </div>

                  <q-separator class="q-my-md" />

                  <!-- DOCUMENTO DE LA MESA -->
                  <div class="row items-center">
                    <div class="col">
                      <div class="text-body2 text-weight-medium text-atd">
                        Documento de la mesa
                      </div>

                      <div class="text-caption text-grey-7">
                        <template v-if="mesa.documentoPDF">
                          {{ mesa.documentoPDF.nombreOriginal }}
                        </template>

                        <template v-else>
                          Todavía no se subió un documento.
                        </template>
                      </div>
                    </div>

                    <div class="col-auto">
                      <q-btn v-if="mesa.documentoPDF" outline color="primary" icon="picture_as_pdf" label="Ver PDF"
                        :loading="descargandoMesa === mesa._id" @click="abrirDocumentoMesa(mesa)" />
                    </div>
                  </div>

                  <!-- ENTREGA DEL PDF: SOLAMENTE INTEGRANTES DOCENTES -->
                  <div v-if="
                    esDocente &&
                    esIntegranteMesa(mesa) &&
                    votacionSeleccionada.estado === 'trabajo_mesas'
                  " class="q-mt-md">
                    <q-separator class="q-mb-md" />

                    <div class="text-subtitle2 text-atd q-mb-sm">
                      <q-icon name="upload_file" color="primary" class="q-mr-xs" />
                      Entregar documento de la mesa
                    </div>

                    <template v-if="!mesa.pdfBloqueado">
                      <q-file v-model="archivosPDF[mesa._id]" outlined dense clearable accept=".pdf,application/pdf"
                        label="Seleccionar documento PDF" max-file-size="10485760" @rejected="mostrarErrorArchivo">
                        <template #prepend>
                          <q-icon name="attach_file" />
                        </template>
                      </q-file>

                      <q-btn class="q-mt-sm" color="primary" unelevated icon="upload" label="Entregar documento"
                        :disable="!archivosPDF[mesa._id]" :loading="subiendoMesa === mesa._id"
                        @click="subirPDFMesa(mesa)" />

                      <div v-if="mesa.documentoPDF" class="text-caption text-orange-9 q-mt-sm">
                        La corrección está habilitada. Al entregar el nuevo PDF,
                        se reemplazará el documento anterior.
                      </div>
                    </template>

                    <div v-else class="text-caption text-positive">
                      <q-icon name="lock" class="q-mr-xs" />
                      El documento ya fue entregado y está bloqueado.
                      Si necesitás corregirlo, el administrador deberá habilitar una corrección.
                    </div>
                  </div>

                </div>
              </q-expansion-item>
            </div>

            <div v-else class="text-body2 text-grey-7">
              Todavía no hay mesas creadas para esta votación.
            </div>
          </q-card>

          <!-- Participación -->
          <q-card class="result-card q-pa-md q-mb-lg">
            <div class="text-subtitle1 text-weight-bold text-atd q-mb-md">
              <q-icon name="groups" size="20px" class="q-mr-xs" />
              Participación docente
            </div>

            <div v-if="cargandoParticipacion" class="flex flex-center q-pa-md">
              <q-spinner-dots color="primary" size="32px" />
            </div>

            <template v-else-if="participacion">
              <div class="row q-col-gutter-md">
                <div class="col-4">
                  <div class="text-caption text-grey-7">
                    Habilitados
                  </div>
                  <div class="text-h5 text-weight-bold text-atd">
                    {{ participacion.totalDocentes }}
                  </div>
                </div>

                <div class="col-4">
                  <div class="text-caption text-grey-7">
                    Votaron
                  </div>
                  <div class="text-h5 text-weight-bold text-positive">
                    {{ participacion.totalVotaron }}
                  </div>
                </div>

                <div class="col-4">
                  <div class="text-caption text-grey-7">
                    Pendientes
                  </div>
                  <div class="text-h5 text-weight-bold text-atd">
                    {{ participacion.faltanVotar }}
                  </div>
                </div>
              </div>

              <div class="row items-center q-mt-md">
                <div class="col text-caption text-grey-7">
                  Porcentaje de participación
                </div>

                <div class="col-auto text-body2 text-weight-bold text-atd">
                  {{ participacion.porcentajeParticipacion }}%
                </div>
              </div>

              <q-linear-progress :value="participacion.porcentajeParticipacion / 100" color="blue-5"
                track-color="grey-3" rounded size="9px" class="q-mt-xs" />
            </template>

            <div v-else class="text-body2 text-grey-7">
              No se pudo obtener la información de participación.
            </div>
          </q-card>

          <!-- Votación general -->
          <q-card class="voto-card q-pa-md q-mb-lg">
            <div class="text-subtitle1 text-weight-bold text-atd q-mb-md">
              <q-icon name="ballot" size="20px" class="q-mr-xs" />
              Votación general
            </div>

            <template v-if="votacionSeleccionada.estado === 'votacion'">

              <template v-if="esDocente">
                <div v-if="miVoto" class="q-pa-md bg-green-1 rounded-borders">
                  <div class="row items-center">
                    <q-icon name="check_circle" color="positive" size="24px" class="q-mr-sm" />

                    <div class="col">
                      <div class="text-weight-bold text-positive">
                        Tu voto ya fue registrado.
                      </div>

                      <div class="text-body2 text-grey-8">
                        Emitiste tu voto el
                        {{ formatearFecha(miVoto.fechaVoto) }}.
                      </div>
                    </div>
                  </div>
                </div>

                <template v-else>
                  <div class="text-body2 text-grey-7 q-mb-md">
                    Seleccioná una opción. Una vez confirmado, el voto no
                    podrá modificarse.
                  </div>

                  <div class="row q-col-gutter-md">
                    <div v-for="op in opcionesVoto" :key="op.valor" class="col-12 col-sm-4">
                      <div class="voto-option" :class="[
                        op.valor,
                        { selected: votoSeleccionado === op.valor }
                      ]" @click="votoSeleccionado = op.valor">
                        <q-icon :name="op.icon" size="36px" :color="op.color" class="q-mb-xs" />

                        <div class="text-body2 text-weight-bold text-atd">
                          {{ op.label }}
                        </div>

                        <q-icon v-if="votoSeleccionado === op.valor" name="check_circle" color="primary" size="18px"
                          class="q-mt-xs" />
                      </div>
                    </div>
                  </div>

                  <div class="row justify-end q-mt-lg">
                    <q-btn color="primary" icon="how_to_vote" label="Confirmar voto"
                      :disable="!votoSeleccionado || enviandoVoto" :loading="enviandoVoto" @click="confirmarVoto" />
                  </div>
                </template>
              </template>

              <div v-else class="text-body2 text-grey-7">
                La votación está abierta. Solamente los docentes activos
                de la institución pueden emitir su voto.
              </div>
            </template>

            <div v-else-if="votacionSeleccionada.estado === 'finalizada'" class="text-body2 text-grey-7">
              Esta votación ya finalizó. Podés consultar los resultados
              a continuación.
            </div>

            <div v-else class="text-body2 text-grey-7">
              La votación general todavía no está habilitada.
            </div>
          </q-card>

          <!-- Resultados: solamente finalizada -->
          <q-card v-if="votacionSeleccionada.estado === 'finalizada'" class="result-card q-pa-md">
            <div class="row items-center q-mb-md">
              <div class="col text-subtitle1 text-weight-bold text-atd">
                <q-icon name="bar_chart" size="20px" class="q-mr-xs" />
                Resultados finales
              </div>

              <q-badge color="positive" label="Votación finalizada" />
            </div>

            <div v-if="cargandoResultados" class="flex flex-center q-pa-md">
              <q-spinner-dots color="primary" size="32px" />
            </div>

            <template v-else-if="resultados.length">
              <div v-for="resultado in resultados" :key="resultado.valor" class="q-mb-md">
                <div class="row items-center q-mb-xs">
                  <q-icon :name="resultado.icon" :color="resultado.color" size="18px" class="q-mr-xs" />

                  <div class="col text-body2 text-atd">
                    {{ resultado.label }}
                  </div>

                  <div class="col-auto text-body2 text-weight-bold text-atd">
                    {{ resultado.cantidad }}
                  </div>

                  <div class="col-auto text-caption text-grey-7 q-ml-sm pct-col">
                    {{ resultado.porcentaje }}%
                  </div>
                </div>

                <q-linear-progress :value="resultado.porcentaje / 100" :color="resultado.color" track-color="grey-3"
                  rounded size="8px" />
              </div>

              <q-separator class="q-my-md" />

              <div class="row items-center">
                <div class="col text-caption text-grey-7">
                  Total de votos emitidos
                </div>

                <div class="col-auto text-body2 text-weight-bold text-atd">
                  {{ totalVotosEmitidos }}
                </div>
              </div>
            </template>

            <div v-else class="text-body2 text-grey-7">
              No hay resultados disponibles.
            </div>
          </q-card>

        </template>
      </template>
    </div>

    <!-- Visor PDF -->
    <q-dialog v-model="visorVisible" maximized transition-show="slide-up" transition-hide="slide-down"
      @hide="cerrarVisor">
      <q-card class="column" style="height: 100vh">
        <q-card-section class="row items-center q-pa-md bg-atd text-white">
          <q-icon name="picture_as_pdf" size="24px" class="q-mr-sm" />

          <div class="text-subtitle1 text-weight-bold ellipsis">
            {{ documentoActual?.nombreOriginal }}
          </div>

          <q-space />

          <q-btn flat round icon="close" v-close-popup>
            <q-tooltip>Cerrar</q-tooltip>
          </q-btn>
        </q-card-section>

        <div class="visor-body">
          <iframe v-if="pdfUrl" :src="pdfUrl" class="pdf-frame" title="Documento de mesa" />

          <div v-else class="full-width flex flex-center text-grey-7">
            No se pudo cargar el documento.
          </div>
        </div>
      </q-card>
    </q-dialog>

    <!-- Visor de materiales relacionados -->
    <q-dialog v-model="visorMaterialVisible" maximized transition-show="slide-up" transition-hide="slide-down"
      @hide="cerrarVisorMaterial">
      <q-card class="column" style="height: 100vh">
        <q-card-section class="row items-center q-pa-md bg-atd text-white">
          <q-icon :name="iconoMaterial(materialActual?.tipoArchivo)" size="24px" class="q-mr-sm" />

          <div class="text-subtitle1 text-weight-bold ellipsis">
            {{ materialActual?.titulo }}
          </div>

          <q-space />

          <q-btn flat round icon="close" v-close-popup>
            <q-tooltip>Cerrar</q-tooltip>
          </q-btn>
        </q-card-section>

        <div class="visor-body">
          <iframe v-if="materialActual?.tipoArchivo === 'PDF' && materialUrl" :src="materialUrl" class="pdf-frame"
            title="Material relacionado" />

          <div v-else-if="materialActual?.tipoArchivo === 'Imagen' && materialUrl"
            class="full-width flex flex-center q-pa-md">
            <img :src="materialUrl" :alt="materialActual?.titulo"
              style="max-width: 100%; max-height: 100%; object-fit: contain" />
          </div>
        </div>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import api from '../../services/api';
import { useAuthStore } from '../../stores/auth';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

// --------------------------------------------------
// ESTADO
// --------------------------------------------------

const votaciones = ref([]);
const votacionSeleccionada = ref(null);
const totalVotosEmitidos = ref(0);

// --------------------------------------------------
// FILTROS DE VOTACIONES
// --------------------------------------------------

const busquedaVotacion = ref('');
const filtroInstitucion = ref(null);
const filtroEstado = ref(null);

// Instituciones presentes en las votaciones disponibles.
const opcionesInstitucion = computed(() => {
  const instituciones = [
    ...new Set(
      votaciones.value
        .map(votacion => votacion.institucion)
        .filter(Boolean)
    )
  ];

  return [
    {
      label: 'Todas las instituciones',
      value: ''
    },
    ...instituciones
      .sort((a, b) => a.localeCompare(b, 'es'))
      .map(institucion => ({
        label: institucion,
        value: institucion
      }))
  ];
});

// Los administradores pueden filtrar por las cuatro etapas.
// Los docentes solamente por las tres etapas posteriores a preparación.
const opcionesEstado = computed(() => {
  const opciones = [
    {
      label: 'Todos los estados',
      value: ''
    },
    {
      label: 'Trabajo de mesas',
      value: 'trabajo_mesas'
    },
    {
      label: 'Votación',
      value: 'votacion'
    },
    {
      label: 'Finalizada',
      value: 'finalizada'
    }
  ];

  if (rolUsuario.value === 'admin') {
    opciones.splice(1, 0, {
      label: 'Preparación',
      value: 'preparacion'
    });
  }

  return opciones;
});

// Lista filtrada que utiliza el selector.
const votacionesFiltradas = computed(() => {
  let lista = [...votaciones.value];

  // Búsqueda por nombre, sin distinguir mayúsculas ni tildes.
  if (busquedaVotacion.value?.trim()) {
    const busqueda = busquedaVotacion.value
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    lista = lista.filter(votacion => {
      const titulo = (votacion.titulo || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

      return titulo.includes(busqueda);
    });
  }

  // Institución.
  if (filtroInstitucion.value) {
    lista = lista.filter(
      votacion => votacion.institucion === filtroInstitucion.value
    );
  }

  // Estado.
  if (filtroEstado.value) {
    lista = lista.filter(
      votacion => votacion.estado === filtroEstado.value
    );
  }

  return lista;
});

const mesas = ref([]);
const participacion = ref(null);
const resultados = ref([]);
const misVotos = ref([]);

const cargando = ref(false);
const cargandoMesas = ref(false);
const cargandoParticipacion = ref(false);
const cargandoResultados = ref(false);
const enviandoVoto = ref(false);

const descargandoMesa = ref(null);
const archivosPDF = ref({});
const subiendoMesa = ref(null);

const votoSeleccionado = ref(null);

const mensaje = ref(null);

const visorVisible = ref(false);
const documentoActual = ref(null);
const pdfUrl = ref(null);

// Visor de materiales relacionados
const visorMaterialVisible = ref(false);
const materialActual = ref(null);
const materialUrl = ref(null);

const cargandoMaterial = ref(null);
const descargandoMaterial = ref(null);

// --------------------------------------------------
// USUARIO

function obtenerIdUsuarioActual() {
  return String(
    usuarioActual.value._id ||
    usuarioActual.value.id ||
    ''
  );
}

function esIntegranteMesa(mesa) {
  const idUsuario = obtenerIdUsuarioActual();

  if (!idUsuario || !mesa?.integrantes?.length) {
    return false;
  }

  return mesa.integrantes.some(integrante => {
    const idIntegrante =
      typeof integrante === 'string'
        ? integrante
        : integrante?._id || integrante?.id;

    return String(idIntegrante) === idUsuario;
  });
}
// --------------------------------------------------

const usuarioActual = computed(() => authStore.usuario || {});

const rolUsuario = computed(() => {
  return usuarioActual.value.rol || authStore.rol || '';
});

const esDocente = computed(() => rolUsuario.value === 'docente');

// --------------------------------------------------
// OPCIONES DE VOTO
// --------------------------------------------------

const opcionesVoto = [
  {
    valor: 'favor',
    label: 'Favor',
    icon: 'thumb_up',
    color: 'positive',
    badgeColor: 'green-2',
    badgeTextColor: 'green-9'
  },
  {
    valor: 'contra',
    label: 'Contra',
    icon: 'thumb_down',
    color: 'negative',
    badgeColor: 'red-2',
    badgeTextColor: 'red-9'
  },
  {
    valor: 'abstencion',
    label: 'Abstención',
    icon: 'remove_circle_outline',
    color: 'grey-7',
    badgeColor: 'grey-3',
    badgeTextColor: 'grey-8'
  }
];

// --------------------------------------------------
// DATOS DERIVADOS
// --------------------------------------------------

const materiales = computed(() => {
  return votacionSeleccionada.value?.materiales || [];
});

const puntos = computed(() => {
  return votacionSeleccionada.value?.puntos || [];
});

const miVoto = computed(() => {
  if (!votacionSeleccionada.value) return null;

  const idVotacion = String(votacionSeleccionada.value._id);

  return misVotos.value.find(voto => {
    const id = voto.votacionIdFK?._id || voto.votacionIdFK;

    return String(id) === idVotacion;
  }) || null;
});

const totalVotos = computed(() => {
  return resultados.value.reduce(
    (total, resultado) => total + resultado.cantidad,
    0
  );
});

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function mostrarMensaje(texto, tipo = 'error') {
  mensaje.value = { texto, tipo };
}

function normalizarLista(data, propiedad) {
  if (Array.isArray(data)) return data;

  if (Array.isArray(data?.[propiedad])) {
    return data[propiedad];
  }

  return [];
}

function normalizarEstado(estado) {
  const estados = {
    preparacion: 'En preparación',
    trabajo_mesas: 'Trabajo de mesas',
    votacion: 'Votación abierta',
    finalizada: 'Finalizada'
  };

  return estados[estado] || estado || 'Sin estado';
}

function estadoColor(estado) {
  const colores = {
    preparacion: 'grey-7',
    trabajo_mesas: 'orange-8',
    votacion: 'positive',
    finalizada: 'blue-8'
  };

  return colores[estado] || 'grey-7';
}

function formatearFecha(fecha) {
  if (!fecha) return 'No especificada';

  const valor = new Date(fecha);

  if (Number.isNaN(valor.getTime())) {
    return 'No especificada';
  }

  return valor.toLocaleString('es-UY', {
    dateStyle: 'short',
    timeStyle: 'short'
  });
}

function iconoMaterial(tipo) {
  const iconos = {
    PDF: 'picture_as_pdf',
    Word: 'description',
    Excel: 'table_chart',
    Imagen: 'image'
  };

  return iconos[tipo] || 'description';
}

function nombreUsuario(usuario) {
  if (!usuario) return 'Usuario';

  return [usuario.nombre, usuario.apellido]
    .filter(Boolean)
    .join(' ') || 'Usuario';
}

function nombrePunto(idPunto) {
  const punto = puntos.value.find(
    p => String(p._id) === String(idPunto)
  );

  return punto?.texto || 'Punto no disponible';
}

// --------------------------------------------------
// CARGAR VOTACIONES
// --------------------------------------------------

async function cargarVotaciones() {
  cargando.value = true;
  mensaje.value = null;

  try {
    const { data } = await api.get('/votaciones');

    const lista = normalizarLista(data, 'votaciones');

    votaciones.value = lista.map(votacion => ({
      ...votacion,
      estadoLabel: normalizarEstado(votacion.estado)
    }));

    if (!votacionesFiltradas.value.length) {
      votacionSeleccionada.value = null;
      return;
    }

    const idUrl = route.query.votacionId;

    const seleccionada = votacionesFiltradas.value.find(
      v => String(v._id) === String(idUrl)
    );

    votacionSeleccionada.value =
      seleccionada || votacionesFiltradas.value[0];

    await seleccionarVotacion(votacionSeleccionada.value);

  } catch (error) {
    console.error('Error al cargar votaciones:', error);

    mostrarMensaje(
      error.response?.data?.mensaje ||
      'No se pudieron cargar las votaciones.'
    );

  } finally {
    cargando.value = false;
  }
}

// --------------------------------------------------
// SELECCIONAR VOTACIÓN
// --------------------------------------------------

async function seleccionarVotacion(votacion) {
  if (!votacion) return;

  // Evitar conservar datos de la votación anterior
  mesas.value = [];
  participacion.value = null;
  resultados.value = [];
  votoSeleccionado.value = null;

  // Sincronizar URL
  if (String(route.query.votacionId) !== String(votacion._id)) {
    router.replace({
      query: {
        ...route.query,
        votacionId: votacion._id
      }
    });
  }

  await Promise.all([
    cargarDetalleVotacion(votacion._id),
    cargarMesas(),
    cargarParticipacion(),
    cargarMisVotos()
  ]);

  if (votacion.estado === 'finalizada') {
    await cargarResultados();
  }
}

// --------------------------------------------------
// DETALLE DE VOTACIÓN
// --------------------------------------------------

async function cargarDetalleVotacion(id) {
  try {
    const { data } = await api.get(`/votaciones/${id}`);

    console.log('RESPUESTA COMPLETA DE LA VOTACIÓN:', data);

    const votacion = data.votacion || data;

    console.log('VOTACIÓN RECIBIDA:', votacion);
    console.log('MATERIALES RECIBIDOS:', votacion.materiales);
    console.log('CANTIDAD DE MATERIALES:', votacion.materiales?.length);

    votacion.estadoLabel = normalizarEstado(votacion.estado);

    votacionSeleccionada.value = votacion;

  } catch (error) {
    console.error('Error al obtener votación:', error);

    mostrarMensaje(
      error.response?.data?.mensaje ||
      'No se pudo obtener el detalle de la votación.'
    );
  }
}

// --------------------------------------------------
// CARGAR MESAS
// --------------------------------------------------

async function cargarMesas() {
  const id = votacionSeleccionada.value?._id;

  if (!id) return;

  cargandoMesas.value = true;

  try {
    const { data } = await api.get(`/mesas/votacion/${id}`);

    mesas.value = normalizarLista(data, 'mesas');

  } catch (error) {
    console.error('Error al cargar mesas:', error);

    mesas.value = [];

    mostrarMensaje(
      error.response?.data?.mensaje ||
      'No se pudieron cargar las mesas.'
    );

  } finally {
    cargandoMesas.value = false;
  }
}

// --------------------------------------------------
// CARGAR PARTICIPACIÓN
// --------------------------------------------------

async function cargarParticipacion() {
  const id = votacionSeleccionada.value?._id;

  if (!id) return;

  cargandoParticipacion.value = true;

  try {
    const { data } = await api.get(
      `/votos/votacion/${id}/participacion`
    );

    participacion.value = data.participacion || null;

  } catch (error) {
    console.error('Error al cargar participación:', error);

    participacion.value = null;

  } finally {
    cargandoParticipacion.value = false;
  }
}

// --------------------------------------------------
// CARGAR MIS VOTOS
// --------------------------------------------------

async function cargarMisVotos() {
  try {
    const { data } = await api.get('/votos/mis-votos');

    misVotos.value = normalizarLista(data, 'votos');

  } catch (error) {
    console.error('Error al cargar mis votos:', error);

    misVotos.value = [];
  }
}

// --------------------------------------------------
// CARGAR RESULTADOS FINALES
// --------------------------------------------------

async function cargarResultados() {
  const id = votacionSeleccionada.value?._id;

  if (!id) return;

  if (votacionSeleccionada.value.estado !== 'finalizada') {
    resultados.value = [];
    totalVotosEmitidos.value = 0;
    return;
  }

  cargandoResultados.value = true;

  try {
    const { data } = await api.get(
      `/votaciones/${id}/resultados`
    );

    // El backend devuelve un array de resultados.
    const fuente = Array.isArray(data.resultados)
      ? data.resultados
      : [];

    // Buscamos cada opción por su identificador.
    resultados.value = opcionesVoto.map(op => {
      const resultado = fuente.find(
        item => item.opcionId === op.valor
      );

      return {
        ...op,
        cantidad: Number(resultado?.cantidadVotos ?? 0),
        porcentaje: Number(resultado?.porcentaje ?? 0)
      };
    });

    // Total informado directamente por el backend.
    totalVotosEmitidos.value = Number(
      data.totalVotosEmitidos ?? 0
    );

  } catch (error) {
    console.error('Error al cargar resultados:', error);

    resultados.value = [];
    totalVotosEmitidos.value = 0;

    mostrarMensaje(
      error.response?.data?.mensaje ||
      'No se pudieron obtener los resultados finales.'
    );

  } finally {
    cargandoResultados.value = false;
  }
}

// --------------------------------------------------
// CONFIRMAR VOTO
// --------------------------------------------------

async function confirmarVoto() {
  const votacion = votacionSeleccionada.value;

  if (!votacion || !votoSeleccionado.value || enviandoVoto.value) {
    return;
  }

  if (!esDocente.value) {
    mostrarMensaje(
      'Solamente los docentes pueden participar.',
      'error'
    );
    return;
  }

  if (miVoto.value) {
    mostrarMensaje(
      'Ya registraste tu voto en esta votación.',
      'error'
    );
    return;
  }

  const opcion = opcionesVoto.find(
    op => op.valor === votoSeleccionado.value
  );

  if (!opcion) return;

  if (!window.confirm(
    `¿Confirmás tu voto por "${opcion.label}"? Esta acción no se puede deshacer.`
  )) {
    return;
  }

  enviandoVoto.value = true;

  try {
    await api.post(
      `/votos/votacion/${votacion._id}`,
      {
        opcionId: votoSeleccionado.value
      }
    );

    mostrarMensaje(
      'Tu voto fue registrado correctamente.',
      'success'
    );

    votoSeleccionado.value = null;

    await Promise.all([
      cargarMisVotos(),
      cargarParticipacion()
    ]);

  } catch (error) {
    console.error('Error al registrar voto:', error);

    mostrarMensaje(
      error.response?.data?.mensaje ||
      'No se pudo registrar el voto.'
    );

  } finally {
    enviandoVoto.value = false;
  }
}

// --------------------------------------------------
// DESCARGAR Y VISUALIZAR PDF DE MESA

async function subirPDFMesa(mesa) {
  const archivo = archivosPDF.value[mesa._id];

  if (!archivo) {
    mostrarMensaje('Seleccioná un archivo PDF.');
    return;
  }

  if (archivo.type !== 'application/pdf') {
    mostrarMensaje('El archivo seleccionado debe ser un PDF.');
    return;
  }

  if (archivo.size > 10 * 1024 * 1024) {
    mostrarMensaje('El PDF no puede superar los 10 MB.');
    return;
  }

  if (!esIntegranteMesa(mesa)) {
    mostrarMensaje('No estás asignado a esta mesa.');
    return;
  }

  if (mesa.pdfBloqueado) {
    mostrarMensaje(
      'El documento está bloqueado. Solicitá al administrador que habilite una corrección.'
    );
    return;
  }

  const datos = new FormData();
  datos.append('archivo', archivo);

  subiendoMesa.value = mesa._id;

  try {
    await api.post(
      `/mesas/${mesa._id}/documento`,
      datos
    );

    delete archivosPDF.value[mesa._id];

    mostrarMensaje(
      'El documento PDF fue entregado correctamente.',
      'success'
    );

    await cargarMesas();

  } catch (error) {
    console.error('Error al subir PDF:', error);

    mostrarMensaje(
      error.response?.data?.mensaje ||
      'No se pudo entregar el documento PDF.'
    );

  } finally {
    subiendoMesa.value = null;
  }
}

function mostrarErrorArchivo() {
  mostrarMensaje(
    'El archivo no es válido o supera el límite permitido de 10 MB.'
  );
}
// --------------------------------------------------

async function abrirDocumentoMesa(mesa) {
  if (!mesa.documentoPDF) return;

  descargandoMesa.value = mesa._id;

  try {
    const { data } = await api.get(
      `/mesas/${mesa._id}/documento`,
      {
        responseType: 'blob'
      }
    );

    if (pdfUrl.value) {
      URL.revokeObjectURL(pdfUrl.value);
    }

    const archivo = new Blob([data], {
      type: 'application/pdf'
    });

    pdfUrl.value = URL.createObjectURL(archivo);

    documentoActual.value = mesa.documentoPDF;

    visorVisible.value = true;

  } catch (error) {
    console.error('Error al descargar PDF:', error);

    mostrarMensaje(
      'No se pudo abrir el documento de la mesa.'
    );

  } finally {
    descargandoMesa.value = null;
  }
}

function cerrarVisor() {
  if (pdfUrl.value) {
    URL.revokeObjectURL(pdfUrl.value);
    pdfUrl.value = null;
  }

  documentoActual.value = null;
}


// --------------------------------------------------
// MATERIALES RELACIONADOS: VISUALIZAR Y DESCARGAR
// --------------------------------------------------

function obtenerMimeMaterial(material) {
  if (material.mimeType) {
    return material.mimeType;
  }

  const tipos = {
    PDF: 'application/pdf',
    Word: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    Excel: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    Imagen: 'image/jpeg'
  };

  return tipos[material.tipoArchivo] || 'application/octet-stream';
}

function obtenerNombreArchivo(material) {
  return material.nombreOriginal ||
    `material.${material.extension || 'bin'}`;
}

async function obtenerArchivoMaterial(material) {
  const votacionId = votacionSeleccionada.value?._id;

  if (!votacionId || !material?._id) {
    throw new Error('No se pudo identificar la votación o el material.');
  }

  const { data } = await api.get(
    `/votaciones/${votacionId}/materiales/${material._id}/descargar`,
    {
      responseType: 'blob'
    }
  );

  return new Blob([data], {
    type: material.mimeType || obtenerMimeMaterial(material)
  });
}

async function visualizarMaterial(material) {
  if (!material?._id) return;

  if (!['PDF', 'Imagen'].includes(material.tipoArchivo)) {
    mostrarMensaje(
      'La vista previa integrada está disponible para PDF e imágenes. Podés descargar este archivo para abrirlo.',
      'error'
    );
    return;
  }

  const votacionId = votacionSeleccionada.value?._id;

  if (!votacionId) return;

  cargandoMaterial.value = material._id;

  try {
    const { data } = await api.get(
      `/votaciones/${votacionId}/materiales/${material._id}/visualizar`,
      {
        responseType: 'blob'
      }
    );

    if (materialUrl.value) {
      URL.revokeObjectURL(materialUrl.value);
    }

    const archivo = new Blob([data], {
      type: material.mimeType || obtenerMimeMaterial(material)
    });

    materialUrl.value = URL.createObjectURL(archivo);
    materialActual.value = material;
    visorMaterialVisible.value = true;

  } catch (error) {
    console.error('Error al visualizar material:', error);

    mostrarMensaje(
      error.response?.data?.mensaje ||
      'No se pudo visualizar el material.'
    );

  } finally {
    cargandoMaterial.value = null;
  }
}

async function descargarMaterial(material) {
  if (!material?._id) return;

  descargandoMaterial.value = material._id;

  try {
    const archivo = await obtenerArchivoMaterial(material);
    const url = URL.createObjectURL(archivo);

    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = obtenerNombreArchivo(material);

    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);

    URL.revokeObjectURL(url);

  } catch (error) {
    console.error('Error al descargar material:', error);

    mostrarMensaje(
      error.response?.data?.mensaje ||
      'No se pudo descargar el material.'
    );

  } finally {
    descargandoMaterial.value = null;
  }
}

function cerrarVisorMaterial() {
  if (materialUrl.value) {
    URL.revokeObjectURL(materialUrl.value);
    materialUrl.value = null;
  }

  materialActual.value = null;
}


// --------------------------------------------------
// ACTUALIZAR PANTALLA
// --------------------------------------------------

async function cargarDatos() {
  await cargarVotaciones();
}

// --------------------------------------------------
// ACTUALIZAR SELECCIÓN AL CAMBIAR LOS FILTROS
// --------------------------------------------------

watch(
  [busquedaVotacion, filtroInstitucion, filtroEstado],
  async () => {
    const lista = votacionesFiltradas.value;

    const idActual = votacionSeleccionada.value?._id;

    // Si la votación seleccionada sigue apareciendo, no hacer nada.
    const seleccionActual = lista.find(
      votacion => String(votacion._id) === String(idActual)
    );

    if (seleccionActual) return;

    // Seleccionar la primera coincidencia.
    const nuevaSeleccion = lista[0] || null;

    votacionSeleccionada.value = nuevaSeleccion;

    if (nuevaSeleccion) {
      await seleccionarVotacion(nuevaSeleccion);
    } else {
      // No hay coincidencias: limpiar la información anterior.
      mesas.value = [];
      participacion.value = null;
      resultados.value = [];
      misVotos.value = [];
      votoSeleccionado.value = null;

      router.replace({
        query: {
          ...route.query,
          votacionId: undefined
        }
      });
    }
  }
);

// --------------------------------------------------
// CICLO DE VIDA
// --------------------------------------------------

watch(
  () => votacionSeleccionada.value?.estado,
  async (estado, anterior) => {
    if (
      estado === 'finalizada' &&
      anterior !== 'finalizada'
    ) {
      await cargarResultados();
    }
  }
);

onMounted(() => {
  cargarVotaciones();
});

onBeforeUnmount(() => {
  cerrarVisor();
  cerrarVisorMaterial();
});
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
.result-card {
  border-radius: 12px;
  border: 1px solid #e3e8f0;
  box-shadow: none;
}

/* Materiales */
.material-row {
  border: 1px solid #e3e8f0;
  border-radius: 8px;
  background: #f7f9fc;
}

/* Opciones de voto */
.voto-option {
  border: 2px solid #e3e8f0;
  border-radius: 12px;
  background: #fff;
  cursor: pointer;
  padding: 20px 8px;
  text-align: center;
  height: 100%;
  min-height: 120px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  user-select: none;
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease,
    transform 0.15s ease;
}

.voto-option:hover {
  border-color: #c5d5ea;
  transform: translateY(-1px);
}

.voto-option.favor.selected {
  border-color: #2e7d32;
  background: #e8f5e9;
}

.voto-option.contra.selected {
  border-color: #c62828;
  background: #ffebee;
}

.voto-option.abstencion.selected {
  border-color: #616161;
  background: #f5f5f5;
}

.pct-col {
  min-width: 48px;
  text-align: right;
}

/* Visor PDF */
.visor-body {
  display: flex;
  flex: 1;
  overflow: hidden;
  background: #f5f5f5;
}

.pdf-frame {
  width: 100%;
  height: 100%;
  border: none;
  background: #fff;
}

@media (max-width: 599px) {
  .voto-option {
    min-height: 100px;
  }
}
</style>
