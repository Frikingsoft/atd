<template>
  <q-page class="q-pa-md">
    <div class="page-container">

      <!-- ENCABEZADO -->
      <div class="row items-center justify-between q-mb-lg">
        <div class="row items-center">
          <q-icon name="how_to_vote" size="32px" color="primary" class="q-mr-sm" />

          <div>
            <div class="text-h5 text-weight-bold">
              Administración de votaciones
            </div>
            <div class="text-caption text-grey-7">
              Gestión de votaciones, mesas, integrantes y documentos.
            </div>
          </div>
        </div>

        <q-btn color="primary" icon="add" label="Nueva votación" unelevated @click="abrirNuevaVotacion" />
      </div>

      <!-- MENSAJES -->
      <q-banner v-if="mensaje" rounded class="q-mb-md bg-green-1 text-green-10">
        <template #avatar>
          <q-icon name="check_circle" color="positive" />
        </template>

        {{ mensaje }}

        <template #action>
          <q-btn flat round dense icon="close" @click="mensaje = ''" />
        </template>
      </q-banner>

      <q-banner v-if="error" rounded class="q-mb-md bg-red-1 text-negative">
        <template #avatar>
          <q-icon name="error" />
        </template>

        {{ error }}

        <template #action>
          <q-btn flat round dense icon="close" @click="error = ''" />
        </template>
      </q-banner>

      <!-- CARGANDO -->
      <div v-if="cargandoInicial" class="q-pa-xl text-center">
        <q-spinner color="primary" size="40px" />
        <div class="text-grey-7 q-mt-md">
          Cargando información...
        </div>
      </div>

      <template v-else>

        <!-- SELECTOR DE VOTACIÓN -->
        <q-card flat bordered class="q-mb-lg">
          <q-card-section>
            <div class="row items-center justify-between q-mb-md">
              <div class="text-h6">
                Seleccionar votación
              </div>

              <q-btn flat round icon="refresh" color="primary" :loading="cargandoVotaciones" @click="cargarVotaciones">
                <q-tooltip>Actualizar listado</q-tooltip>
              </q-btn>
            </div>

            <div v-if="!votaciones.length" class="text-grey-7">
              Todavía no hay votaciones creadas.
            </div>

            <q-select v-else v-model="votacionSeleccionadaId" :options="votaciones" option-value="_id"
              option-label="titulo" emit-value map-options outlined dense label="Votación" clearable
              @update:model-value="seleccionarVotacion" />
          </q-card-section>
        </q-card>

        <!-- DETALLE DE VOTACIÓN -->
        <template v-if="votacionActual">

          <!-- INFORMACIÓN GENERAL -->
          <q-card flat bordered class="q-mb-lg">
            <q-card-section>
              <div class="row items-center justify-between">
                <div>
                  <div class="text-h6">
                    {{ votacionActual.titulo }}
                  </div>

                  <div class="text-caption text-grey-7 q-mt-xs">
                    {{ votacionActual.descripcion || 'Sin descripción' }}
                  </div>
                </div>

                <q-chip :color="colorEstado(votacionActual.estado)" text-color="white">
                  {{ textoEstado(votacionActual.estado) }}
                </q-chip>
              </div>

              <q-separator class="q-my-md" />

              <div class="row q-col-gutter-md">
                <div class="col-12 col-sm-6">
                  <div class="text-caption text-grey-7">
                    Fecha de inicio
                  </div>
                  <div class="text-body2">
                    {{ formatearFecha(votacionActual.fechaInicio) }}
                  </div>
                </div>

                <div class="col-12 col-sm-6">
                  <div class="text-caption text-grey-7">
                    Fecha de finalización
                  </div>
                  <div class="text-body2">
                    {{ formatearFecha(votacionActual.fechaFin) }}
                  </div>
                </div>
              </div>

              <div class="row q-gutter-sm q-mt-md">
                <q-btn v-if="['preparacion', 'trabajo_mesas'].includes(votacionActual.estado)" color="primary"
                  icon="edit" :label="votacionActual.estado === 'preparacion'
                    ? 'Editar votación'
                    : 'Agregar puntos'" unelevated @click="abrirEditarVotacion" />

                <q-btn v-if="votacionActual.estado === 'preparacion'" color="secondary" icon="groups"
                  label="Iniciar trabajo de mesas" unelevated :loading="procesandoEstado"
                  @click="cambiarEstado('iniciar-mesas')" />

                <q-btn v-if="votacionActual.estado === 'trabajo_mesas'" color="primary" icon="how_to_vote"
                  label="Iniciar votación" unelevated :loading="procesandoEstado"
                  @click="cambiarEstado('iniciar-votacion')" />

                <q-btn v-if="votacionActual.estado === 'votacion'" color="negative" icon="lock"
                  label="Finalizar votación" unelevated :loading="procesandoEstado"
                  @click="cambiarEstado('finalizar')" />
              </div>

              <q-banner v-if="votacionActual.estado === 'preparacion'" rounded class="bg-blue-1 text-blue-10 q-mt-md">
                En esta etapa podés editar la votación, crear mesas y
                distribuir los puntos a tratar.
              </q-banner>

              <q-banner v-if="votacionActual.estado === 'trabajo_mesas'" rounded class="bg-blue-1 text-blue-10 q-mt-md">
                Las mesas pueden trabajar y entregar sus documentos PDF.
                Los documentos entregados quedan bloqueados hasta que
                habilites una corrección.
              </q-banner>

              <q-banner v-if="votacionActual.estado === 'votacion'" rounded class="bg-orange-1 text-orange-10 q-mt-md">
                La votación está habilitada. Ya no se pueden modificar
                las mesas ni sus documentos.
              </q-banner>

              <q-banner v-if="votacionActual.estado === 'finalizada'" rounded class="bg-grey-2 text-grey-9 q-mt-md">
                Esta votación está finalizada. No se pueden realizar
                más modificaciones.
              </q-banner>
            </q-card-section>
          </q-card>

          <!-- MATERIALES RELACIONADOS -->
          <q-card flat bordered class="q-mb-lg">
            <q-card-section>
              <div class="text-h6 q-mb-md">
                Materiales relacionados
              </div>

              <div v-if="!votacionActual.materiales?.length" class="text-grey-7">
                No hay materiales relacionados.
              </div>

              <q-list v-else separator>
                <q-item v-for="material in votacionActual.materiales" :key="material._id || material">
                  <q-item-section avatar>
                    <q-icon name="description" color="primary" size="28px" />
                  </q-item-section>

                  <q-item-section>
                    <q-item-label>
                      {{ material.titulo || 'Material relacionado' }}
                    </q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>
            </q-card-section>
          </q-card>

          <!-- PUNTOS DE LA VOTACIÓN -->
          <q-card flat bordered class="q-mb-lg">
            <q-card-section>
              <div class="row items-center justify-between q-mb-md">
                <div class="text-h6">
                  Puntos a tratar
                </div>

                <q-chip color="primary" text-color="white">
                  {{ votacionActual.puntos?.length || 0 }} puntos
                </q-chip>
              </div>

              <div v-if="!votacionActual.puntos?.length" class="text-grey-7">
                No hay puntos definidos.
              </div>

              <q-list v-else separator>
                <q-item v-for="(punto, index) in votacionActual.puntos" :key="punto._id || index">
                  <q-item-section avatar>
                    <q-avatar color="blue-1" text-color="primary" size="32px">
                      {{ index + 1 }}
                    </q-avatar>
                  </q-item-section>

                  <q-item-section>
                    <q-item-label class="text-weight-medium">
                      {{ punto.texto }}
                    </q-item-label>

                    <q-item-label v-if="punto.descripcion" caption lines="3">
                      {{ punto.descripcion }}
                    </q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>
            </q-card-section>
          </q-card>

          <!-- MESAS -->
          <q-card flat bordered class="q-mb-lg">
            <q-card-section>
              <div class="row items-center justify-between q-mb-md">
                <div>
                  <div class="text-h6">
                    Mesas de trabajo
                  </div>

                  <div class="text-caption text-grey-7">
                    Administración de integrantes, puntos y documentos.
                  </div>
                </div>

                <q-btn v-if="['preparacion', 'trabajo_mesas'].includes(votacionActual.estado)" color="primary"
                  icon="add" label="Crear mesa" unelevated @click="abrirNuevaMesa" />
              </div>

              <div v-if="cargandoMesas" class="text-center q-pa-lg">
                <q-spinner color="primary" size="32px" />
              </div>

              <div v-else-if="!mesas.length" class="text-grey-7 q-pa-md">
                Todavía no hay mesas creadas para esta votación.
              </div>

              <div v-else class="column q-gutter-md">
                <q-card v-for="mesa in mesas" :key="mesa._id" flat bordered class="mesa-card">
                  <q-card-section>
                    <div class="row items-start justify-between">
                      <div>
                        <div class="text-h6">
                          {{ mesa.nombre }}
                        </div>

                        <div v-if="mesa.descripcion" class="text-caption text-grey-7 q-mt-xs">
                          {{ mesa.descripcion }}
                        </div>
                      </div>

                      <q-btn v-if="['preparacion', 'trabajo_mesas'].includes(votacionActual.estado)" flat round
                        icon="edit" color="primary" @click="abrirEditarMesa(mesa)">
                        <q-tooltip>Editar mesa</q-tooltip>
                      </q-btn>
                    </div>

                    <q-separator class="q-my-md" />

                    <!-- INTEGRANTES -->
                    <div class="text-subtitle2 q-mb-sm">
                      <q-icon name="people" class="q-mr-xs" />
                      Integrantes
                    </div>

                    <div v-if="!mesa.integrantes?.length" class="text-caption text-grey-7">
                      No hay integrantes asignados.
                    </div>

                    <div v-else class="row q-gutter-xs">
                      <q-chip v-for="integrante in mesa.integrantes" :key="integrante._id || integrante" color="blue-1"
                        text-color="primary" icon="person">
                        {{ nombreIntegrante(integrante) }}
                      </q-chip>
                    </div>

                    <!-- PUNTOS ASIGNADOS -->
                    <div class="text-subtitle2 q-mt-md q-mb-sm">
                      <q-icon name="list_alt" class="q-mr-xs" />
                      Puntos asignados
                    </div>

                    <div v-if="!mesa.puntosAsignados?.length" class="text-caption text-grey-7">
                      No hay puntos asignados a esta mesa.
                    </div>

                    <q-list v-else dense>
                      <q-item v-for="idPunto in mesa.puntosAsignados" :key="idPunto" dense>
                        <q-item-section avatar>
                          <q-icon name="check_circle" color="positive" size="18px" />
                        </q-item-section>

                        <q-item-section>
                          {{ textoPunto(idPunto) }}
                        </q-item-section>
                      </q-item>
                    </q-list>

                    <!-- DOCUMENTO PDF -->
                    <q-separator class="q-my-md" />

                    <div class="row items-center justify-between">
                      <div>
                        <div class="text-subtitle2">
                          <q-icon name="picture_as_pdf" color="negative" class="q-mr-xs" />
                          Documento de la mesa
                        </div>

                        <div v-if="mesa.documentoPDF" class="text-caption text-grey-7 q-mt-xs">
                          {{ mesa.documentoPDF.nombreOriginal }}
                        </div>

                        <div v-else class="text-caption text-grey-7 q-mt-xs">
                          Todavía no se entregó ningún documento.
                        </div>
                      </div>

                      <q-chip v-if="mesa.documentoPDF" :color="mesa.pdfBloqueado ? 'positive' : 'orange'"
                        text-color="white" size="sm">
                        {{ mesa.pdfBloqueado ? 'Entregado y bloqueado' : 'Corrección habilitada' }}
                      </q-chip>
                    </div>

                    <div v-if="mesa.documentoPDF" class="row q-gutter-sm q-mt-sm">
                      <q-btn outline dense color="primary" icon="visibility" label="Visualizar"
                        @click="visualizarPDF(mesa)" />

                      <q-btn outline dense color="primary" icon="download" label="Descargar"
                        :loading="descargandoMesaId === mesa._id" @click="descargarPDF(mesa)" />

                      <q-btn v-if="
                        votacionActual.estado === 'trabajo_mesas' &&
                        mesa.pdfBloqueado
                      " outline dense color="orange" icon="lock_open" label="Habilitar corrección"
                        :loading="procesandoMesaId === mesa._id" @click="habilitarCorreccion(mesa)" />
                    </div>

                    

                    <div v-if="
                      ['preparacion', 'trabajo_mesas'].includes(votacionActual.estado)
                    " class="row justify-end q-mt-md">
                      <q-btn flat dense color="negative" icon="delete" label="Eliminar mesa"
                        @click="eliminarMesa(mesa)" />
                    </div>
                  </q-card-section>
                </q-card>
              </div>
            </q-card-section>
          </q-card>

          <!-- PUNTOS SIN ASIGNAR -->
          <q-card flat bordered class="q-mb-lg">
            <q-card-section>
              <div class="text-h6 q-mb-md">
                Puntos pendientes de asignación
              </div>

              <div v-if="!puntosSinAsignar.length" class="text-positive">
                <q-icon name="check_circle" class="q-mr-xs" />
                Todos los puntos están asignados a una mesa.
              </div>

              <q-list v-else separator>
                <q-item v-for="punto in puntosSinAsignar" :key="punto._id">
                  <q-item-section>
                    {{ punto.texto }}
                  </q-item-section>

                  <q-item-section side>
                    <q-chip color="orange" text-color="white" size="sm">
                      Sin asignar
                    </q-chip>
                  </q-item-section>
                </q-item>
              </q-list>
            </q-card-section>
          </q-card>

        </template>

        <q-card v-else-if="votaciones.length" flat bordered class="text-center q-pa-xl">
          <q-icon name="how_to_vote" size="48px" color="grey-5" />

          <div class="text-h6 q-mt-md">
            Seleccioná una votación
          </div>

          <div class="text-grey-7">
            Elegí una votación del listado para administrar sus mesas y etapas.
          </div>
        </q-card>

      </template>
    </div>

    <!-- DIÁLOGO CREAR / EDITAR VOTACIÓN -->
    <q-dialog v-model="dialogVotacion" persistent maximized transition-show="slide-up" transition-hide="slide-down">
      <q-card>
        <q-card-section class="row items-center justify-between">
          <div class="text-h6">
            {{ modoEdicionVotacion ? 'Editar votación' : 'Crear votación' }}
          </div>

          <q-btn flat round dense icon="close" v-close-popup />
        </q-card-section>

        <q-separator />

        <q-card-section class="scroll">
          <div class="form-container">

            <q-input v-model="formVotacion.titulo" outlined label="Título" maxlength="200" counter class="q-mb-md" />

            <q-input v-model="formVotacion.descripcion" outlined type="textarea" autogrow label="Descripción"
              maxlength="3000" counter class="q-mb-md" />

            <q-select v-model="formVotacion.institucion" :options="instituciones" outlined emit-value map-options
              label="Institución" :loading="cargandoInstituciones"
              :disable="modoEdicionVotacion && votacionActual?.estado !== 'preparacion'" class="q-mb-md"
              @update:model-value="cargarDocentes" />

            <q-input v-model="formVotacion.categoria" outlined label="Categoría" maxlength="100" class="q-mb-md" />

            <!-- MATERIALES -->
            <div v-if="!modoEdicionVotacion || votacionActual?.estado === 'preparacion'" class="q-mb-lg">
              <div class="row items-center justify-between q-mb-sm">
                <div class="text-subtitle1 text-weight-medium">
                  Materiales relacionados
                </div>

                <q-btn flat dense color="primary" icon="add" label="Publicar material" @click="irAPublicarMaterial" />
              </div>

              <q-input v-model="busquedaMaterial" outlined dense clearable label="Buscar material por nombre"
                placeholder="Escribí el título del material" class="q-mb-md">
                <template #prepend>
                  <q-icon name="search" />
                </template>
              </q-input>

              <q-select v-model="formVotacion.materiales" :options="materialesFiltrados" option-value="_id"
                option-label="titulo" emit-value map-options multiple use-chips outlined label="Seleccionar materiales"
                :loading="cargandoMateriales" hint="Podés seleccionar uno o varios materiales." />

              <div class="text-caption text-grey-7 q-mt-sm">
                Se muestran los materiales activos disponibles.
              </div>
            </div>

            <!-- MESAS INICIALES -->
            <div v-if="!modoEdicionVotacion" class="q-mb-xl">
              <q-separator class="q-my-lg" />

              <div class="row items-center justify-between q-mb-md">
                <div>
                  <div class="text-subtitle1 text-weight-medium">
                    Mesas de trabajo iniciales
                  </div>

                  <div class="text-caption text-grey-7">
                    Podés crear las mesas junto con la votación o agregarlas más adelante.
                  </div>
                </div>

                <q-btn outline color="primary" icon="add" label="Agregar mesa" @click="agregarMesaInicial" />
              </div>

              <div v-if="!formVotacion.mesasIniciales.length" class="text-grey-7 q-pa-md text-center">
                Todavía no agregaste mesas de trabajo.
              </div>

              <q-card v-for="(mesa, index) in formVotacion.mesasIniciales" :key="index" flat bordered class="q-mb-md">
                <q-card-section>
                  <div class="row items-center justify-between q-mb-sm">
                    <div class="text-subtitle2">
                      Mesa {{ index + 1 }}
                    </div>

                    <q-btn flat round dense color="negative" icon="delete" @click="eliminarMesaInicial(index)">
                      <q-tooltip>Eliminar mesa</q-tooltip>
                    </q-btn>
                  </div>

                  <q-input v-model="mesa.nombre" outlined dense label="Nombre de la mesa" maxlength="100"
                    class="q-mb-sm" />

                  <q-input v-model="mesa.descripcion" outlined dense type="textarea" autogrow
                    label="Descripción (opcional)" maxlength="1000" />
                </q-card-section>
              </q-card>
            </div>

            <!-- FECHAS -->
            <div class="text-subtitle1 text-weight-medium q-mb-sm">
              Fechas de la votación
            </div>

            <div class="row q-col-gutter-md q-mb-lg">
              <div class="col-12 col-md-6">
                <q-input v-model="formVotacion.fechaInicio" outlined type="datetime-local" label="Fecha de inicio" />
              </div>

              <div class="col-12 col-md-6">
                <q-input v-model="formVotacion.fechaFin" outlined type="datetime-local" label="Fecha de finalización" />
              </div>
            </div>

            <!-- PUNTOS -->
            <div class="row items-center justify-between q-mb-md">
              <div class="text-subtitle1 text-weight-medium">
                Puntos a tratar
              </div>

              <q-btn v-if="
                !modoEdicionVotacion ||
                ['preparacion', 'trabajo_mesas'].includes(votacionActual?.estado)
              " outline color="primary" icon="add" label="Agregar punto" @click="agregarPunto" />
            </div>

            <q-banner v-if="modoEdicionVotacion && mesas.length" rounded class="bg-orange-1 text-orange-10 q-mb-md">
              Esta votación ya tiene mesas creadas. Los puntos no se
              pueden modificar desde este formulario para evitar afectar
              las asignaciones existentes.
            </q-banner>

            <q-card v-for="(punto, index) in formVotacion.puntos" :key="index" flat bordered class="q-mb-md">
              <q-card-section>
                <div class="row items-center justify-between q-mb-sm">
                  <div class="text-subtitle2">
                    Punto {{ index + 1 }}
                  </div>

                  <q-btn v-if="
                    !modoEdicionVotacion ||
                    (
                      votacionActual?.estado === 'preparacion' &&
                      !puntoEstaAsignado(punto._id)
                    )
                  " flat round dense icon="delete" color="negative" @click="eliminarPunto(index)" />
                </div>

                <q-input v-model="punto.texto" outlined dense label="Texto del punto" maxlength="500"
                  :disable="modoEdicionVotacion && mesas.length > 0" class="q-mb-sm" />

                <q-input v-model="punto.descripcion" outlined dense type="textarea" autogrow
                  label="Descripción (opcional)" maxlength="2000" :disable="modoEdicionVotacion && mesas.length > 0" />
              </q-card-section>
            </q-card>

            <div v-if="!formVotacion.puntos.length" class="text-grey-7 q-pa-md">
              Agregá al menos un punto a tratar.
            </div>

          </div>
        </q-card-section>

        <q-separator />

        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat label="Cancelar" color="grey-8" v-close-popup />

          <q-btn color="primary" unelevated :label="modoEdicionVotacion ? 'Guardar cambios' : 'Crear votación'"
            :loading="guardandoVotacion" @click="guardarVotacion" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- DIÁLOGO CREAR / EDITAR MESA -->
    <q-dialog v-model="dialogMesa" persistent>
      <q-card style="width: 650px; max-width: 95vw">
        <q-card-section class="row items-center justify-between">
          <div class="text-h6">
            {{ mesaEditandoId ? 'Editar mesa' : 'Crear mesa' }}
          </div>

          <q-btn flat round dense icon="close" v-close-popup />
        </q-card-section>

        <q-separator />

        <q-card-section>
          <q-input v-model="formMesa.nombre" outlined label="Nombre de la mesa" maxlength="100" class="q-mb-md" />

          <q-input v-model="formMesa.descripcion" outlined type="textarea" autogrow label="Descripción" maxlength="1000"
            class="q-mb-lg" />

          <div class="text-subtitle2 q-mb-sm">
            Integrantes
          </div>

          <q-select v-model="formMesa.integrantes" :options="docentes" option-value="_id"
            :option-label="nombreIntegrante" emit-value map-options multiple use-chips outlined
            label="Seleccionar docentes" hint="Se muestran los docentes activos de la institución de esta votación."
            :loading="cargandoDocentes" :disable="cargandoDocentes || !votacionActual?.institucion" class="q-mb-lg" />

          <div class="text-subtitle2 q-mb-sm">
            Puntos asignados
          </div>

          <q-select v-model="formMesa.puntosAsignados" :options="puntosDisponiblesParaMesa" option-value="_id"
            option-label="texto" emit-value map-options multiple use-chips outlined label="Seleccionar puntos"
            hint="Un punto no puede estar asignado a más de una mesa." />
        </q-card-section>

        <q-separator />

        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat label="Cancelar" color="grey-8" v-close-popup />

          <q-btn color="primary" unelevated label="Guardar mesa" :loading="guardandoMesa" @click="guardarMesa" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- VISUALIZACIÓN PDF -->
    <q-dialog v-model="dialogPDF" maximized transition-show="slide-up" transition-hide="slide-down" @hide="limpiarPDF">
      <q-card class="column no-wrap">
        <q-card-section class="row items-center justify-between">
          <div class="text-subtitle1 text-weight-medium">
            {{ nombrePDF }}
          </div>

          <q-btn flat round dense icon="close" v-close-popup />
        </q-card-section>

        <q-separator />

        <div class="col">
          <iframe v-if="pdfPreviewUrl" :src="pdfPreviewUrl" style="width: 100%; height: 100%; border: none"
            title="Documento PDF de la mesa" />
        </div>
      </q-card>
    </q-dialog>

  </q-page>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import api from '../../services/api';
import { useRouter } from 'vue-router';

const router = useRouter();

function irAPublicarMaterial() {
  dialogVotacion.value = false;

  router.push('/materiales#proponer-material');
}

// --------------------------------------------------
// ESTADO GENERAL
// --------------------------------------------------

const instituciones = ref([]);
const busquedaMaterial = ref('');
const cargandoInstituciones = ref(false);
const cargandoMateriales = ref(false);
const cargandoDocentes = ref(false);

const cargandoInicial = ref(true);
const cargandoVotaciones = ref(false);
const cargandoMesas = ref(false);

const mensaje = ref('');
const error = ref('');

const votaciones = ref([]);
const votacionSeleccionadaId = ref(null);
const votacionActual = ref(null);

const mesas = ref([]);
const materiales = ref([]);
const docentes = ref([]);

const procesandoEstado = ref(false);
const procesandoMesaId = ref(null);
const descargandoMesaId = ref(null);


// --------------------------------------------------
// DIÁLOGOS
// --------------------------------------------------

const dialogVotacion = ref(false);
const dialogMesa = ref(false);
const dialogPDF = ref(false);

const modoEdicionVotacion = ref(false);
const mesaEditandoId = ref(null);

const guardandoVotacion = ref(false);
const guardandoMesa = ref(false);

// --------------------------------------------------
// FORMULARIO DE VOTACIÓN
// --------------------------------------------------

const formVotacionInicial = () => ({
  titulo: '',
  descripcion: '',
  categoria: 'General',
  institucion: '',
  materiales: [],
  puntos: [
    {
      texto: '',
      descripcion: ''
    }
  ],
  mesasIniciales: [],
  fechaInicio: fechaLocalMasHoras(1),
  fechaFin: fechaLocalMasHoras(2)
});

const formVotacion = ref(formVotacionInicial());

// --------------------------------------------------
// FORMULARIO DE MESA
// --------------------------------------------------

const formMesa = ref({
  nombre: '',
  descripcion: '',
  integrantes: [],
  puntosAsignados: []
});

// --------------------------------------------------
// PDF
// --------------------------------------------------

const pdfPreviewUrl = ref('');
const nombrePDF = ref('');

// --------------------------------------------------
// UTILIDADES
// --------------------------------------------------

function agregarMesaInicial() {
  formVotacion.value.mesasIniciales.push({
    nombre: '',
    descripcion: ''
  });
}

function puntoEstaAsignado(idPunto) {
  if (!idPunto) return false;

  return mesas.value.some(mesa =>
    (mesa.puntosAsignados || []).some(
      id => obtenerId(id) === obtenerId(idPunto)
    )
  );
}

function eliminarMesaInicial(index) {
  formVotacion.value.mesasIniciales.splice(index, 1);
}

const materialesFiltrados = computed(() => {
  const busqueda = (busquedaMaterial.value || '').trim().toLowerCase();

  if (!busqueda) return materiales.value;

  return materiales.value.filter(material =>
    (material.titulo || '').toLowerCase().includes(busqueda)
  );
});

async function cargarInstituciones() {
  cargandoInstituciones.value = true;

  try {
    const { data } = await api.get('/usuarios/instituciones');

    instituciones.value = normalizarLista(
      data,
      'instituciones'
    );
  } catch (err) {
    mostrarError(
      mensajeError(err, 'No se pudieron cargar las instituciones.')
    );
  } finally {
    cargandoInstituciones.value = false;
  }
}

function normalizarLista(data, propiedad) {
  if (Array.isArray(data)) return data;

  if (Array.isArray(data?.[propiedad])) {
    return data[propiedad];
  }

  return [];
}

function obtenerId(valor) {
  if (!valor) return null;

  if (typeof valor === 'string') {
    return valor;
  }

  return valor._id?.toString() || valor.id?.toString() || null;
}

function textoSeguro(valor) {
  return typeof valor === 'string' ? valor : '';
}

function mensajeError(err, alternativa = 'Ocurrió un error.') {
  return (
    err?.response?.data?.mensaje ||
    err?.response?.data?.error ||
    err?.message ||
    alternativa
  );
}

function mostrarMensaje(texto) {
  mensaje.value = texto;
  error.value = '';
}

function mostrarError(texto) {
  error.value = texto;
  mensaje.value = '';
}

function fechaLocalMasHoras(horas) {
  const fecha = new Date();
  fecha.setHours(fecha.getHours() + horas);

  const zona = fecha.getTimezoneOffset() * 60000;

  return new Date(fecha.getTime() - zona)
    .toISOString()
    .slice(0, 16);
}

function convertirFechaInput(fecha) {
  if (!fecha) return '';

  const valor = new Date(fecha);

  if (Number.isNaN(valor.getTime())) return '';

  const zona = valor.getTimezoneOffset() * 60000;

  return new Date(valor.getTime() - zona)
    .toISOString()
    .slice(0, 16);
}

function formatearFecha(fecha) {
  if (!fecha) return 'Sin fecha';

  return new Date(fecha).toLocaleString('es-UY', {
    dateStyle: 'short',
    timeStyle: 'short'
  });
}

function nombreIntegrante(integrante) {
  if (!integrante) return '';

  if (typeof integrante === 'string') {
    const docente = docentes.value.find(
      item => item._id === integrante
    );

    return docente
      ? `${docente.nombre} ${docente.apellido}`
      : integrante;
  }

  return `${integrante.nombre || ''} ${integrante.apellido || ''}`.trim();
}

function textoPunto(id) {
  const punto = votacionActual.value?.puntos?.find(
    item => item._id === obtenerId(id)
  );

  return punto?.texto || 'Punto no encontrado';
}

function colorEstado(estado) {
  const colores = {
    preparacion: 'blue-grey',
    trabajo_mesas: 'orange',
    votacion: 'positive',
    finalizada: 'grey'
  };

  return colores[estado] || 'grey';
}

function textoEstado(estado) {
  const textos = {
    preparacion: 'Preparación',
    trabajo_mesas: 'Trabajo de mesas',
    votacion: 'Votación',
    finalizada: 'Finalizada'
  };

  return textos[estado] || estado;
}

// --------------------------------------------------
// PUNTOS SIN ASIGNAR
// --------------------------------------------------

const puntosSinAsignar = computed(() => {
  if (!votacionActual.value?.puntos) return [];

  const asignados = mesas.value.flatMap(mesa =>
    (mesa.puntosAsignados || []).map(obtenerId)
  );

  return votacionActual.value.puntos.filter(
    punto => !asignados.includes(obtenerId(punto))
  );
});

// --------------------------------------------------
// OPCIONES DE PUNTOS PARA LA MESA
// --------------------------------------------------

const puntosDisponiblesParaMesa = computed(() => {
  if (!votacionActual.value?.puntos) return [];

  const asignadosPorOtrasMesas = mesas.value
    .filter(mesa => mesa._id !== mesaEditandoId.value)
    .flatMap(mesa =>
      (mesa.puntosAsignados || []).map(obtenerId)
    );

  return votacionActual.value.puntos.filter(
    punto => !asignadosPorOtrasMesas.includes(obtenerId(punto))
  );
});

// --------------------------------------------------
// CARGA INICIAL
// --------------------------------------------------

onMounted(async () => {
  await cargarDatosIniciales();
});

onBeforeUnmount(() => {
  limpiarPDF();
});

async function cargarDatosIniciales() {
  cargandoInicial.value = true;

  try {
    await Promise.all([
      cargarVotaciones(),
      cargarMateriales(),
      cargarInstituciones()
    ]);
  } catch (err) {
    mostrarError(mensajeError(err, 'No se pudieron cargar los datos.'));
  } finally {
    cargandoInicial.value = false;
  }
}

// --------------------------------------------------
// CARGAR VOTACIONES
// --------------------------------------------------

async function cargarVotaciones() {
  cargandoVotaciones.value = true;

  try {
    const { data } = await api.get('/votaciones');

    votaciones.value = normalizarLista(data, 'votaciones');

    if (
      votacionSeleccionadaId.value &&
      !votaciones.value.some(
        item => item._id === votacionSeleccionadaId.value
      )
    ) {
      votacionSeleccionadaId.value = null;
      votacionActual.value = null;
      mesas.value = [];
    }
  } catch (err) {
    mostrarError(mensajeError(err, 'No se pudieron cargar las votaciones.'));
  } finally {
    cargandoVotaciones.value = false;
  }
}

// --------------------------------------------------
// CARGAR MATERIALES
// --------------------------------------------------

async function cargarMateriales() {
  try {
    const { data } = await api.get('/materiales', {
      params: {
        pagina: 1,
        limite: 100
      }
    });

    materiales.value = normalizarLista(data, 'materiales')
      .filter(material => material.activo !== false);
  } catch (err) {
    mostrarError(mensajeError(err, 'No se pudieron cargar los materiales.'));
  }
}

// --------------------------------------------------
// CARGAR DOCENTES
// --------------------------------------------------

async function cargarDocentes(institucion) {
  docentes.value = [];

  if (!institucion) return;

  cargandoDocentes.value = true;

  try {
    const { data } = await api.get('/usuarios', {
      params: {
        rol: 'docente',
        estado: 'activo',
        institucion,
        pagina: 1,
        limite: 100
      }
    });

    docentes.value = normalizarLista(data, 'usuarios');

  } catch (err) {
    mostrarError(
      mensajeError(err, 'No se pudieron cargar los docentes de la institución.')
    );
  } finally {
    cargandoDocentes.value = false;
  }
}

// --------------------------------------------------
// SELECCIONAR VOTACIÓN
// --------------------------------------------------

async function seleccionarVotacion(id) {
  error.value = '';
  mensaje.value = '';

  votacionActual.value = null;
  mesas.value = [];

  if (!id) return;

  await cargarDetalleVotacion(id);
}

async function cargarDetalleVotacion(id) {
  cargandoMesas.value = true;

  try {
    const [respuestaVotacion, respuestaMesas] = await Promise.all([
      api.get(`/votaciones/${id}`),
      api.get(`/mesas/votacion/${id}`)
    ]);

    votacionActual.value = respuestaVotacion.data.votacion;

    mesas.value = normalizarLista(
      respuestaMesas.data,
      'mesas'
    );

    // Cargar los docentes activos de la institución
    // correspondiente a esta votación.
    await cargarDocentes(
      votacionActual.value.institucion
    );

  } catch (err) {
    mostrarError(
      mensajeError(err, 'No se pudo cargar la información de la votación.')
    );

    votacionActual.value = null;
    mesas.value = [];
    docentes.value = [];

  } finally {
    cargandoMesas.value = false;
  }
}

async function actualizarDetalle() {
  if (!votacionSeleccionadaId.value) return;

  await Promise.all([
    cargarDetalleVotacion(votacionSeleccionadaId.value),
    cargarVotaciones()
  ]);
}

// --------------------------------------------------
// CREAR VOTACIÓN
// --------------------------------------------------

function abrirNuevaVotacion() {
  modoEdicionVotacion.value = false;
  formVotacion.value = formVotacionInicial();
  dialogVotacion.value = true;
}

// --------------------------------------------------
// EDITAR VOTACIÓN
// --------------------------------------------------

async function abrirEditarVotacion() {
  if (!votacionActual.value) return;

  modoEdicionVotacion.value = true;

  formVotacion.value = {
    titulo: votacionActual.value.titulo || '',
    descripcion: votacionActual.value.descripcion || '',
    categoria: votacionActual.value.categoria || 'General',
    materiales: [],
    institucion: votacionActual.value.institucion || '',
    puntos: (votacionActual.value.puntos || []).map(punto => ({
      _id: punto._id,
      texto: punto.texto || '',
      descripcion: punto.descripcion || ''
    })),
    fechaInicio: convertirFechaInput(
      votacionActual.value.fechaInicio
    ),
    fechaFin: convertirFechaInput(
      votacionActual.value.fechaFin
    )
  };

  dialogVotacion.value = true;

  await cargarDocentes(votacionActual.value.institucion);
}

function agregarPunto() {
  formVotacion.value.puntos.push({
    texto: '',
    descripcion: ''
  });
}

function eliminarPunto(index) {
  formVotacion.value.puntos.splice(index, 1);
}

// --------------------------------------------------
// GUARDAR VOTACIÓN
// --------------------------------------------------

async function guardarVotacion() {
  error.value = '';
  mensaje.value = '';

  const form = formVotacion.value;

  if (!textoSeguro(form.titulo).trim()) {
    mostrarError('El título de la votación es obligatorio.');
    return;
  }

  if (!form.institucion) {
    mostrarError('Seleccioná una institución.');
    return;
  }

  if (!form.materiales?.length) {
    mostrarError('Seleccioná al menos un material relacionado.');
    return;
  }

  if (!form.puntos?.length) {
    mostrarError('La votación debe tener al menos un punto a tratar.');
    return;
  }

  if (form.puntos.some(punto => !textoSeguro(punto.texto).trim())) {
    mostrarError('Todos los puntos deben tener un texto.');
    return;
  }

  if (
    (form.mesasIniciales || []).some(
      mesa => !textoSeguro(mesa.nombre).trim()
    )
  ) {
    mostrarError('Todas las mesas iniciales deben tener un nombre.');
    return;
  }

  const nombresMesas = (form.mesasIniciales || []).map(
    mesa => textoSeguro(mesa.nombre).trim().toLowerCase()
  );

  if (new Set(nombresMesas).size !== nombresMesas.length) {
    mostrarError('No puede haber dos mesas con el mismo nombre.');
    return;
  }

  const inicio = new Date(form.fechaInicio);
  const fin = new Date(form.fechaFin);

  if (
    !form.fechaInicio ||
    !form.fechaFin ||
    Number.isNaN(inicio.getTime()) ||
    Number.isNaN(fin.getTime()) ||
    fin <= inicio
  ) {
    mostrarError('Las fechas de la votación no son válidas.');
    return;
  }

  const datos = {
    titulo: textoSeguro(form.titulo).trim(),
    descripcion: textoSeguro(form.descripcion).trim(),
    categoria: textoSeguro(form.categoria).trim() || 'General',
    institucion: form.institucion,
    materiales: form.materiales,
    puntos: form.puntos.map(punto => ({
      ...(punto._id ? { _id: punto._id } : {}),
      texto: textoSeguro(punto.texto).trim(),
      descripcion: textoSeguro(punto.descripcion).trim()
    })),
    fechaInicio: inicio.toISOString(),
    fechaFin: fin.toISOString()
  };

  guardandoVotacion.value = true;

  try {
    if (modoEdicionVotacion.value) {
      await api.put(
        `/votaciones/${votacionSeleccionadaId.value}`,
        datos
      );

      mostrarMensaje(
        votacionActual.value.estado === 'trabajo_mesas'
          ? 'Puntos agregados correctamente.'
          : 'Votación actualizada correctamente.'
      );

      dialogVotacion.value = false;
      await actualizarDetalle();

      return;
    }

    const { data } = await api.post('/votaciones', datos);

    const nuevaVotacion = data.votacion;

    if (!nuevaVotacion?._id) {
      throw new Error('La votación se creó, pero no se recibió su identificador.');
    }

    // Crear las mesas iniciales.
    for (const mesa of form.mesasIniciales || []) {
      await api.post(
        `/mesas/votacion/${nuevaVotacion._id}`,
        {
          nombre: textoSeguro(mesa.nombre).trim(),
          descripcion: textoSeguro(mesa.descripcion).trim(),
          integrantes: [],
          puntosAsignados: []
        }
      );
    }

    mostrarMensaje(
      form.mesasIniciales.length
        ? 'Votación y mesas iniciales creadas correctamente.'
        : 'Votación creada correctamente.'
    );

    dialogVotacion.value = false;

    await cargarVotaciones();

    votacionSeleccionadaId.value = nuevaVotacion._id;

    await cargarDetalleVotacion(nuevaVotacion._id);

  } catch (err) {
    mostrarError(
      mensajeError(
        err,
        'No se pudo completar la operación.'
      )
    );
  } finally {
    guardandoVotacion.value = false;
  }
}

// --------------------------------------------------
// CAMBIAR ETAPA DE VOTACIÓN
// --------------------------------------------------

async function cambiarEstado(accion) {
  if (!votacionActual.value) return;

  const confirmaciones = {
    'iniciar-mesas':
      '¿Querés iniciar el trabajo de mesas?',

    'iniciar-votacion':
      '¿Querés habilitar la votación para los docentes?',

    finalizar:
      '¿Querés finalizar esta votación? Una vez finalizada, no se podrán registrar más votos.'
  };

  if (!window.confirm(confirmaciones[accion])) return;

  procesandoEstado.value = true;
  error.value = '';
  mensaje.value = '';

  try {
    await api.patch(
      `/votaciones/${votacionSeleccionadaId.value}/${accion}`
    );

    mostrarMensaje('La etapa de la votación se actualizó correctamente.');

    await actualizarDetalle();

  } catch (err) {
    mostrarError(
      mensajeError(err, 'No se pudo cambiar la etapa de la votación.')
    );
  } finally {
    procesandoEstado.value = false;
  }
}

// --------------------------------------------------
// CREAR MESA
// --------------------------------------------------

function abrirNuevaMesa() {
  mesaEditandoId.value = null;

  formMesa.value = {
    nombre: '',
    descripcion: '',
    integrantes: [],
    puntosAsignados: []
  };

  dialogMesa.value = true;
}

// --------------------------------------------------
// EDITAR MESA
// --------------------------------------------------

function abrirEditarMesa(mesa) {
  mesaEditandoId.value = mesa._id;

  formMesa.value = {
    nombre: mesa.nombre || '',
    descripcion: mesa.descripcion || '',

    integrantes: (mesa.integrantes || [])
      .map(obtenerId)
      .filter(Boolean),

    puntosAsignados: (mesa.puntosAsignados || [])
      .map(obtenerId)
      .filter(Boolean)
  };

  dialogMesa.value = true;
}

// --------------------------------------------------
// GUARDAR MESA
// --------------------------------------------------

async function guardarMesa() {
  error.value = '';
  mensaje.value = '';

  const form = formMesa.value;

  if (!textoSeguro(form.nombre).trim()) {
    mostrarError('El nombre de la mesa es obligatorio.');
    return;
  }

  guardandoMesa.value = true;

  try {
    const datos = {
      nombre: textoSeguro(form.nombre).trim(),
      descripcion: textoSeguro(form.descripcion).trim(),
      integrantes: form.integrantes || [],
      puntosAsignados: form.puntosAsignados || []
    };

    if (mesaEditandoId.value) {
      await api.put(
        `/mesas/${mesaEditandoId.value}`,
        datos
      );

      mostrarMensaje('Mesa actualizada correctamente.');
    } else {
      const { data } = await api.post(
        `/mesas/votacion/${votacionSeleccionadaId.value}`,
        {
          nombre: datos.nombre,
          descripcion: datos.descripcion
        }
      );

      const nuevaMesa = data.mesa;

      if (datos.integrantes.length || datos.puntosAsignados.length) {
        await api.put(`/mesas/${nuevaMesa._id}`, {
          integrantes: datos.integrantes,
          puntosAsignados: datos.puntosAsignados
        });
      }

      mostrarMensaje('Mesa creada correctamente.');
    }

    dialogMesa.value = false;
    await actualizarDetalle();

  } catch (err) {
    mostrarError(
      mensajeError(err, 'No se pudo guardar la mesa.')
    );
  } finally {
    guardandoMesa.value = false;
  }
}

// --------------------------------------------------
// ELIMINAR MESA
// --------------------------------------------------

async function eliminarMesa(mesa) {
  const confirmar = window.confirm(
    `¿Querés eliminar la mesa "${mesa.nombre}"? Esta acción también eliminará su documento PDF.`
  );

  if (!confirmar) return;

  procesandoMesaId.value = mesa._id;

  try {
    await api.delete(`/mesas/${mesa._id}`);

    mostrarMensaje('Mesa eliminada correctamente.');

    await actualizarDetalle();

  } catch (err) {
    mostrarError(
      mensajeError(err, 'No se pudo eliminar la mesa.')
    );
  } finally {
    procesandoMesaId.value = null;
  }
}

// --------------------------------------------------
// HABILITAR CORRECCIÓN
// --------------------------------------------------

async function habilitarCorreccion(mesa) {
  const confirmar = window.confirm(
    `¿Querés habilitar una corrección del PDF de "${mesa.nombre}"? El próximo documento reemplazará al anterior.`
  );

  if (!confirmar) return;

  procesandoMesaId.value = mesa._id;

  try {
    await api.patch(
      `/mesas/${mesa._id}/habilitar-correccion`
    );

    mostrarMensaje(
      'Corrección habilitada. La mesa podrá entregar un nuevo PDF.'
    );

    await actualizarDetalle();

  } catch (err) {
    mostrarError(
      mensajeError(err, 'No se pudo habilitar la corrección.')
    );
  } finally {
    procesandoMesaId.value = null;
  }
}

// --------------------------------------------------
// DESCARGAR PDF
// --------------------------------------------------

async function descargarPDF(mesa) {
  descargandoMesaId.value = mesa._id;

  try {
    const respuesta = await api.get(
      `/mesas/${mesa._id}/documento`,
      {
        responseType: 'blob'
      }
    );

    const blob = new Blob(
      [respuesta.data],
      { type: 'application/pdf' }
    );

    const url = window.URL.createObjectURL(blob);

    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download =
      mesa.documentoPDF?.nombreOriginal || `${mesa.nombre}.pdf`;

    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();

    window.URL.revokeObjectURL(url);

  } catch (err) {
    mostrarError(
      mensajeError(err, 'No se pudo descargar el documento PDF.')
    );
  } finally {
    descargandoMesaId.value = null;
  }
}

// --------------------------------------------------
// VISUALIZAR PDF
// --------------------------------------------------

async function visualizarPDF(mesa) {
  try {
    const respuesta = await api.get(
      `/mesas/${mesa._id}/documento`,
      {
        responseType: 'blob'
      }
    );

    limpiarPDF();

    const blob = new Blob(
      [respuesta.data],
      { type: 'application/pdf' }
    );

    pdfPreviewUrl.value = window.URL.createObjectURL(blob);

    nombrePDF.value =
      mesa.documentoPDF?.nombreOriginal || mesa.nombre;

    dialogPDF.value = true;

  } catch (err) {
    mostrarError(
      mensajeError(err, 'No se pudo abrir el documento PDF.')
    );
  }
}

function limpiarPDF() {
  if (pdfPreviewUrl.value) {
    window.URL.revokeObjectURL(pdfPreviewUrl.value);
    pdfPreviewUrl.value = '';
  }

  nombrePDF.value = '';
}
</script>

<style scoped>
.page-container {
  max-width: 1200px;
  margin: 0 auto;
}

.mesa-card {
  border-radius: 12px;
}

.form-container {
  max-width: 850px;
  margin: 0 auto;
}
</style>
