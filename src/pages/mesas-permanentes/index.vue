<template>
    <q-page class="q-pa-md">
        <div class="page-container">

            <!-- Encabezado -->
            <div class="row items-center justify-between q-mb-lg">
                <div>
                    <div class="text-h5 text-weight-bold">
                        Mesas Permanentes
                    </div>
                    <div class="text-subtitle2 text-grey-7">
                        Administración de integrantes por mesa
                    </div>
                </div>

                <q-btn flat round icon="refresh" color="primary" :loading="cargando" @click="cargarMesas">
                    <q-tooltip>Actualizar mesas</q-tooltip>
                </q-btn>
            </div>

            <!-- Cargando -->
            <div v-if="cargando" class="flex flex-center q-pa-xl">
                <q-spinner-dots size="45px" color="primary" />
            </div>

            <!-- Mesas -->
            <div v-else class="row q-col-gutter-md">
                <div v-for="mesa in mesas" :key="mesa._id" class="col-12 col-md-6 col-lg-4">
                    <q-card flat bordered class="mesa-card">

                        <q-card-section>
                            <div class="row items-center justify-between">
                                <div class="text-h6 text-weight-bold">
                                    {{ mesa.titulo }}
                                </div>

                                <q-badge color="primary" outline>
                                    {{ mesa.integrantes.length }}
                                    {{ mesa.integrantes.length === 1 ? 'docente' : 'docentes' }}
                                </q-badge>
                            </div>

                            <div class="text-caption text-grey-7 q-mt-xs">
                                Integrantes de la mesa permanente
                            </div>
                        </q-card-section>

                        <q-separator />

                        <q-card-section class="integrantes-section">
                            <div v-if="mesa.integrantes.length === 0" class="text-center text-grey-6 q-py-lg">
                                <q-icon name="groups" size="38px" class="q-mb-sm" />

                                <div>No hay docentes asignados.</div>
                            </div>

                            <q-list v-else separator>
                                <q-item v-for="docente in mesa.integrantes" :key="docente._id" class="q-px-none">
                                    <q-item-section avatar>
                                        <q-avatar color="blue-1" text-color="primary">
                                            {{ iniciales(docente) }}
                                        </q-avatar>
                                    </q-item-section>

                                    <q-item-section>
                                        <q-item-label class="text-weight-medium">
                                            {{ docente.nombre }} {{ docente.apellido }}
                                        </q-item-label>

                                        <q-item-label caption>
                                            {{ docente.email }}
                                        </q-item-label>

                                        <q-item-label v-if="docente.institucion" caption>
                                            {{ docente.institucion }}
                                        </q-item-label>
                                    </q-item-section>

                                    <q-item-section side>
                                        <q-btn flat round dense icon="person_remove" color="negative"
                                            :loading="operacionActual === `${mesa._id}-${docente._id}`"
                                            @click="confirmarQuitar(mesa, docente)">
                                            <q-tooltip>Quitar docente</q-tooltip>
                                        </q-btn>
                                    </q-item-section>
                                </q-item>
                            </q-list>
                        </q-card-section>

                        <q-separator />

                        <q-card-actions class="q-pa-md">
                            <q-btn unelevated color="primary" icon="person_add" label="Añadir docente"
                                class="full-width" @click="abrirDialogoAgregar(mesa)" />
                        </q-card-actions>

                    </q-card>
                </div>
            </div>

            <!-- Error -->
            <div v-if="!cargando && errorCarga" class="text-center q-pa-xl text-negative">
                {{ errorCarga }}
                <div class="q-mt-md">
                    <q-btn outline color="primary" label="Reintentar" @click="cargarMesas" />
                </div>
            </div>

        </div>

        <!-- Dialogo agregar docente -->
        <q-dialog v-model="dialogoAgregar" persistent @hide="limpiarBusqueda">
            <q-card style="width: 550px; max-width: 95vw">

                <q-card-section>
                    <div class="text-h6">
                        Añadir docente
                    </div>

                    <div class="text-subtitle2 text-grey-7">
                        Mesa {{ mesaSeleccionada?.titulo }}
                    </div>
                </q-card-section>

                <q-separator />

                <q-card-section>
                    <q-input v-model="busquedaDocente" outlined dense clearable label="Buscar docente"
                        placeholder="Nombre, apellido, correo o cédula" debounce="350"
                        @update:model-value="buscarDocentes">
                        <template #prepend>
                            <q-icon name="search" />
                        </template>
                    </q-input>

                    <div v-if="buscandoDocentes" class="flex flex-center q-pa-lg">
                        <q-spinner-dots size="32px" color="primary" />
                    </div>

                    <q-list v-else-if="docentesDisponibles.length" bordered separator class="q-mt-md rounded-borders"
                        style="max-height: 350px; overflow-y: auto">
                        <q-item v-for="docente in docentesDisponibles" :key="docente._id">
                            <q-item-section avatar>
                                <q-avatar color="blue-1" text-color="primary">
                                    {{ iniciales(docente) }}
                                </q-avatar>
                            </q-item-section>

                            <q-item-section>
                                <q-item-label class="text-weight-medium">
                                    {{ docente.nombre }} {{ docente.apellido }}
                                </q-item-label>

                                <q-item-label caption>
                                    {{ docente.email }}
                                </q-item-label>

                                <q-item-label caption>
                                    {{ docente.institucion || 'Sin institución' }}
                                </q-item-label>
                            </q-item-section>

                            <q-item-section side>
                                <q-btn round flat dense color="primary" icon="person_add"
                                    :loading="operacionActual === `${mesaSeleccionada?._id}-${docente._id}`"
                                    @click="agregarDocente(docente)">
                                    <q-tooltip>Añadir a esta mesa</q-tooltip>
                                </q-btn>
                            </q-item-section>
                        </q-item>
                    </q-list>

                    <div v-else class="text-center text-grey-6 q-pa-lg">
                        No hay docentes activos disponibles para agregar.
                    </div>
                </q-card-section>

                <q-card-actions align="right" class="q-pa-md">
                    <q-btn flat label="Cerrar" color="grey-7" v-close-popup />
                </q-card-actions>

            </q-card>
        </q-dialog>

        <!-- Diálogo de confirmación para quitar docente -->
        <q-dialog v-model="dialogoQuitar" persistent>
            <q-card style="width: 420px; max-width: 95vw">
                <q-card-section>
                    <div class="text-h6">Quitar docente</div>

                    <div class="text-body2 text-grey-8 q-mt-sm">
                        ¿Querés quitar a
                        <strong>
                            {{ docenteSeleccionado?.nombre }}
                            {{ docenteSeleccionado?.apellido }}
                        </strong>
                        de la mesa
                        <strong>{{ mesaParaQuitar?.titulo }}</strong>?
                    </div>
                </q-card-section>

                <q-card-actions align="right" class="q-pa-md">
                    <q-btn flat label="Cancelar" color="grey-7" v-close-popup />

                    <q-btn unelevated label="Quitar" color="negative"
                        :loading="operacionActual === `${mesaParaQuitar?._id}-${docenteSeleccionado?._id}`"
                        @click="ejecutarQuitar" />
                </q-card-actions>
            </q-card>
        </q-dialog>

    </q-page>
</template>

<script setup>
import { ref } from 'vue';
import { useQuasar } from 'quasar';
import api from '../../services/api';

const $q = useQuasar();

const mesas = ref([]);
const cargando = ref(false);
const errorCarga = ref('');

const dialogoAgregar = ref(false);
const mesaSeleccionada = ref(null);

const dialogoQuitar = ref(false);
const mesaParaQuitar = ref(null);
const docenteSeleccionado = ref(null);

const busquedaDocente = ref('');
const docentesDisponibles = ref([]);
const buscandoDocentes = ref(false);

const operacionActual = ref(null);

function mostrarMensaje(mensaje, tipo = 'positive') {
    $q.notify({
        type: tipo,
        message: mensaje,
        position: 'top',
        timeout: 2500
    });
}

function iniciales(docente) {
    return `${docente.nombre?.charAt(0) || ''}${docente.apellido?.charAt(0) || ''}`.toUpperCase();
}

function normalizarLista(respuesta, propiedad) {
    if (Array.isArray(respuesta)) return respuesta;
    if (Array.isArray(respuesta?.[propiedad])) return respuesta[propiedad];
    return [];
}

// Cargar mesas permanentes.
async function cargarMesas() {
    cargando.value = true;
    errorCarga.value = '';

    try {
        const respuesta = await api.get('/mesas-permanentes');

        mesas.value = normalizarLista(
            respuesta.data,
            'mesas'
        );

    } catch (error) {
        console.error('Error al cargar mesas permanentes:', error);

        errorCarga.value =
            error.response?.data?.mensaje ||
            'No se pudieron cargar las mesas permanentes.';

    } finally {
        cargando.value = false;
    }
}

// Abrir búsqueda de docentes.
// Abrir búsqueda de docentes.
async function abrirDialogoAgregar(mesa) {
    mesaSeleccionada.value = mesa;
    docentesDisponibles.value = [];
    busquedaDocente.value = '';

    dialogoAgregar.value = true;

    // Cargar automáticamente todos los docentes activos.
    await buscarDocentes('');
}

// Identifica cada búsqueda para evitar que respuestas antiguas
// sobrescriban los resultados de búsquedas más recientes.
let numeroBusqueda = 0;

// Buscar docentes activos.
async function buscarDocentes(texto = busquedaDocente.value) {
    const busqueda = String(texto ?? '').trim();
    const numeroActual = ++numeroBusqueda;

    if (!mesaSeleccionada.value) {
        docentesDisponibles.value = [];
        return;
    }

    buscandoDocentes.value = true;

    try {
        const respuesta = await api.get(
            '/usuarios/docentes-activos',
            {
                params: {
                    busqueda
                }
            }
        );

        // Ignorar respuestas de búsquedas anteriores.
        if (
            numeroActual !== numeroBusqueda ||
            !mesaSeleccionada.value
        ) {
            return;
        }

        const integrantesActuales = new Set(
            (mesaSeleccionada.value.integrantes || []).map(
                docente => String(
                    typeof docente === 'object'
                        ? docente._id
                        : docente
                )
            )
        );

        const docentes = Array.isArray(respuesta.data)
            ? respuesta.data
            : respuesta.data?.docentes || [];

        docentesDisponibles.value = docentes.filter(
            docente => !integrantesActuales.has(String(docente._id))
        );

    } catch (error) {
        if (numeroActual !== numeroBusqueda) return;

        console.error('Error al buscar docentes:', error);

        docentesDisponibles.value = [];

        mostrarMensaje(
            error.response?.data?.mensaje ||
            'No se pudieron buscar los docentes.',
            'negative'
        );

    } finally {
        if (numeroActual === numeroBusqueda) {
            buscandoDocentes.value = false;
        }
    }
}

// Añadir docente.
async function agregarDocente(docente) {
    if (!mesaSeleccionada.value) return;

    const mesa = mesaSeleccionada.value;

    operacionActual.value = `${mesa._id}-${docente._id}`;

    try {
        const respuesta = await api.post(
            `/mesas-permanentes/${mesa._id}/integrantes`,
            {
                docenteId: docente._id
            }
        );

        actualizarMesa(respuesta.data.mesa);

        mostrarMensaje('Docente añadido correctamente.');

        await buscarDocentes();

    } catch (error) {
        console.error('Error al añadir docente:', error);

        mostrarMensaje(
            error.response?.data?.mensaje ||
            'No se pudo añadir el docente.',
            'negative'
        );

    } finally {
        operacionActual.value = null;
    }
}

// Abrir confirmación para quitar docente.
function confirmarQuitar(mesa, docente) {
    mesaParaQuitar.value = mesa;
    docenteSeleccionado.value = docente;
    dialogoQuitar.value = true;
}

// Ejecutar eliminación después de confirmar.
async function ejecutarQuitar() {
    if (!mesaParaQuitar.value || !docenteSeleccionado.value) return;

    const mesa = mesaParaQuitar.value;
    const docente = docenteSeleccionado.value;

    dialogoQuitar.value = false;

    await quitarDocente(mesa, docente);

    mesaParaQuitar.value = null;
    docenteSeleccionado.value = null;
}

// Quitar docente.
async function quitarDocente(mesa, docente) {
    operacionActual.value = `${mesa._id}-${docente._id}`;

    try {
        const respuesta = await api.delete(
            `/mesas-permanentes/${mesa._id}/integrantes/${docente._id}`
        );

        actualizarMesa(respuesta.data.mesa);

        mostrarMensaje('Docente retirado correctamente.');

    } catch (error) {
        console.error('Error al quitar docente:', error);

        mostrarMensaje(
            error.response?.data?.mensaje ||
            'No se pudo quitar el docente.',
            'negative'
        );

    } finally {
        operacionActual.value = null;
    }
}

// Actualizar una mesa sin recargar toda la página.
function actualizarMesa(mesaActualizada) {
    const indice = mesas.value.findIndex(
        mesa => mesa._id === mesaActualizada._id
    );

    if (indice !== -1) {
        mesas.value[indice] = mesaActualizada;
    }
}

function limpiarBusqueda() {
    // Invalida cualquier búsqueda que todavía esté en curso.
    numeroBusqueda++;

    mesaSeleccionada.value = null;
    busquedaDocente.value = '';
    docentesDisponibles.value = [];
    buscandoDocentes.value = false;
}

cargarMesas();
</script>

<style scoped>
.page-container {
    max-width: 1400px;
    margin: 0 auto;
}

.mesa-card {
    height: 100%;
    display: flex;
    flex-direction: column;
    border-radius: 12px;
    transition: box-shadow 0.2s ease;
}

.mesa-card:hover {
    box-shadow: 0 3px 14px rgba(0, 0, 0, 0.08);
}

.integrantes-section {
    flex: 1;
    min-height: 130px;
    max-height: 360px;
    overflow-y: auto;
}
</style>
