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

        <q-btn v-if="puedeCrearVotaciones" color="primary" icon="add" label="Nueva votación" unelevated
          @click="abrirNuevaVotacion" />
      </div>

      <!-- CARGANDO -->
      <template v-if="puedeAdministrarVotaciones">
        <div v-if="cargandoInicial" class="q-pa-xl text-center">
          <q-spinner color="primary" size="40px" />
          <div class="text-grey-7 q-mt-md">
            Cargando información...
          </div>
        </div>

        <template v-else>

          <!-- FILTROS Y SELECTOR DE VOTACIÓN -->
          <q-card flat bordered class="q-mb-lg">
            <q-card-section>

              <div class="row items-center justify-between q-mb-md">
                <div class="text-h6">
                  Seleccionar votación
                </div>

                <q-btn flat round icon="refresh" color="primary" :loading="cargandoVotaciones"
                  @click="cargarVotaciones">
                  <q-tooltip>Actualizar listado</q-tooltip>
                </q-btn>
              </div>

              <!-- FILTROS INDEPENDIENTES -->
              <div class="row q-col-gutter-md q-mb-md">

                <!-- BUSCAR POR NOMBRE -->
                <div class="col-12 col-md-4">
                  <q-input v-model="busquedaVotacion" outlined dense clearable label="Buscar por nombre"
                    placeholder="Escribí el nombre...">
                    <template #prepend>
                      <q-icon name="search" />
                    </template>
                  </q-input>
                </div>

                <!-- FILTRAR POR INSTITUCIÓN -->
                <div class="col-12 col-md-4">
                  <q-select v-model="filtroInstitucion" :options="opcionesInstitucionFiltro" emit-value map-options
                    outlined dense clearable label="Institución">
                    <template #prepend>
                      <q-icon name="account_balance" />
                    </template>
                  </q-select>
                </div>

                <!-- FILTRAR POR ESTADO -->
                <div class="col-12 col-md-4">
                  <q-select v-model="filtroEstado" :options="[
                    { label: 'Todos los estados', value: '' },
                    ...opcionesEstado
                  ]" emit-value map-options outlined dense clearable label="Estado">
                    <template #prepend>
                      <q-icon name="filter_list" />
                    </template>
                  </q-select>
                </div>

              </div>

              <!-- LIMPIAR FILTROS -->
              <div class="row justify-end q-mb-md">
                <q-btn flat dense color="primary" icon="restart_alt" label="Limpiar filtros" @click="
                  busquedaVotacion = '';
                filtroInstitucion = '';
                filtroEstado = '';
                " />
              </div>

              <q-separator class="q-mb-md" />

              <!-- SELECTOR DE VOTACIÓN -->
              <div class="text-subtitle2 q-mb-sm">
                Votación seleccionada
              </div>

              <div v-if="!votaciones.length" class="text-grey-7">
                No hay votaciones disponibles para editar.
              </div>

              <div v-else>
                <q-btn outline color="primary" class="full-width" align="between" no-caps
                  :label="votacionSeleccionada?.titulo || 'Seleccionar votación'" icon-right="arrow_drop_down"
                  :disable="!votacionesFiltradas.length">
                  <q-menu v-model="menuVotacionesAbierto" anchor="bottom left" self="top left" fit>
                    <div class="q-pa-md" style="min-width: 320px; max-width: 90vw;">

                      <q-list v-if="votacionesFiltradas.length" separator style="max-height: 350px; overflow-y: auto;">
                        <q-item v-for="votacion in votacionesFiltradas" :key="votacion._id" clickable v-ripple
                          :active="votacionSeleccionadaId === votacion._id" active-class="bg-blue-1 text-primary"
                          @click="
                            seleccionarVotacion(votacion._id);
                          menuVotacionesAbierto = false;
                          ">
                          <q-item-section>
                            <q-item-label class="text-weight-medium">
                              {{ votacion.titulo }}
                            </q-item-label>

                            <q-item-label caption>
                              {{ votacion.institucion || 'Sin institución' }}
                            </q-item-label>

                            <q-item-label caption>
                              {{ textoEstado(votacion.estado) }}
                            </q-item-label>
                          </q-item-section>

                          <q-item-section side>
                            <q-chip :color="colorEstado(votacion.estado)" text-color="white" size="sm">
                              {{ textoEstado(votacion.estado) }}
                            </q-chip>
                          </q-item-section>
                        </q-item>
                      </q-list>

                      <div v-else class="text-grey-7 text-center q-pa-md">
                        No se encontraron votaciones con esos filtros.
                      </div>

                    </div>
                  </q-menu>
                </q-btn>

                <div class="text-caption text-grey-7 q-mt-sm">
                  {{ votacionesFiltradas.length }}
                  {{ votacionesFiltradas.length === 1
                    ? 'votación encontrada'
                    : 'votaciones encontradas'
                  }}
                </div>
              </div>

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

                <div class="text-subtitle1 text-weight-medium q-mb-sm">
                  Fecha de inicio
                </div>

                <div class="q-mt-md">
                  <div class="text-caption text-grey-7">
                    Fecha de inicio
                  </div>

                  <div class="text-body1">
                    {{ formatearFecha(votacionActual.fechaInicio) }}
                  </div>
                </div>

                <div class="row q-gutter-sm q-mt-md">
                  <q-btn v-if="votacionActual.estado === 'preparacion'" color="primary" icon="edit"
                    label="Editar información" unelevated @click="abrirEditarVotacion" />

                  <q-btn v-if="votacionActual.estado === 'preparacion'" color="secondary" icon="groups"
                    label="Iniciar trabajo de mesas" unelevated :loading="procesandoEstado"
                    @click="cambiarEstado('iniciar-mesas')" />

                  <q-btn v-if="votacionActual.estado === 'trabajo_mesas'" color="primary" icon="how_to_vote"
                    label="Iniciar votación" unelevated :loading="procesandoEstado"
                    @click="cambiarEstado('iniciar-votacion')" />

                  <q-btn v-if="votacionActual.estado === 'votacion'" color="negative" icon="lock"
                    label="Finalizar votación" unelevated :loading="procesandoEstado"
                    @click="cambiarEstado('finalizar')" />


                  <!-- VOLVER A PREPARACIÓN -->
                  <q-btn v-if="votacionActual.estado === 'trabajo_mesas'" color="orange" icon="undo"
                    label="Volver a preparación" unelevated :loading="revirtiendoVotacion"
                    @click="revertirPreparacion" />

                  <!-- ELIMINAR VOTACIÓN -->
                  <q-btn v-if="votacionActual.estado === 'preparacion'" color="negative" icon="delete"
                    label="Eliminar votación" unelevated :loading="eliminandoVotacion" @click="eliminarVotacion" />

                </div>

                <q-banner v-if="votacionActual.estado === 'preparacion'" rounded class="bg-blue-1 text-blue-10 q-mt-md">
                  En esta etapa podés editar la votación, crear mesas y
                  distribuir los puntos a tratar.
                </q-banner>

                <q-banner v-if="votacionActual.estado === 'trabajo_mesas'" rounded
                  class="bg-blue-1 text-blue-10 q-mt-md">
                  Las mesas pueden trabajar y entregar sus documentos PDF.
                  Los documentos entregados quedan bloqueados hasta que
                  habilites una corrección.
                </q-banner>

                <q-banner v-if="votacionActual.estado === 'votacion'" rounded
                  class="bg-orange-1 text-orange-10 q-mt-md">
                  La votación está habilitada. Ya no se pueden modificar
                  las mesas ni sus documentos.
                </q-banner>

                <q-banner v-if="votacionActual.estado === 'finalizada'" rounded class="bg-grey-2 text-grey-9 q-mt-md">
                  Esta votación está finalizada. No se pueden realizar
                  más modificaciones.
                </q-banner>

                <q-card v-if="votacionActual?.estado === 'finalizada' && resultados" flat bordered class="q-mt-md">
                  <q-card-section>
                    <div class="text-h6">
                      Resultados finales
                    </div>

                    <div class="text-caption text-grey-7">
                      {{ resultados.votacion }}
                    </div>
                  </q-card-section>

                  <q-separator />

                  <q-card-section>
                    <div class="text-subtitle1 q-mb-md">
                      Participación
                    </div>

                    <div class="row q-col-gutter-md">
                      <div class="col-6 col-md-3">
                        <div class="text-caption text-grey-7">
                          Docentes habilitados
                        </div>
                        <div class="text-h5">
                          {{ resultados.totalDocentesHabilitados }}
                        </div>
                      </div>

                      <div class="col-6 col-md-3">
                        <div class="text-caption text-grey-7">
                          Participaron
                        </div>
                        <div class="text-h5">
                          {{ resultados.totalCompletaron }}
                        </div>
                      </div>

                      <div class="col-6 col-md-3">
                        <div class="text-caption text-grey-7">
                          No participaron
                        </div>
                        <div class="text-h5">
                          {{ totalNoParticiparon }}
                        </div>
                      </div>

                      <div class="col-6 col-md-3">
                        <div class="text-caption text-grey-7">
                          Participación
                        </div>
                        <div class="text-h5">
                          {{ porcentajeParticipacion.toFixed(2).replace('.', ',') }}%
                        </div>
                      </div>
                    </div>

                    <q-linear-progress class="q-mt-md" rounded size="12px" :value="porcentajeParticipacion / 100"
                      color="primary" track-color="grey-3" />
                  </q-card-section>

                  <q-separator />



                  <q-card-section>
                    <div class="row items-center q-mb-md">
                      <q-icon name="bar_chart" size="20px" class="q-mr-xs" />

                      <div class="text-subtitle1 text-weight-bold text-atd">
                        Distribución de votos
                      </div>
                    </div>

                    <div class="text-caption text-grey-7 q-mb-md">
                      Total de votos emitidos: {{ resultados.totalVotosEmitidos }}
                    </div>

                    <div v-for="punto in resultados.resultados" :key="punto.puntoId" class="q-mb-xl">
                      <div class="text-subtitle2 text-weight-bold text-atd q-mb-md">
                        {{ punto.texto }}
                      </div>

                      <div class="text-caption text-grey-7 q-mb-md">
                        {{ punto.totalVotosEmitidos }} votos registrados
                        · {{ punto.porcentajeParticipacion }}% de participación
                      </div>

                      <div v-for="opcion in punto.opciones" :key="opcion.opcionId" class="q-mb-md">
                        <div class="row items-center justify-between q-mb-xs">
                          <div class="row items-center">
                            <q-icon :name="
              opcion.opcionId === 'favor'
                                ? 'thumb_up'
                                : opcion.opcionId === 'contra'
                                  ? 'thumb_down'
                                  : 'remove_circle_outline'
                              " :color="
              opcion.opcionId === 'favor'
                                  ? 'positive'
                                  : opcion.opcionId === 'contra'
                                    ? 'negative'
                                    : 'grey-6'
                                " size="18px" class="q-mr-xs" />

                            <span class="text-weight-medium">
                              {{ opcion.texto }}
                            </span>
                          </div>

                          <div>
                            <strong>{{ opcion.cantidadVotos }}</strong>

                            <span class="text-grey-7">
                              ({{ opcion.porcentaje }}%)
                            </span>
                          </div>
                        </div>

                        <q-linear-progress :value="opcion.porcentaje / 100" :color="
          opcion.opcionId === 'favor'
                            ? 'positive'
                            : opcion.opcionId === 'contra'
                              ? 'negative'
                              : 'grey-6'
                          " track-color="grey-3" rounded size="8px" />
                      </div>
                    </div>
                  </q-card-section>


                </q-card>


                <!-- DOCENTES PENDIENTES DE VOTAR -->
                <template v-if="puedeVerDocentesPendientes">
                  <q-separator />

                  <q-card-section>
                    <div class="row items-center justify-between q-mb-md">
                      <div class="text-subtitle1 text-weight-bold">
                        <q-icon name="person_search" size="20px" class="q-mr-xs" />
                        Docentes pendientes de votar
                      </div>

                      <q-badge color="orange-8" :label="docentesPendientes.length" />
                    </div>

                    <div v-if="docentesPendientes.length" class="column q-gutter-sm">
                      <q-expansion-item v-for="docente in docentesPendientes" :key="docente.docenteId" expand-separator
                        icon="person" :label="docente.nombre" :caption="`Cédula: ${docente.cedula || 'No disponible'}`"
                        header-class="text-weight-medium">
                        <div class="q-pa-md bg-grey-1">
                          <div class="text-caption text-grey-7 q-mb-sm">
                            Puntos pendientes de votar
                          </div>

                          <q-list dense separator>
                            <q-item v-for="punto in docente.puntosPendientes" :key="punto.puntoId">
                              <q-item-section avatar>
                                <q-icon name="pending_actions" color="orange-8" />
                              </q-item-section>

                              <q-item-section>
                                <q-item-label>
                                  {{ punto.texto }}
                                </q-item-label>
                              </q-item-section>
                            </q-item>
                          </q-list>
                        </div>
                      </q-expansion-item>
                    </div>

                    <div v-else class="q-pa-md bg-green-1 rounded-borders text-positive">
                      <q-icon name="verified" size="20px" class="q-mr-xs" />
                      Todos los docentes completaron su participación.
                    </div>
                  </q-card-section>
                </template>


                <div v-if="votacionActual?.estado === 'finalizada' && cargandoResultados" class="q-pa-md text-center">
                  <q-spinner color="primary" size="32px" />
                  <div class="text-caption q-mt-sm">
                    Cargando resultados...
                  </div>
                </div>

              </q-card-section>
            </q-card>



            <!-- PUNTOS DE LA VOTACIÓN -->
            <q-card flat bordered class="q-mb-lg">
              <q-card-section>
                <div class="row items-center justify-between q-mb-md">
                  <div class="text-h6">
                    Puntos a tratar
                  </div>

                  <q-btn v-if="['preparacion', 'trabajo_mesas'].includes(votacionActual.estado)" color="primary"
                    icon="edit" label="Editar Puntos" @click="abrirEditarPuntos" />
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

                  <q-btn v-if="votacionActual.estado === 'preparacion'" color="primary" icon="edit" label="Crear Mesa"
                    unelevated @click="abrirEditarMesas" />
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
                        <q-chip v-for="integrante in mesa.integrantes" :key="integrante._id || integrante"
                          color="blue-1" text-color="primary" icon="person">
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

            <!-- ARCHIVOS ADJUNTOS -->
            <q-card flat bordered class="q-mb-lg">
              <q-card-section>
                <div class="text-h6 q-mb-md">
                  Archivos relacionados
                </div>

                <div v-if="!votacionActual.materiales?.length" class="text-grey-7">
                  No hay archivos adjuntos.
                </div>

                <q-list v-else separator>
                  <q-item v-for="material in votacionActual.materiales" :key="material._id">
                    <q-item-section avatar>
                      <q-icon :name="material.tipoArchivo === 'PDF'
                        ? 'picture_as_pdf'
                        : material.tipoArchivo === 'Imagen'
                          ? 'image'
                          : 'description'" color="primary" size="28px" />
                    </q-item-section>

                    <q-item-section>
                      <q-item-label>
                        {{ material.nombreOriginal }}
                      </q-item-label>

                      <q-item-label caption>
                        {{ material.tipoArchivo }} ·
                        {{ (material.tamano / 1024 / 1024).toFixed(2) }} MB
                      </q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <div class="row q-gutter-xs">
                        <q-btn v-if="['PDF', 'Imagen'].includes(material.tipoArchivo)" flat round dense color="primary"
                          icon="visibility" :loading="cargandoMaterialId === material._id"
                          @click="visualizarMaterial(material)">
                          <q-tooltip>Visualizar</q-tooltip>
                        </q-btn>

                        <q-btn flat round dense color="primary" icon="download"
                          :loading="descargandoMaterialId === material._id" @click="descargarMaterial(material)">
                          <q-tooltip>Descargar</q-tooltip>
                        </q-btn>
                      </div>
                    </q-item-section>
                  </q-item>
                </q-list>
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
      </template>

      <div v-else class="q-pa-md">
        <div v-if="cargandoInicial" class="q-pa-xl text-center">
          <q-spinner color="primary" size="40px" />
          <div class="text-grey-7 q-mt-md">
            Cargando instituciones habilitadas...
          </div>
        </div>

        <q-banner v-else rounded class="bg-orange-1 text-orange-10">
          No pertenecés a ninguna Mesa Permanente habilitada para administrar
          votaciones.

          Si considerás que esto es un error, comunicate con un administrador.
        </q-banner>
      </div>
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

            <q-input v-model="formVotacion.titulo" outlined label="Título" maxlength="200" counter class="q-mb-md"
              :disable="
    modoEdicionVotacion &&
                votacionActual?.estado === 'trabajo_mesas'
                " />

            <q-input v-model="formVotacion.descripcion" outlined type="textarea" autogrow label="Descripción"
              maxlength="3000" counter class="q-mb-md" :disable="
    modoEdicionVotacion &&
                votacionActual?.estado === 'trabajo_mesas'
                " />

            <q-select v-model="formVotacion.institucion" :options="instituciones" outlined emit-value map-options
              label="Institución" :loading="cargandoInstituciones"
              :disable="modoEdicionVotacion && votacionActual?.estado !== 'preparacion'" class="q-mb-md"
              @update:model-value="cargarDocentes" />

            <!-- MATERIALES -->
            <!-- ARCHIVOS ADJUNTOS -->
            <div v-if="!modoEdicionVotacion || votacionActual?.estado === 'preparacion'" class="q-mb-lg">
              <div class="text-subtitle1 text-weight-medium q-mb-sm">
                Archivos relacionados
              </div>

              <div class="text-caption text-grey-7 q-mb-md">
                Adjuntá documentos propios de esta votación. Podés seleccionar
                varios archivos en una misma carga.
              </div>

              <!-- ARCHIVOS YA GUARDADOS -->
              <div v-if="modoEdicionVotacion && formVotacion.materialesConservar.length" class="q-mb-md">
                <div class="text-subtitle2 q-mb-sm">
                  Archivos actuales
                </div>

                <q-list bordered separator class="rounded-borders">
                  <q-item v-for="material in materialesConservarActuales" :key="material._id">
                    <q-item-section avatar>
                      <q-icon :name="material.tipoArchivo === 'PDF'
                        ? 'picture_as_pdf'
                        : material.tipoArchivo === 'Imagen'
                          ? 'image'
                          : 'description'" color="primary" size="28px" />
                    </q-item-section>

                    <q-item-section>
                      <q-item-label>
                        {{ material.nombreOriginal }}
                      </q-item-label>

                      <q-item-label caption>
                        {{ material.tipoArchivo }} ·
                        {{ (material.tamano / 1024 / 1024).toFixed(2) }} MB
                      </q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <q-btn flat round dense color="negative" icon="delete"
                        @click="quitarMaterialExistente(material._id)">
                        <q-tooltip>Quitar archivo</q-tooltip>
                      </q-btn>
                    </q-item-section>
                  </q-item>
                </q-list>
              </div>

              <!-- NUEVOS ARCHIVOS -->
              <q-file v-model="formVotacion.archivosNuevos" outlined multiple clearable use-chips bottom-slots
                label="Seleccionar archivos" accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.webp"
                max-file-size="10485760" max-files="10" counter hint="Máximo 10 archivos, de hasta 10 MB cada uno.">
                <template #prepend>
                  <q-icon name="attach_file" />
                </template>
              </q-file>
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
                <q-input v-model="formVotacion.fechaInicio" outlined type="datetime-local" label="Fecha de inicio"
                  :disable="
    modoEdicionVotacion &&
                    votacionActual?.estado === 'trabajo_mesas'
                    " />
              </div>
            </div>

            <!-- PUNTOS -->
            <template v-if="!modoEdicionVotacion">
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
                    label="Descripción (opcional)" maxlength="2000"
                    :disable="modoEdicionVotacion && mesas.length > 0" />
                </q-card-section>
              </q-card>

              <div v-if="!formVotacion.puntos.length" class="text-grey-7 q-pa-md">
                Agregá al menos un punto a tratar.
              </div>
            </template>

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

    <!-- DIÁLOGO EDITAR PUNTOS -->
    <q-dialog v-model="dialogPuntos" persistent>
      <q-card style="width: 750px; max-width: 95vw">

        <q-card-section class="row items-center justify-between">
          <div>
            <div class="text-h6">
              Editar puntos
            </div>

            <div class="text-caption text-grey-7">
              {{ votacionActual?.titulo }}
            </div>
          </div>

          <q-btn flat round dense icon="close" v-close-popup />
        </q-card-section>

        <q-separator />

        <q-card-section class="scroll" style="max-height: 65vh">

          <div class="row items-center justify-between q-mb-md">
            <div class="text-subtitle1 text-weight-medium">
              Puntos a tratar
            </div>

            <q-btn outline color="primary" icon="add" label="Agregar punto" @click="agregarPunto" />
          </div>

          <q-banner v-if="mesas.length" rounded class="bg-orange-1 text-orange-10 q-mb-md">
            Los puntos asignados a mesas no pueden eliminarse.

            <template v-if="votacionActual?.estado === 'trabajo_mesas'">
              Los puntos existentes tampoco pueden modificarse.
              Solamente podés agregar nuevos puntos.
            </template>
          </q-banner>

          <q-card v-for="(punto, index) in formVotacion.puntos" :key="punto._id || `nuevo-${index}`" flat bordered
            class="q-mb-md">
            <q-card-section>

              <div class="row items-center justify-between q-mb-sm">
                <div class="text-subtitle2">
                  Punto {{ index + 1 }}
                </div>

                <q-btn v-if="
                  votacionActual?.estado === 'preparacion' &&
                  !puntoEstaAsignado(punto._id)
                " flat round dense icon="delete" color="negative" @click="eliminarPunto(index)">
                  <q-tooltip>Eliminar punto</q-tooltip>
                </q-btn>
              </div>

              <q-input v-model="punto.texto" outlined dense label="Texto del punto" maxlength="500" class="q-mb-sm"
                :disable="Boolean(punto._id) &&
                  (
                    votacionActual?.estado === 'trabajo_mesas' ||
                    (votacionActual?.estado === 'preparacion' && mesas.length > 0)
                  )
                  " />

              <q-input v-model="punto.descripcion" outlined dense type="textarea" autogrow
                label="Descripción (opcional)" maxlength="2000" :disable="Boolean(punto._id) &&
                  (
                    votacionActual?.estado === 'trabajo_mesas' ||
                    (votacionActual?.estado === 'preparacion' && mesas.length > 0)
                  )
                  " />

            </q-card-section>
          </q-card>

          <div v-if="!formVotacion.puntos.length" class="text-grey-7 q-pa-md text-center">
            No hay puntos definidos.
          </div>

        </q-card-section>

        <q-separator />

        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat label="Cancelar" color="grey-8" v-close-popup />

          <q-btn color="primary" unelevated label="Guardar puntos" :loading="guardandoPuntos" @click="guardarPuntos" />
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


          <!-- INTEGRANTES -->
          <div class="row items-center justify-between q-mb-sm">
            <div class="text-subtitle2">
              Integrantes
            </div>

            <q-chip color="primary" text-color="white" size="sm">
              {{ formMesa.integrantes.length }} seleccionados
            </q-chip>
          </div>

          <q-input v-model="busquedaDocenteMesa" outlined dense clearable
            placeholder="Buscar docente por nombre o cédula..." class="q-mb-sm"
            :disable="cargandoDocentes || !votacionActual?.institucion">
            <template #prepend>
              <q-icon name="search" />
            </template>
          </q-input>

          <div v-if="cargandoDocentes" class="text-center q-pa-md">
            <q-spinner color="primary" size="28px" />
            <div class="text-caption text-grey-7 q-mt-sm">
              Cargando docentes...
            </div>
          </div>

          <q-list v-else-if="docentesFiltradosParaMesa.length" bordered separator class="rounded-borders q-mb-lg"
            style="max-height: 230px; overflow-y: auto;">
            <q-item v-for="docente in docentesFiltradosParaMesa" :key="docente._id">
              <q-item-section>
                <q-item-label class="text-weight-medium">
                  {{ docente.nombre }} {{ docente.apellido }}
                </q-item-label>

                <q-item-label caption>
                  Cédula: {{ docente.cedula || 'No disponible' }}
                </q-item-label>
                <q-item-label v-if="docentePerteneceAOtraMesa(docente._id)" caption class="text-negative">
                  Ya pertenece a otra mesa
                </q-item-label>
              </q-item-section>

              <q-item-section side>
                <q-checkbox v-if="!docentePerteneceAOtraMesa(docente._id)" v-model="formMesa.integrantes"
                  :val="docente._id" color="primary" />

                <q-checkbox v-else :model-value="false" disable keep-color color="grey">
                  <q-tooltip>
                    Este docente ya pertenece a otra mesa de esta votación.
                  </q-tooltip>
                </q-checkbox>
              </q-item-section>
            </q-item>
          </q-list>

          <div v-else class="text-grey-7 text-caption q-pa-md text-center">
            No se encontraron docentes.
          </div>

          <div class="text-caption text-grey-7 q-mb-lg">
            Se muestran los docentes activos de la institución de esta votación.
          </div>

          <q-separator class="q-my-md" />

          <!-- PUNTOS ASIGNADOS -->
          <div class="row items-center justify-between q-mb-sm">
            <div class="text-subtitle2">
              Puntos asignados
            </div>

            <q-chip color="primary" text-color="white" size="sm">
              {{ formMesa.puntosAsignados.length }} seleccionados
            </q-chip>
          </div>

          <q-list v-if="puntosDisponiblesParaMesa.length" bordered separator class="rounded-borders"
            style="max-height: 230px; overflow-y: auto;">
            <q-item v-for="punto in puntosDisponiblesParaMesa" :key="punto._id">
              <q-item-section>
                <q-item-label class="text-weight-medium">
                  {{ punto.texto }}
                </q-item-label>

                <q-item-label v-if="punto.descripcion" caption lines="2">
                  {{ punto.descripcion }}
                </q-item-label>
              </q-item-section>

              <q-item-section side>
                <q-checkbox v-model="formMesa.puntosAsignados" :val="obtenerId(punto)" color="primary" />
              </q-item-section>
            </q-item>
          </q-list>

          <div v-else class="text-grey-7 text-caption q-pa-md text-center">
            No hay puntos disponibles para asignar.
          </div>

          <div class="text-caption text-grey-7 q-mt-sm">
            Un punto no puede estar asignado a más de una mesa.
          </div>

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

    <!-- VISOR DE ARCHIVOS ADJUNTOS DE LA VOTACIÓN -->
    <q-dialog v-model="dialogMaterial" maximized @hide="limpiarMaterialPreview">
      <q-card class="column no-wrap">

        <q-card-section class="row items-center justify-between">
          <div class="text-subtitle1 text-weight-medium ellipsis">
            {{ nombreMaterialPreview }}
          </div>

          <q-btn flat round dense icon="close" v-close-popup>
            <q-tooltip>Cerrar</q-tooltip>
          </q-btn>
        </q-card-section>

        <q-separator />

        <div class="col overflow-auto">

          <!-- PDF -->
          <iframe v-if="
            materialPreviewUrl &&
            tipoMaterialPreview === 'application/pdf'
          " :src="materialPreviewUrl" style="width: 100%; height: 100%; min-height: 80vh; border: none;"
            :title="nombreMaterialPreview" />

          <!-- IMAGEN -->
          <div v-else-if="
            materialPreviewUrl &&
            tipoMaterialPreview.startsWith('image/')
          " class="fit flex flex-center q-pa-md">
            <img :src="materialPreviewUrl" :alt="nombreMaterialPreview"
              style="max-width: 100%; max-height: 85vh; object-fit: contain;" />
          </div>

        </div>

      </q-card>
    </q-dialog>

  </q-page>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import api from '../../services/api';
import { useQuasar } from 'quasar';
import { useAuthStore } from '../../stores/auth';

const $q = useQuasar();
const authStore = useAuthStore();


// Administrador global: puede gestionar todas las instituciones.
const esAdministrador = computed(() =>
  authStore.estaAutenticado &&
  authStore.usuario?.rol === 'admin'
);

// Instituciones correspondientes a las Mesas Permanentes
// en las que participa el docente.
const institucionesHabilitadas = ref([]);

// Puede crear votaciones si es administrador global
// o pertenece al menos a una Mesa Permanente.
const puedeCrearVotaciones = computed(() =>
  esAdministrador.value ||
  institucionesHabilitadas.value.length > 0
);

// Puede acceder a la administración de votaciones.
const puedeAdministrarVotaciones = computed(() =>
  puedeCrearVotaciones.value
);

// Comprueba si puede administrar una votación concreta.
function puedeAdministrarVotacion(votacion) {
  if (esAdministrador.value) return true;

  if (authStore.usuario?.rol !== 'docente') return false;

  if (!votacion?.institucion) return false;

  return institucionesHabilitadas.value.includes(
    votacion.institucion
  );
}

// Validación común para las operaciones administrativas.
function verificarAdministrador(votacion = votacionActual.value) {
  if (puedeAdministrarVotacion(votacion)) return true;

  mostrarError(
    'No tenés permisos para administrar votaciones de esta institución.'
  );

  return false;
}

// --------------------------------------------------
// ESTADO GENERAL
// --------------------------------------------------

const instituciones = ref([]);
const cargandoInstituciones = ref(false);
const cargandoDocentes = ref(false);
const institucionDocentesCargada = ref('');

const resultados = ref(null);
const cargandoResultados = ref(false);
const docentesPendientes = ref([]);
const puedeVerDocentesPendientes = ref(false);

const cargandoInicial = ref(true);
const cargandoVotaciones = ref(false);
const cargandoMesas = ref(false);

const mensaje = ref('');
const error = ref('');

const votaciones = ref([]);
const votacionSeleccionadaId = ref(null);
const votacionActual = ref(null);

const menuVotacionesAbierto = ref(false);

const busquedaVotacion = ref('');
const filtroInstitucion = ref('');
const filtroEstado = ref('');

const opcionesEstado = [
  { label: 'Preparación', value: 'preparacion' },
  { label: 'Trabajo de mesas', value: 'trabajo_mesas' },
  { label: 'Votación', value: 'votacion' },
  { label: 'Finalizada', value: 'finalizada' }
];

const opcionesInstitucionFiltro = computed(() => {
  return [
    {
      label: 'Todas las instituciones',
      value: ''
    },
    ...instituciones.value.map(institucion => ({
      label: institucion,
      value: institucion
    }))
  ];
});

const revirtiendoVotacion = ref(false);
const eliminandoVotacion = ref(false);

const votacionesFiltradas = computed(() => {
  const normalizar = valor =>
    String(valor || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  const busqueda = normalizar(busquedaVotacion.value);

  return votaciones.value.filter(votacion => {
    const coincideNombre =
      !busqueda ||
      normalizar(votacion.titulo).includes(busqueda);

    const coincideInstitucion =
      !filtroInstitucion.value ||
      votacion.institucion === filtroInstitucion.value;

    const coincideEstado =
      !filtroEstado.value ||
      votacion.estado === filtroEstado.value;

    return (
      coincideNombre &&
      coincideInstitucion &&
      coincideEstado
    );
  });
});

const porcentajeParticipacion = computed(() => {
  const habilitados = Number(
    resultados.value?.totalDocentesHabilitados || 0
  );

  const participantes = Number(
    resultados.value?.totalCompletaron || 0
  );

  return habilitados > 0
    ? Math.min(100, (participantes / habilitados) * 100)
    : 0;
});

const totalNoParticiparon = computed(() => {
  const habilitados = Number(
    resultados.value?.totalDocentesHabilitados || 0
  );

  const participantes = Number(
    resultados.value?.totalCompletaron || 0
  );

  return Math.max(0, habilitados - participantes);
});

const votacionSeleccionada = computed(() =>
  votaciones.value.find(
    votacion => votacion._id === votacionSeleccionadaId.value
  ) || null
);

const procesandoEstado = ref(false);
const procesandoMesaId = ref(null);
const descargandoMesaId = ref(null);

const mesas = ref([]);
const docentes = ref([]);

const busquedaDocenteMesa = ref('');

const docentesFiltradosParaMesa = computed(() => {
  const busqueda = busquedaDocenteMesa.value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (!busqueda) return docentes.value;

  return docentes.value.filter(docente => {
    const nombreCompleto = `${docente.nombre || ''} ${docente.apellido || ''}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    const cedula = String(docente.cedula || '').toLowerCase();

    return (
      nombreCompleto.includes(busqueda) ||
      cedula.includes(busqueda)
    );
  });
});

// Docentes que ya pertenecen a otra mesa de esta votación.
const docentesEnOtrasMesas = computed(() => {
  const ids = mesas.value
    .filter(mesa => mesa._id !== mesaEditandoId.value)
    .flatMap(mesa =>
      (mesa.integrantes || []).map(obtenerId)
    );

  return new Set(ids.filter(Boolean));
});

function docentePerteneceAOtraMesa(docenteId) {
  return docentesEnOtrasMesas.value.has(obtenerId(docenteId));
}

// --------------------------------------------------
// DIÁLOGOS
// --------------------------------------------------

const dialogVotacion = ref(false);
const dialogPuntos = ref(false);
const dialogMesa = ref(false);
const dialogPDF = ref(false);

const modoEdicionVotacion = ref(false);
const mesaEditandoId = ref(null);

const guardandoVotacion = ref(false);
const guardandoMesa = ref(false);
const guardandoPuntos = ref(false);

// Visor de archivos adjuntos de la votación
const dialogMaterial = ref(false);
const materialPreviewUrl = ref('');
const nombreMaterialPreview = ref('');
const tipoMaterialPreview = ref('');

const cargandoMaterialId = ref(null);
const descargandoMaterialId = ref(null);

// --------------------------------------------------
// FORMULARIO DE VOTACIÓN
// --------------------------------------------------

const formVotacionInicial = () => ({
  titulo: '',
  descripcion: '',
  institucion: '',
  archivosNuevos: [],
  materialesConservar: [],
  puntos: [
    {
      texto: '',
      descripcion: ''
    }
  ],
  mesasIniciales: [],
  fechaInicio: fechaLocalMasHoras(1)
});

const formVotacion = ref(formVotacionInicial());

const materialesConservarActuales = computed(() => {
  const archivos = Array.isArray(votacionActual.value?.materiales)
    ? votacionActual.value.materiales
    : [];

  const idsConservar = new Set(
    (formVotacion.value.materialesConservar || [])
      .filter(Boolean)
      .map(id => String(id))
  );

  return archivos.filter(material =>
    material &&
    material._id &&
    idsConservar.has(String(material._id))
  );
});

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



async function cargarResultados(votacionId) {
  cargandoResultados.value = true;

  // Limpiar datos de una selección anterior.
  docentesPendientes.value = [];
  puedeVerDocentesPendientes.value = false;

  try {
    const { data } = await api.get(
      `/votaciones/${votacionId}/resultados`
    );

    resultados.value = data;

    // El backend determina si el usuario puede consultar
    // los datos personales de los docentes pendientes.
    puedeVerDocentesPendientes.value =
      data.puedeVerDocentesPendientes === true;

    docentesPendientes.value =
      puedeVerDocentesPendientes.value &&
        Array.isArray(data.docentesPendientes)
        ? data.docentesPendientes
        : [];

  } catch (err) {
    resultados.value = null;
    docentesPendientes.value = [];
    puedeVerDocentesPendientes.value = false;

    mostrarError(
      mensajeError(err, 'No se pudieron cargar los resultados.')
    );
  } finally {
    cargandoResultados.value = false;
  }
}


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

async function cargarInstituciones() {
  cargandoInstituciones.value = true;

  try {
    if (esAdministrador.value) {
      // Los administradores pueden elegir cualquier institución.
      const { data } = await api.get('/usuarios/instituciones');

      instituciones.value = normalizarLista(
        data,
        'instituciones'
      );

      institucionesHabilitadas.value = [...instituciones.value];

    } else {
      // Los docentes solo pueden elegir las instituciones
      // de las Mesas Permanentes a las que pertenecen.
      const { data } = await api.get(
        '/mesas-permanentes/mis-instituciones'
      );

      institucionesHabilitadas.value = normalizarLista(
        data,
        'instituciones'
      );

      instituciones.value = [...institucionesHabilitadas.value];
    }

  } catch (err) {
    instituciones.value = [];
    institucionesHabilitadas.value = [];

    mostrarError(
      mensajeError(
        err,
        'No se pudieron cargar las instituciones habilitadas.'
      )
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
  $q.notify({
    message: texto,
    position: 'top',
    timeout: 2500,
    progress: true,
    icon: 'check_circle',
    color: 'white',
    textColor: 'positive',
    classes: 'notificacion-template notificacion-exito',
    html: false
  });
}

function mostrarError(texto) {
  $q.notify({
    message: texto,
    position: 'top',
    timeout: 2500,
    progress: true,
    icon: 'error',
    color: 'white',
    textColor: 'negative',
    classes: 'notificacion-template notificacion-error',
    html: false
  });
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
  limpiarMaterialPreview();
});

async function cargarDatosIniciales() {
  cargandoInicial.value = true;

  try {
    await cargarInstituciones();

    if (puedeAdministrarVotaciones.value) {
      await cargarVotaciones();
    }

  } catch (err) {
    mostrarError(
      mensajeError(err, 'No se pudieron cargar los datos.')
    );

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
    mostrarError(
      mensajeError(err, 'No se pudieron cargar las votaciones.')
    );
  } finally {
    cargandoVotaciones.value = false;
  }
}
// --------------------------------------------------
// CARGAR DOCENTES
// --------------------------------------------------


async function cargarDocentes(institucion) {
  if (!institucion) return;

  // Evitar consultas repetidas si ya tenemos los docentes
  // de esta misma institución.
  if (
    institucionDocentesCargada.value === institucion &&
    docentes.value.length > 0
  ) {
    return;
  }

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
    institucionDocentesCargada.value = institucion;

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

  if (!id) {
    votacionSeleccionadaId.value = null;
    votacionActual.value = null;
    mesas.value = [];
    resultados.value = null;
    docentesPendientes.value = [];
    puedeVerDocentesPendientes.value = false;
    return;
  }

  // Guardar la votación seleccionada.
  votacionSeleccionadaId.value = id;

  votacionActual.value = null;
  mesas.value = [];

  // Los docentes se cargarán cuando se necesiten.
  docentes.value = [];
  institucionDocentesCargada.value = '';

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
    mesas.value = normalizarLista(respuestaMesas.data, 'mesas');

    if (votacionActual.value.estado === 'finalizada') {
      await cargarResultados(id);
    } else {
      resultados.value = null;
    }

  } catch (err) {
    mostrarError(
      mensajeError(err, 'No se pudo cargar la información de la votación.')
    );

    votacionActual.value = null;
    mesas.value = [];
    docentes.value = [];
    institucionDocentesCargada.value = '';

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
  if (!puedeCrearVotaciones.value) {
    mostrarError(
      'No tenés instituciones habilitadas para crear votaciones.'
    );
    return;
  }

  modoEdicionVotacion.value = false;
  formVotacion.value = formVotacionInicial();

  // Si el docente tiene una sola institución habilitada,
  // seleccionarla automáticamente.
  if (
    !esAdministrador.value &&
    institucionesHabilitadas.value.length === 1
  ) {
    formVotacion.value.institucion =
      institucionesHabilitadas.value[0];
  }

  dialogVotacion.value = true;
}

// --------------------------------------------------
// EDITAR VOTACIÓN
// --------------------------------------------------

async function abrirEditarVotacion() {
  if (!verificarAdministrador()) return;
  if (!votacionActual.value) return;

  modoEdicionVotacion.value = true;

  formVotacion.value = {
    titulo: votacionActual.value.titulo || '',
    descripcion: votacionActual.value.descripcion || '',
    institucion: votacionActual.value.institucion || '',

    archivosNuevos: [],

    materialesConservar: (votacionActual.value.materiales || [])
      .map(material => obtenerId(material))
      .filter(Boolean),

    puntos: (votacionActual.value.puntos || []).map(punto => ({
      _id: punto._id,
      texto: punto.texto || '',
      descripcion: punto.descripcion || ''
    })),

    fechaInicio: convertirFechaInput(
      votacionActual.value.fechaInicio
    )
  };

  dialogVotacion.value = true;

  await cargarDocentes(votacionActual.value.institucion);
}

// --------------------------------------------------
// EDITAR PUNTOS
// --------------------------------------------------

function abrirEditarPuntos() {
  if (!verificarAdministrador()) return;
  if (!votacionActual.value) return;

  // Copiar los puntos actuales para editarlos
  // sin modificar directamente la votación mostrada.
  formVotacion.value.puntos = (
    votacionActual.value.puntos || []
  ).map(punto => ({
    _id: punto._id,
    texto: punto.texto || '',
    descripcion: punto.descripcion || ''
  }));

  dialogPuntos.value = true;
}

function quitarMaterialExistente(materialId) {
  const material = votacionActual.value?.materiales?.find(
    item => obtenerId(item) === obtenerId(materialId)
  );

  if (!material) return;

  const confirmar = window.confirm(
    `¿Estás seguro de que querés quitar el archivo "${material.nombreOriginal}" de esta votación?`
  );

  if (!confirmar) return;

  formVotacion.value.materialesConservar =
    formVotacion.value.materialesConservar.filter(
      id => obtenerId(id) !== obtenerId(materialId)
    );

  mostrarMensaje('El archivo se quitará al guardar los cambios.');
}

function agregarPunto() {
  formVotacion.value.puntos.push({
    texto: '',
    descripcion: ''
  });
}

function eliminarPunto(index) {
  const puntos = formVotacion.value.puntos || [];
  const punto = puntos[index];

  if (!punto) return;

  const nombrePunto = textoSeguro(punto.texto).trim() ||
    `Punto ${index + 1}`;

  const confirmar = window.confirm(
    `¿Estás seguro de que querés eliminar el "${nombrePunto}"?\n\n` +
    'Esta modificación se aplicará a la votación cuando guardes los cambios.'
  );

  if (!confirmar) return;

  puntos.splice(index, 1);
}

async function guardarPuntos() {
  if (!verificarAdministrador()) return;
  error.value = '';
  mensaje.value = '';

  const puntos = formVotacion.value.puntos || [];

  if (!puntos.length) {
    mostrarError('La votación debe tener al menos un punto a tratar.');
    return;
  }

  if (puntos.some(punto => !textoSeguro(punto.texto).trim())) {
    mostrarError('Todos los puntos deben tener un texto.');
    return;
  }

  const puntosPreparados = puntos.map(punto => ({
    ...(punto._id ? { _id: punto._id } : {}),
    texto: textoSeguro(punto.texto).trim(),
    descripcion: textoSeguro(punto.descripcion).trim()
  }));

  const datos = new FormData();
  datos.append('puntos', JSON.stringify(puntosPreparados));

  guardandoPuntos.value = true;

  try {
    await api.put(
      `/votaciones/${votacionSeleccionadaId.value}`,
      datos
    );

    mostrarMensaje(
      votacionActual.value.estado === 'trabajo_mesas'
        ? 'Los nuevos puntos fueron agregados correctamente.'
        : 'Los puntos fueron actualizados correctamente.'
    );

    dialogPuntos.value = false;

    await actualizarDetalle();

  } catch (err) {
    mostrarError(
      mensajeError(err, 'No se pudieron guardar los puntos.')
    );
  } finally {
    guardandoPuntos.value = false;
  }
}

// --------------------------------------------------
// GUARDAR VOTACIÓN
// --------------------------------------------------

async function guardarVotacion() {
  error.value = '';
  mensaje.value = '';

  if (
    modoEdicionVotacion.value &&
    !verificarAdministrador(votacionActual.value)
  ) {
    return;
  }

  const form = formVotacion.value;

  if (!textoSeguro(form.titulo).trim()) {
    mostrarError('El título de la votación es obligatorio.');
    return;
  }

  if (!form.institucion) {
    mostrarError('Seleccioná una institución.');
    return;
  }

  if (
    !esAdministrador.value &&
    !institucionesHabilitadas.value.includes(form.institucion)
  ) {
    mostrarError(
      'No tenés permisos para crear votaciones en esa institución.'
    );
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

  if (
    !form.fechaInicio ||
    Number.isNaN(inicio.getTime())
  ) {
    mostrarError('La fecha de inicio no es válida.');
    return;
  }

  const puntos = form.puntos.map(punto => ({
    ...(punto._id ? { _id: punto._id } : {}),
    texto: textoSeguro(punto.texto).trim(),
    descripcion: textoSeguro(punto.descripcion).trim()
  }));

  const datos = new FormData();

  datos.append('titulo', textoSeguro(form.titulo).trim());
  datos.append('descripcion', textoSeguro(form.descripcion).trim());
  datos.append('puntos', JSON.stringify(puntos));

  if (!modoEdicionVotacion.value) {
    datos.append('institucion', form.institucion);
    datos.append('fechaInicio', inicio.toISOString());
  }

  if (
    modoEdicionVotacion.value &&
    votacionActual.value.estado === 'preparacion'
  ) {
    datos.append('institucion', form.institucion);
    datos.append('fechaInicio', inicio.toISOString());

    datos.append(
      'materialesConservar',
      JSON.stringify(form.materialesConservar)
    );
  }

  for (const archivo of form.archivosNuevos || []) {
    datos.append('archivos', archivo);
  }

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
      throw new Error(
        'La votación se creó, pero no se recibió su identificador.'
      );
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

  } catch (error) {
    console.error('ERROR AL EDITAR VOTACIÓN:', error);
    console.error('RESPUESTA DEL SERVIDOR:', error.response?.data);
  } finally {
    guardandoVotacion.value = false;
  }
}

// --------------------------------------------------
// CAMBIAR ETAPA DE VOTACIÓN
// --------------------------------------------------

async function cambiarEstado(accion) {
  if (!verificarAdministrador()) return;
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
// VOLVER A PREPARACIÓN
// --------------------------------------------------

async function revertirPreparacion() {
  if (!verificarAdministrador()) return;
  if (!votacionActual.value) return;

  const confirmar = window.confirm(
    '¿Querés volver esta votación a la etapa de preparación? Se conservarán las mesas, sus integrantes, los puntos asignados y los documentos PDF.'
  );

  if (!confirmar) return;

  revirtiendoVotacion.value = true;
  error.value = '';
  mensaje.value = '';

  try {
    await api.patch(
      `/votaciones/${votacionSeleccionadaId.value}/revertir-preparacion`
    );

    mostrarMensaje(
      'La votación volvió a la etapa de preparación.'
    );

    await actualizarDetalle();

  } catch (err) {
    mostrarError(
      mensajeError(err, 'No se pudo volver a preparación.')
    );
  } finally {
    revirtiendoVotacion.value = false;
  }
}


// --------------------------------------------------
// ELIMINAR VOTACIÓN
// --------------------------------------------------

async function eliminarVotacion() {
  if (!verificarAdministrador()) return;
  if (!votacionActual.value) return;

  const titulo = votacionActual.value.titulo;

  const confirmar = window.confirm(
    `¿Estás seguro de que querés eliminar la votación "${titulo}"? Se eliminarán también sus mesas, documentos PDF, votos y registros de participación. Esta acción no se puede deshacer.`
  );

  if (!confirmar) return;

  eliminandoVotacion.value = true;
  error.value = '';
  mensaje.value = '';

  try {
    await api.delete(
      `/votaciones/${votacionSeleccionadaId.value}`
    );

    votacionSeleccionadaId.value = null;
    votacionActual.value = null;
    mesas.value = [];

    docentes.value = [];
    institucionDocentesCargada.value = '';

    await cargarVotaciones();

    mostrarMensaje('La votación fue eliminada correctamente.');

  } catch (err) {
    mostrarError(
      mensajeError(err, 'No se pudo eliminar la votación.')
    );
  } finally {
    eliminandoVotacion.value = false;
  }
}


// --------------------------------------------------
// CREAR MESA
// --------------------------------------------------


async function abrirNuevaMesa() {
  if (!verificarAdministrador()) return;
  if (!votacionActual.value) return;

  mesaEditandoId.value = null;
  busquedaDocenteMesa.value = '';

  formMesa.value = {
    nombre: '',
    descripcion: '',
    integrantes: [],
    puntosAsignados: []
  };

  dialogMesa.value = true;

  await cargarDocentes(votacionActual.value.institucion);
}

// --------------------------------------------------
// ADMINISTRAR MESAS DE LA VOTACIÓN
// --------------------------------------------------

async function abrirEditarMesas() {
  if (!verificarAdministrador()) return;
  if (!votacionActual.value) return;

  mesaEditandoId.value = null;
  busquedaDocenteMesa.value = '';

  formMesa.value = {
    nombre: '',
    descripcion: '',
    integrantes: [],
    puntosAsignados: []
  };

  await cargarDocentes(votacionActual.value.institucion);

  dialogMesa.value = true;
}

// --------------------------------------------------
// EDITAR MESA
// --------------------------------------------------

async function abrirEditarMesa(mesa) {
  if (!verificarAdministrador()) return;
  mesaEditandoId.value = mesa._id;
  busquedaDocenteMesa.value = '';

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

  await cargarDocentes(votacionActual.value?.institucion);
}

// --------------------------------------------------
// GUARDAR MESA
// --------------------------------------------------

async function guardarMesa() {
  if (!verificarAdministrador()) return;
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

      if (!votacionSeleccionadaId.value) {
        mostrarError('Primero tenés que seleccionar una votación.');
        return;
      }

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
  if (!verificarAdministrador()) return;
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
  if (!verificarAdministrador()) return;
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

// --------------------------------------------------
// DESCARGAR ARCHIVO ADJUNTO DE LA VOTACIÓN
// --------------------------------------------------

async function descargarMaterial(material) {
  const votacionId = votacionActual.value?._id;

  if (!votacionId || !material?._id) return;

  descargandoMaterialId.value = material._id;

  let url = '';

  try {
    const respuesta = await api.get(
      `/votaciones/${votacionId}/materiales/${material._id}/descargar`,
      {
        responseType: 'blob'
      }
    );

    const blob = new Blob(
      [respuesta.data],
      { type: material.mimeType || 'application/octet-stream' }
    );

    url = window.URL.createObjectURL(blob);

    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = material.nombreOriginal || 'archivo';

    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();

  } catch (err) {
    mostrarError(
      mensajeError(err, 'No se pudo descargar el archivo.')
    );
  } finally {
    if (url) {
      window.URL.revokeObjectURL(url);
    }

    descargandoMaterialId.value = null;
  }
}


// --------------------------------------------------
// VISUALIZAR ARCHIVO ADJUNTO DE LA VOTACIÓN
// --------------------------------------------------

async function visualizarMaterial(material) {
  const votacionId = votacionActual.value?._id;

  if (!votacionId || !material?._id) return;

  const mimeType = material.mimeType || '';

  if (
    mimeType !== 'application/pdf' &&
    !mimeType.startsWith('image/')
  ) {
    mostrarError('Este tipo de archivo no admite previsualización.');
    return;
  }

  cargandoMaterialId.value = material._id;

  try {
    const respuesta = await api.get(
      `/votaciones/${votacionId}/materiales/${material._id}/visualizar`,
      {
        responseType: 'blob'
      }
    );

    limpiarMaterialPreview();

    const blob = new Blob(
      [respuesta.data],
      { type: mimeType }
    );

    materialPreviewUrl.value =
      window.URL.createObjectURL(blob);

    nombreMaterialPreview.value =
      material.nombreOriginal || 'Archivo adjunto';

    tipoMaterialPreview.value = mimeType;

    dialogMaterial.value = true;

  } catch (err) {
    mostrarError(
      mensajeError(err, 'No se pudo abrir el archivo.')
    );
  } finally {
    cargandoMaterialId.value = null;
  }
}


// --------------------------------------------------
// LIMPIAR VISOR DE ARCHIVOS ADJUNTOS
// --------------------------------------------------

function limpiarMaterialPreview() {
  if (materialPreviewUrl.value) {
    window.URL.revokeObjectURL(materialPreviewUrl.value);
    materialPreviewUrl.value = '';
  }

  nombreMaterialPreview.value = '';
  tipoMaterialPreview.value = '';
}
</script>

<style scoped>
.material-subiendo {
  animation: materialSubiendo 350ms ease-out;
}

@keyframes materialSubiendo {
  from {
    opacity: 0.4;
    transform: translateY(12px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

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

/* Notificaciones con apariencia similar a los banners del template */
.notificacion-template {
  min-width: 300px;
  max-width: 600px;
  border-radius: 8px;
  border: 1px solid;
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.12);
  font-size: 14px;
  font-weight: 500;
}
</style>
