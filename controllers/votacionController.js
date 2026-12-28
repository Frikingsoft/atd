import mongoose from 'mongoose';
import Votacion from '../models/Votacion.js';
import Usuario from '../models/Usuario.js';
import Mesa from '../models/Mesa.js';
import ParticipacionVoto from '../models/ParticipacionVoto.js';
import Voto from '../models/Voto.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import Novedad from '../models/Novedad.js';
import Evento from '../models/Evento.js';
import MesaPermanente from '../models/MesaPermanente.js';

// Corregir nombres de archivos recibidos por Multer.
const corregirNombreArchivo = (nombre) => {
    if (!nombre) return nombre;

    return Buffer.from(nombre, 'latin1').toString('utf8');
};

// Convertir campos JSON recibidos mediante FormData.
const interpretarJSON = (valor, valorPorDefecto = undefined) => {
    if (valor === undefined || valor === null || valor === '') {
        return valorPorDefecto;
    }

    if (typeof valor !== 'string') {
        return valor;
    }

    try {
        return JSON.parse(valor);
    } catch {
        return null;
    }
};

// Validar únicamente la fecha de inicio.
const validarFechaInicio = (fechaInicio) => {
    if (!fechaInicio) return null;

    const fecha = new Date(fechaInicio);

    if (Number.isNaN(fecha.getTime())) {
        return null;
    }

    return fecha;
};

// Determinar la categoría del archivo.
const obtenerTipoArchivo = (extension) => {
    const extensiones = {
        '.pdf': 'PDF',
        '.doc': 'Word',
        '.docx': 'Word',
        '.xls': 'Excel',
        '.xlsx': 'Excel',
        '.jpg': 'Imagen',
        '.jpeg': 'Imagen',
        '.png': 'Imagen',
        '.gif': 'Imagen',
        '.webp': 'Imagen'
    };

    return extensiones[extension.toLowerCase()] || null;
};

// Convertir los archivos recibidos por Multer a documentos del modelo.
const prepararMateriales = (archivos = []) => {
    return archivos.map(archivo => {
        const nombreOriginal = corregirNombreArchivo(
            archivo.originalname
        );

        const extension = path.extname(nombreOriginal).toLowerCase();

        return {
            nombreOriginal,
            nombreAlmacenado: archivo.filename,
            archivoUrl: '',
            ubicacionArchivo: archivo.path,
            tipoArchivo: obtenerTipoArchivo(extension),
            mimeType: archivo.mimetype,
            extension,
            tamano: archivo.size
        };
    });
};

// Eliminar archivos físicos.
const eliminarArchivosFisicos = async (rutas = []) => {
    for (const ruta of rutas.filter(Boolean)) {
        try {
            await fs.unlink(ruta);
        } catch (error) {
            if (error.code !== 'ENOENT') {
                continue;
            }
        }
    }
};

// Eliminar los archivos que Multer haya guardado si una operación falla.
const limpiarArchivosSubidos = async (req) => {
    const rutas = (req.files || []).map(archivo => archivo.path);
    await eliminarArchivosFisicos(rutas);
};

// Actualizar la URL interna de descarga de los adjuntos.
const actualizarUrlsMateriales = (votacion) => {
    for (const material of votacion.materiales) {
        material.archivoUrl =
            `/api/votaciones/${votacion._id}/materiales/${material._id}/descargar`;
    }
};

// Crear o actualizar el evento asociado a una votación.
const sincronizarEventoVotacion = async (votacion, usuarioAutorizado
) => {
    try {
        const datosEvento = {
            titulo: votacion.titulo,
            descripcion: votacion.descripcion || '',
            fecha: votacion.fechaInicio,
            lugar: '',
            modalidad: null,
            tipo: 'votacion',
            subsistema: null,
            institucion: votacion.institucion,
            creadoPorFK: usuarioAutorizado
                ?._id || votacion.creador
        };

        // Si la votación está finalizada, el evento vence
        // a las 00:00 del día siguiente en Uruguay.
        if (votacion.estado === 'finalizada') {
            const ahora = new Date();

            const fechaUruguay = new Date(
                ahora.toLocaleString('en-US', {
                    timeZone: 'America/Montevideo'
                })
            );

            fechaUruguay.setDate(fechaUruguay.getDate() + 1);
            fechaUruguay.setHours(0, 0, 0, 0);

            // Convertir la medianoche uruguaya a su instante UTC.
            const diferencia = ahora.getTime() -
                new Date(
                    ahora.toLocaleString('en-US', {
                        timeZone: 'America/Montevideo'
                    })
                ).getTime();

            datosEvento.fechaFin = new Date(
                fechaUruguay.getTime() + diferencia
            );
        } else {
            datosEvento.fechaFin = null;
        }

        const evento = await Evento.findOneAndUpdate(
            { votacionFK: votacion._id },
            {
                $set: datosEvento,
                $setOnInsert: {
                    votacionFK: votacion._id
                }
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }
        );

        return true;

    } catch (error) {
        return false;
    }
};

const crearNovedadCambioEtapa = async (
    votacion,
    usuarioAutorizado,
    titulo,
    contenido
) => {
    try {
        await Novedad.create({
            titulo,
            contenido,
            fechaEvento: new Date(),
            enlaceAccion: '/votaciones',
            textoEnlace: 'Consultar votación',
            votacionFK: votacion._id,
            creadoPorFK: usuarioAutorizado._id,
            publicada: true
        });

        return true;

    } catch (error) {
        console.error('Error al crear novedad:', error);
        return false;
    }
};


const obtenerUsuario = async (usuarioId) => {
    return Usuario.findById(usuarioId).select(
        'nombre apellido email rol institucion estado'
    );
};

// Obtener las instituciones en las que un docente tiene
// permisos administrativos por pertenecer a Mesas Permanentes.
const obtenerInstitucionesAdministrables = async (usuario) => {
    if (usuario.rol === 'admin') {
        return null; // null representa acceso global.
    }

    if (usuario.rol !== 'docente') {
        return [];
    }

    const mesas = await MesaPermanente.find({
        integrantes: usuario._id
    })
        .select('titulo')
        .lean();

    return mesas.map(mesa => mesa.titulo);
};


// Validar si un usuario puede administrar una votación concreta.
const validarPermisoAdministrarVotacion = async (
    req,
    res,
    votacion
) => {
    const usuario = await obtenerUsuario(req.user.id);

    if (!usuario || usuario.estado !== 'activo') {
        res.status(403).json({
            mensaje: 'Usuario no autorizado'
        });
        return null;
    }

    // Los administradores tienen acceso global.
    if (usuario.rol === 'admin') {
        return usuario;
    }

    // Los docentes solo administran las instituciones
    // correspondientes a sus Mesas Permanentes.
    if (usuario.rol === 'docente') {
        const perteneceAMesa = await MesaPermanente.exists({
            titulo: votacion.institucion,
            integrantes: usuario._id
        });

        if (perteneceAMesa) {
            return usuario;
        }
    }

    res.status(403).json({
        mensaje: 'No tenés permisos para administrar votaciones de esta institución'
    });

    return null;
};

// Verificar si un usuario puede crear una votación
// para la institución seleccionada.
const validarPermisoCrearVotacion = async (
    usuarioId,
    institucion
) => {
    const usuario = await obtenerUsuario(usuarioId);

    if (!usuario || usuario.estado !== 'activo') {
        return {
            autorizado: false,
            usuario: null,
            mensaje: 'Usuario no autorizado'
        };
    }

    // Los usuarioAutorizado conservan sus permisos actuales.
    if (usuario.rol === 'admin') {
        return {
            autorizado: true,
            usuario
        };
    }

    // Los docentes necesitan pertenecer a la mesa
    // permanente correspondiente a la institución.
    if (usuario.rol === 'docente') {
        const perteneceAMesa = await MesaPermanente.exists({
            titulo: institucion,
            integrantes: usuario._id
        });

        if (!perteneceAMesa) {
            return {
                autorizado: false,
                usuario,
                mensaje: 'No pertenecés a una Mesa Permanente habilitada para crear votaciones en esta institución'
            };
        }

        return {
            autorizado: true,
            usuario
        };
    }

    return {
        autorizado: false,
        usuario,
        mensaje: 'No tenés permisos para crear votaciones'
    };
};

const validarPuntos = (puntos) => {
    if (
        !Array.isArray(puntos) ||
        puntos.length === 0 ||
        !puntos.every(punto =>
            typeof punto.texto === 'string' &&
            punto.texto.trim().length > 0
        )
    ) {
        return null;
    }

    return puntos.map(punto => ({
        texto: punto.texto.trim(),
        descripcion: typeof punto.descripcion === 'string'
            ? punto.descripcion.trim()
            : ''
    }));
};

const obtenerVotacionPorId
    = async (id) => {
        return Votacion.findById(id);
    };

// 1. CREAR UNA VOTACIÓN
// 1. CREAR UNA VOTACIÓN
export const crearVotacion = async (req, res) => {
    try {
        const {
            titulo,
            descripcion,
            institucion,
            fechaInicio
        } = req.body;

        // Validar título.
        if (typeof titulo !== 'string' || !titulo.trim()) {
            await limpiarArchivosSubidos(req);

            return res.status(400).json({
                mensaje: 'El título es obligatorio'
            });
        }

        // Validar institución.
        if (
            typeof institucion !== 'string' ||
            !institucion.trim()
        ) {
            await limpiarArchivosSubidos(req);

            return res.status(400).json({
                mensaje: 'Debes seleccionar una institución'
            });
        }

        const institucionSeleccionada = institucion.trim();

        // Verificar permisos del usuario para esa institución.
        const autorizacion = await validarPermisoCrearVotacion(
            req.user.id,
            institucionSeleccionada
        );

        if (!autorizacion.autorizado) {
            await limpiarArchivosSubidos(req);

            return res.status(403).json({
                mensaje: autorizacion.mensaje
            });
        }

        const creador = autorizacion.usuario;

        // Comprobar que la institución exista.
        const institucionExiste = await Usuario.exists({
            institucion: institucionSeleccionada
        });

        if (!institucionExiste) {
            await limpiarArchivosSubidos(req);

            return res.status(400).json({
                mensaje: 'La institución seleccionada no existe'
            });
        }

        // Validar puntos.
        const puntos = interpretarJSON(req.body.puntos);
        const puntosValidados = validarPuntos(puntos);

        if (!puntosValidados) {
            await limpiarArchivosSubidos(req);

            return res.status(400).json({
                mensaje: 'Debes agregar al menos un punto válido'
            });
        }

        // Validar fecha.
        const fechaValidada = validarFechaInicio(fechaInicio);

        if (!fechaValidada) {
            await limpiarArchivosSubidos(req);

            return res.status(400).json({
                mensaje: 'La fecha de inicio no es válida'
            });
        }

        // Preparar materiales adjuntos.
        const materiales = prepararMateriales(req.files || []);

        // Crear votación.
        const votacion = new Votacion({
            titulo: titulo.trim(),
            descripcion: descripcion || '',
            institucion: institucionSeleccionada,
            materiales,
            puntos: puntosValidados,
            fechaInicio: fechaValidada,
            estado: 'preparacion',
            creador: creador._id
        });

        actualizarUrlsMateriales(votacion);

        await votacion.save();

        // Crear o sincronizar el evento asociado.
        const eventoSincronizado = await sincronizarEventoVotacion(
            votacion,
            creador
        );

        return res.status(201).json({
            mensaje: 'Votación creada correctamente',
            votacion,
            eventoSincronizado
        });

    } catch {
        await limpiarArchivosSubidos(req);

        return res.status(500).json({
            mensaje: 'Error al crear la votación'
        });
    }
};


// 2. LISTAR VOTACIONES
export const listarVotaciones = async (req, res) => {
    try {
        const usuario = await obtenerUsuario(req.user.id);

        if (!usuario || usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'Usuario no autorizado'
            });
        }

        const {
            estado,
            institucion,
            excluirFinalizadas
        } = req.query;

        const filtros = {};

        if (usuario.rol === 'admin') {
            if (institucion) {
                filtros.institucion = institucion;
            }
        } else {
            const institucionesAdministrables =
                await obtenerInstitucionesAdministrables(usuario);

            const institucionesVisibles = [
                ...new Set([
                    usuario.institucion,
                    ...(institucionesAdministrables || [])
                ].filter(Boolean))
            ];

            filtros.$or = [
                ...(institucionesVisibles.length
                    ? [{ institucion: { $in: institucionesVisibles } }]
                    : []),
                { estado: 'finalizada' }
            ];
        }

        if (estado) {
            filtros.estado = estado;
        }

        if (excluirFinalizadas === 'true') {
            filtros.estado = { $ne: 'finalizada' };
        }

        const votaciones = await Votacion.find(filtros)
            .populate('creador', 'nombre apellido')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            total: votaciones.length,
            votaciones
        });

    } catch {
        return res.status(500).json({
            mensaje: 'Error al obtener las votaciones'
        });
    }
};


// 3. CONSULTAR UNA VOTACIÓN
export const obtenerVotacion = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'ID de votación inválido'
            });
        }

        const usuario = await Usuario.findById(req.user.id)
            .select('nombre apellido email rol institucion estado')
            .lean();

        if (!usuario || usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'Usuario no autorizado'
            });
        }

        const votacion = await Votacion.findById(id)
            .select(
                'titulo descripcion institucion materiales puntos estado fechaInicio creador createdAt updatedAt'
            )
            .populate('creador', 'nombre apellido')
            .lean();

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'Votación no encontrada'
            });
        }

        // Las votaciones no finalizadas siguen siendo privadas
        // para los usuarios de otras instituciones.
        if (
            usuario.rol !== 'admin' &&
            votacion.estado !== 'finalizada'
        ) {
            const perteneceAMesa = await MesaPermanente.exists({
                titulo: votacion.institucion,
                integrantes: usuario._id
            });

            const perteneceASuInstitucion =
                String(votacion.institucion) === String(usuario.institucion);

            if (!perteneceASuInstitucion && !perteneceAMesa) {
                return res.status(404).json({
                    mensaje: 'Votación no encontrada'
                });
            }
        }

        return res.status(200).json({ votacion });

    } catch {
        return res.status(500).json({
            mensaje: 'Error al obtener la votación'
        });
    }
};



// 4. EDITAR UNA VOTACIÓN

export const editarVotacion = async (req, res) => {
    let rutasNuevas = (req.files || []).map(archivo => archivo.path);
    let rutasParaEliminar = [];

    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            await limpiarArchivosSubidos(req);

            return res.status(400).json({
                mensaje: 'ID de votación inválido'
            });
        }

        const votacion = await obtenerVotacionPorId
            (id);

        if (!votacion) {
            await limpiarArchivosSubidos(req);

            return res.status(404).json({
                mensaje: 'Votación no encontrada'
            });
        }

        const usuarioAutorizado = await validarPermisoAdministrarVotacion(
            req,
            res,
            votacion
        );

        if (!usuarioAutorizado) {
            await limpiarArchivosSubidos(req);
            return;
        }

        if (!['preparacion', 'trabajo_mesas'].includes(votacion.estado)) {
            await limpiarArchivosSubidos(req);

            return res.status(400).json({
                mensaje: 'No se puede editar una votación en esta etapa'
            });
        }

        const titulo = req.body.titulo;
        const descripcion = req.body.descripcion;
        const institucion = req.body.institucion;
        const fechaInicio = req.body.fechaInicio;
        const puntos = interpretarJSON(req.body.puntos);

        // Durante el trabajo de mesas solamente se pueden agregar puntos.
        if (votacion.estado === 'trabajo_mesas') {
            if (
                req.files?.length ||
                institucion !== undefined ||
                titulo !== undefined ||
                descripcion !== undefined ||
                fechaInicio !== undefined ||
                req.body.materialesConservar !== undefined
            ) {
                await limpiarArchivosSubidos(req);

                return res.status(400).json({
                    mensaje: 'Durante el trabajo de mesas solo se pueden agregar puntos'
                });
            }

            if (puntos !== undefined) {
                if (!Array.isArray(puntos)) {
                    return res.status(400).json({
                        mensaje: 'El listado de puntos no es válido'
                    });
                }

                const actuales = votacion.puntos.map(punto => ({
                    id: punto._id.toString(),
                    texto: punto.texto,
                    descripcion: punto.descripcion || ''
                }));

                if (puntos.length < actuales.length) {
                    return res.status(400).json({
                        mensaje: 'No se pueden eliminar puntos durante el trabajo de mesas'
                    });
                }

                for (let i = 0; i < actuales.length; i++) {
                    const punto = puntos[i];

                    if (
                        String(punto._id) !== actuales[i].id ||
                        punto.texto !== actuales[i].texto ||
                        (punto.descripcion || '') !== actuales[i].descripcion
                    ) {
                        return res.status(400).json({
                            mensaje: 'Los puntos existentes no se pueden modificar durante el trabajo de mesas'
                        });
                    }
                }

                const nuevos = puntos.slice(actuales.length);

                if (nuevos.some(punto =>
                    typeof punto.texto !== 'string' ||
                    !punto.texto.trim()
                )) {
                    return res.status(400).json({
                        mensaje: 'Todos los puntos nuevos deben tener un texto'
                    });
                }

                for (const punto of nuevos) {
                    votacion.puntos.push({
                        texto: punto.texto.trim(),
                        descripcion: punto.descripcion || ''
                    });
                }
            }

            await votacion.save();

            return res.status(200).json({
                mensaje: 'Puntos agregados correctamente',
                votacion
            });
        }

        // Desde aquí la votación está en preparación.

        if (titulo !== undefined) {
            if (typeof titulo !== 'string' || !titulo.trim()) {
                await limpiarArchivosSubidos(req);

                return res.status(400).json({
                    mensaje: 'El título no puede estar vacío'
                });
            }

            votacion.titulo = titulo.trim();
        }

        if (descripcion !== undefined) {
            votacion.descripcion = descripcion;
        }

        if (institucion !== undefined) {
            if (typeof institucion !== 'string' || !institucion.trim()) {
                await limpiarArchivosSubidos(req);

                return res.status(400).json({
                    mensaje: 'Debes seleccionar una institución'
                });
            }

            const institucionExiste = await Usuario.exists({
                institucion: institucion.trim()
            });

            if (usuarioAutorizado.rol !== 'admin') {
                const perteneceAMesa = await MesaPermanente.exists({
                    titulo: institucion.trim(),
                    integrantes: usuarioAutorizado._id
                });

                if (!perteneceAMesa) {
                    await limpiarArchivosSubidos(req);

                    return res.status(403).json({
                        mensaje: 'No podés cambiar la votación a una institución que no administrás'
                    });
                }
            }

            if (!institucionExiste) {
                await limpiarArchivosSubidos(req);

                return res.status(400).json({
                    mensaje: 'La institución seleccionada no existe'
                });
            }

            const mesas = await Mesa.find({
                votacionId: votacion._id
            }).select('integrantes');

            const idsIntegrantes = [
                ...new Set(
                    mesas.flatMap(mesa =>
                        mesa.integrantes.map(id => id.toString())
                    )
                )
            ];

            if (idsIntegrantes.length) {
                const docentes = await Usuario.find({
                    _id: { $in: idsIntegrantes },
                    rol: 'docente',
                    estado: 'activo',
                    institucion: institucion.trim()
                }).select('_id');

                if (docentes.length !== idsIntegrantes.length) {
                    await limpiarArchivosSubidos(req);

                    return res.status(400).json({
                        mensaje: 'No se puede cambiar la institución porque hay integrantes de mesas que no pertenecen a la nueva institución'
                    });
                }
            }

            votacion.institucion = institucion.trim();
        }

        // Actualizar los puntos.
        if (puntos !== undefined) {
            const puntosValidados = validarPuntos(puntos);

            if (!puntosValidados) {
                await limpiarArchivosSubidos(req);

                return res.status(400).json({
                    mensaje: 'Debes proporcionar al menos un punto válido'
                });
            }

            const mesas = await Mesa.find({
                votacionId: votacion._id
            }).select('puntosAsignados');

            const idsAsignados = new Set(
                mesas.flatMap(mesa =>
                    mesa.puntosAsignados.map(id => id.toString())
                )
            );

            const idsNuevos = new Set(
                puntos
                    .filter(punto => punto._id)
                    .map(punto => String(punto._id))
            );

            for (const idAsignado of idsAsignados) {
                if (!idsNuevos.has(idAsignado)) {
                    await limpiarArchivosSubidos(req);

                    return res.status(400).json({
                        mensaje: 'No se puede eliminar un punto que ya está asignado a una mesa'
                    });
                }
            }

            votacion.puntos = puntos.map(punto => ({
                ...(punto._id &&
                    mongoose.Types.ObjectId.isValid(punto._id)
                    ? { _id: punto._id }
                    : {}),
                texto: punto.texto.trim(),
                descripcion: punto.descripcion || ''
            }));
        }

        // Actualizar fecha de inicio.
        if (fechaInicio !== undefined) {
            const fechaValidada = validarFechaInicio(fechaInicio);

            if (!fechaValidada) {
                await limpiarArchivosSubidos(req);

                return res.status(400).json({
                    mensaje: 'La fecha de inicio no es válida'
                });
            }

            votacion.fechaInicio = fechaValidada;
        }

        // Conservar únicamente los adjuntos indicados.
        const idsConservar = interpretarJSON(
            req.body.materialesConservar,
            votacion.materiales.map(material => material._id.toString())
        );

        if (
            !Array.isArray(idsConservar) ||
            !idsConservar.every(idMaterial =>
                mongoose.Types.ObjectId.isValid(idMaterial)
            )
        ) {
            await limpiarArchivosSubidos(req);

            return res.status(400).json({
                mensaje: 'La lista de materiales a conservar no es válida'
            });
        }

        const idsUnicos = new Set(idsConservar.map(String));

        if (idsUnicos.size !== idsConservar.length) {
            await limpiarArchivosSubidos(req);

            return res.status(400).json({
                mensaje: 'Hay materiales repetidos en la lista'
            });
        }

        const materialesActuales = votacion.materiales;
        const materialesConservar = materialesActuales.filter(material =>
            idsUnicos.has(material._id.toString())
        );

        if (materialesConservar.length !== idsUnicos.size) {
            await limpiarArchivosSubidos(req);

            return res.status(400).json({
                mensaje: 'Uno o más materiales que intentas conservar no pertenecen a esta votación'
            });
        }

        rutasParaEliminar = materialesActuales
            .filter(material =>
                !idsUnicos.has(material._id.toString())
            )
            .map(material => material.ubicacionArchivo)
            .filter(Boolean);

        const materialesNuevos = prepararMateriales(req.files || []);

        votacion.materiales = [
            ...materialesConservar,
            ...materialesNuevos
        ];

        actualizarUrlsMateriales(votacion);

        await votacion.save();

        const eventoSincronizado = await sincronizarEventoVotacion(
            votacion,
            usuarioAutorizado
        );

        // Solo borrar los archivos antiguos después de guardar correctamente.
        await eliminarArchivosFisicos(rutasParaEliminar);

        rutasNuevas = [];

        return res.status(200).json({
            mensaje: 'Votación actualizada correctamente',
            votacion,
            eventoSincronizado
        });

    } catch {
        await eliminarArchivosFisicos(rutasNuevas);

        return res.status(500).json({
            mensaje: 'Error al actualizar la votación'
        });
    }
};




// 5. INICIAR EL TRABAJO DE LAS MESAS
export const iniciarTrabajoMesas = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'ID de votación inválido'
            });
        }

        const votacion = await obtenerVotacionPorId
            (id);

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'Votación no encontrada'
            });
        }

        const usuarioAutorizado = await validarPermisoAdministrarVotacion(
            req,
            res,
            votacion
        );

        if (!usuarioAutorizado) return;

        if (votacion.estado !== 'preparacion') {
            return res.status(400).json({
                mensaje: 'La votación no está en preparación'
            });
        }

        // Obtener todas las mesas de la votación.
        const mesas = await Mesa.find({
            votacionId: votacion._id
        });

        if (mesas.length === 0) {
            return res.status(400).json({
                mensaje: 'Debes crear al menos una mesa antes de iniciar el trabajo de mesas'
            });
        }

        // Contabilizar cuántas veces se asignó cada punto.
        const asignaciones = new Map();

        for (const mesa of mesas) {
            for (const puntoId of mesa.puntosAsignados) {
                const idPunto = puntoId.toString();

                asignaciones.set(
                    idPunto,
                    (asignaciones.get(idPunto) || 0) + 1
                );
            }
        }

        const puntosSinAsignar = [];
        const puntosDuplicados = [];

        for (const punto of votacion.puntos) {
            const idPunto = punto._id.toString();
            const cantidad = asignaciones.get(idPunto) || 0;

            if (cantidad === 0) {
                puntosSinAsignar.push(punto.texto);
            }

            if (cantidad > 1) {
                puntosDuplicados.push(punto.texto);
            }
        }

        const idsPuntosValidos = new Set(
            votacion.puntos.map(punto => punto._id.toString())
        );

        const puntosInvalidos = [];

        for (const idPunto of asignaciones.keys()) {
            if (!idsPuntosValidos.has(idPunto)) {
                puntosInvalidos.push(idPunto);
            }
        }

        if (
            puntosSinAsignar.length > 0 ||
            puntosDuplicados.length > 0 ||
            puntosInvalidos.length > 0
        ) {
            return res.status(400).json({
                mensaje: 'No se puede iniciar el trabajo de mesas porque hay puntos pendientes de asignación',
                puntosSinAsignar,
                puntosDuplicados,
                puntosInvalidos
            });
        }


        votacion.estado = 'trabajo_mesas';
        await votacion.save();

        const eventoSincronizado = await sincronizarEventoVotacion(
            votacion,
            usuarioAutorizado

        );

        const novedadCreada = await crearNovedadCambioEtapa(
            votacion,
            usuarioAutorizado
            ,
            `Comenzó el trabajo de mesas: ${votacion.titulo}`,
            `La votación de ${votacion.institucion} pasó a la etapa de trabajo de mesas. Los integrantes de las mesas ya pueden trabajar en los puntos asignados y presentar sus documentos.`
        );

        return res.status(200).json({
            mensaje: 'Se inició el trabajo de las mesas',
            votacion,
            novedadCreada,
            eventoSincronizado
        });


    } catch {
        return res.status(500).json({
            mensaje: 'Error al iniciar el trabajo de las mesas'
        });
    }
};


// 6. INICIAR LA VOTACIÓN GENERAL
export const iniciarVotacion = async (req, res) => {
    try {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'ID de votación inválido'
            });
        }

        const votacion = await obtenerVotacionPorId
            (id);

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'Votación no encontrada'
            });
        }

        const usuarioAutorizado = await validarPermisoAdministrarVotacion(
            req,
            res,
            votacion
        );

        if (!usuarioAutorizado) return;

        if (votacion.estado !== 'trabajo_mesas') {
            return res.status(400).json({
                mensaje: 'La votación debe estar en la etapa de trabajo de mesas'
            });
        }

        // Obtener todas las mesas de la votación.
        const mesas = await Mesa.find({
            votacionId: votacion._id
        }).select('nombre documentoPDF puntosAsignados');

        if (mesas.length === 0) {
            return res.status(400).json({
                mensaje: 'La votación no tiene mesas creadas'
            });
        }

        // =========================================
        // 1. COMPROBAR QUE TODOS LOS PUNTOS
        //    ESTÉN ASIGNADOS A UNA ÚNICA MESA.
        // =========================================

        const asignaciones = new Map();

        for (const mesa of mesas) {
            for (const puntoId of mesa.puntosAsignados) {
                const idPunto = puntoId.toString();

                asignaciones.set(
                    idPunto,
                    (asignaciones.get(idPunto) || 0) + 1
                );
            }
        }

        const puntosSinAsignar = [];
        const puntosDuplicados = [];

        const idsPuntosValidos = new Set(
            votacion.puntos.map(punto => punto._id.toString())
        );

        for (const punto of votacion.puntos) {
            const idPunto = punto._id.toString();
            const cantidad = asignaciones.get(idPunto) || 0;

            if (cantidad === 0) {
                puntosSinAsignar.push(punto.texto);
            }

            if (cantidad > 1) {
                puntosDuplicados.push(punto.texto);
            }
        }

        // Detectar asignaciones que ya no corresponden
        // a ningún punto existente en la votación.
        const puntosInvalidos = [];

        for (const idPunto of asignaciones.keys()) {
            if (!idsPuntosValidos.has(idPunto)) {
                puntosInvalidos.push(idPunto);
            }
        }

        // =========================================
        // 2. COMPROBAR QUE TODAS LAS MESAS
        //    HAYAN ENTREGADO SU PDF.
        // =========================================

        const mesasPendientes = mesas
            .filter(mesa =>
                !mesa.documentoPDF ||
                !mesa.documentoPDF.ubicacionArchivo
            )
            .map(mesa => mesa.nombre);

        // =========================================
        // 3. IMPEDIR EL INICIO SI HAY PENDIENTES.
        // =========================================

        if (
            puntosSinAsignar.length > 0 ||
            puntosDuplicados.length > 0 ||
            puntosInvalidos.length > 0 ||
            mesasPendientes.length > 0
        ) {
            return res.status(400).json({
                mensaje: 'No se puede iniciar la votación. Hay tareas pendientes en el trabajo de mesas.',
                mesasPendientes,
                puntosSinAsignar,
                puntosDuplicados,
                puntosInvalidos
            });
        }

        // =========================================
        // 4. COMPROBAR EL PERÍODO DE VOTACIÓN.
        // =========================================

        const ahora = new Date();

        if (ahora < votacion.fechaInicio) {
            return res.status(400).json({
                mensaje: 'La votación no puede iniciarse antes de la fecha establecida',
                fechaInicio: votacion.fechaInicio
            });
        }

        // =========================================
        // 5. INICIAR LA VOTACIÓN GENERAL.
        // =========================================


        votacion.estado = 'votacion';
        await votacion.save();

        const eventoSincronizado = await sincronizarEventoVotacion(
            votacion,
            usuarioAutorizado

        );

        const novedadCreada = await crearNovedadCambioEtapa(
            votacion,
            usuarioAutorizado
            ,
            `Votación habilitada: ${votacion.titulo}`,
            `La votación de ${votacion.institucion} ya se encuentra habilitada para recibir votos. Los docentes de la institución pueden ingresar y registrar su participación.`
        );

        return res.status(200).json({
            mensaje: 'La votación general fue habilitada correctamente',
            votacion,
            novedadCreada,
            eventoSincronizado
        });


    } catch {
        return res.status(500).json({
            mensaje: 'Error al iniciar la votación general'
        });
    }
};




export const finalizarVotacion = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'ID de votación inválido'
            });
        }

        const votacion = await obtenerVotacionPorId(id);

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'Votación no encontrada'
            });
        }

        const usuarioAutorizado = await validarPermisoAdministrarVotacion(
            req,
            res,
            votacion
        );

        if (!usuarioAutorizado) return;

        if (votacion.estado !== 'votacion') {
            return res.status(400).json({
                mensaje: 'Solo se pueden finalizar votaciones en curso'
            });
        }

        const docentes = await Usuario.find({
            institucion: votacion.institucion,
            rol: 'docente',
            estado: 'activo'
        }).select('_id nombre apellido');

        const totalDocentes = docentes.length;
        const totalPuntos = votacion.puntos.length;

        if (totalDocentes === 0) {
            return res.status(400).json({
                mensaje: 'No se puede finalizar la votación porque no hay docentes habilitados en esta institución'
            });
        }

        if (totalPuntos === 0) {
            return res.status(400).json({
                mensaje: 'No se puede finalizar una votación sin puntos'
            });
        }

        const idsDocentes = docentes.map(docente => docente._id);
        const idsPuntos = votacion.puntos.map(punto => punto._id);

        // Consultar los votos reales de los docentes habilitados.
        const votos = await Voto.find({
            votacionIdFK: votacion._id,
            usuarioIdFK: { $in: idsDocentes },
            puntoIdFK: { $in: idsPuntos }
        })
            .select('usuarioIdFK puntoIdFK')
            .lean();

        // Registrar los puntos votados por cada docente.
        const puntosVotadosPorDocente = new Map();

        for (const voto of votos) {
            const usuarioId = String(voto.usuarioIdFK);
            const puntoId = String(voto.puntoIdFK);

            if (!puntosVotadosPorDocente.has(usuarioId)) {
                puntosVotadosPorDocente.set(usuarioId, new Set());
            }

            puntosVotadosPorDocente.get(usuarioId).add(puntoId);
        }

        // Identificar docentes que todavía tienen puntos pendientes.
        const docentesPendientes = [];

        for (const docente of docentes) {
            const puntosVotados =
                puntosVotadosPorDocente.get(String(docente._id)) ||
                new Set();

            const puntosPendientes = votacion.puntos
                .filter(punto =>
                    !puntosVotados.has(String(punto._id))
                )
                .map(punto => ({
                    puntoId: punto._id,
                    texto: punto.texto
                }));

            if (puntosPendientes.length > 0) {
                docentesPendientes.push({
                    docenteId: docente._id,
                    nombre: `${docente.nombre || ''} ${docente.apellido || ''}`.trim(),
                    puntosPendientes
                });
            }
        }

        const totalIncompletos = docentesPendientes.length;
        const totalCompletaron = totalDocentes - totalIncompletos;

        // Calcular participación individual por punto.
        const resumenPorPunto = votacion.puntos.map(punto => {
            const usuariosQueVotaron = new Set(
                votos
                    .filter(voto =>
                        String(voto.puntoIdFK) === String(punto._id)
                    )
                    .map(voto => String(voto.usuarioIdFK))
            );

            const totalVotaron = usuariosQueVotaron.size;

            return {
                puntoId: punto._id,
                texto: punto.texto,
                totalDocentes,
                totalVotaron,
                faltanVotar: totalDocentes - totalVotaron,
                porcentajeParticipacion: Number(
                    ((totalVotaron / totalDocentes) * 100).toFixed(2)
                )
            };
        });

        // No permitir finalizar mientras algún docente tenga
        // al menos un punto pendiente.
        if (totalIncompletos > 0) {
            return res.status(400).json({
                mensaje: 'No se puede finalizar la votación porque hay docentes que todavía no votaron todos los puntos',
                totalDocentes,
                totalCompletaron,
                totalIncompletos,
                resumenPorPunto,
                docentesPendientes
            });
        }

        votacion.estado = 'finalizada';
        await votacion.save();

        const eventoSincronizado = await sincronizarEventoVotacion(
            votacion,
            usuarioAutorizado
        );

        const novedadCreada = await crearNovedadCambioEtapa(
            votacion,
            usuarioAutorizado,
            `Finalizó la votación: ${votacion.titulo}`,
            `La votación de ${votacion.institucion} ha finalizado. Los resultados ya se encuentran disponibles para su consulta.`
        );

        return res.status(200).json({
            mensaje: 'Votación finalizada correctamente',
            votacion,
            totalDocentes,
            totalCompletaron,
            totalIncompletos,
            resumenPorPunto,
            novedadCreada,
            eventoSincronizado
        });

    } catch (error) {
        console.error('Error al finalizar la votación:', error);

        return res.status(500).json({
            mensaje: 'Error al finalizar la votación'
        });
    }
};



export const obtenerResultados = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'ID de votación inválido'
            });
        }

        const usuario = await obtenerUsuario(req.user.id);

        if (!usuario || usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'Usuario no autorizado'
            });
        }

        const votacion = await Votacion.findById(id);

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'Votación no encontrada'
            });
        }

        // Los resultados solamente se muestran al finalizar.
        if (votacion.estado !== 'finalizada') {
            return res.status(403).json({
                mensaje: 'Los resultados estarán disponibles cuando finalice la votación'
            });
        }

        // Obtener el padrón electoral de la institución.
        const docentes = await Usuario.find({
            institucion: votacion.institucion,
            rol: 'docente',
            estado: 'activo'
        }).select('_id');

        const idsDocentes = docentes.map(docente => docente._id);
        const idsPuntos = votacion.puntos.map(punto => punto._id);

        const totalDocentesHabilitados = docentes.length;

        // Obtener todos los votos válidos de los docentes habilitados.
        const votos = totalDocentesHabilitados > 0
            ? await Voto.find({
                votacionIdFK: votacion._id,
                usuarioIdFK: { $in: idsDocentes },
                puntoIdFK: { $in: idsPuntos }
            })
                .select('usuarioIdFK puntoIdFK opcionId fechaVoto')
                .lean()
            : [];

        // Agrupar los puntos votados por docente.
        const puntosPorDocente = new Map();

        for (const voto of votos) {
            const usuarioId = String(voto.usuarioIdFK);
            const puntoId = String(voto.puntoIdFK);

            if (!puntosPorDocente.has(usuarioId)) {
                puntosPorDocente.set(usuarioId, new Set());
            }

            puntosPorDocente.get(usuarioId).add(puntoId);
        }

        // Calcular cuántos docentes completaron todos los puntos.
        let totalCompletaron = 0;

        for (const docenteId of idsDocentes) {
            const puntosVotados =
                puntosPorDocente.get(String(docenteId)) || new Set();

            const completo = votacion.puntos.every(punto =>
                puntosVotados.has(String(punto._id))
            );

            if (completo) {
                totalCompletaron++;
            }
        }

        const totalIncompletos =
            totalDocentesHabilitados - totalCompletaron;

        const opcionesDisponibles = [
            { id: 'favor', texto: 'Favor' },
            { id: 'contra', texto: 'Contra' },
            { id: 'abstencion', texto: 'Abstención' }
        ];

        // Calcular resultados independientes para cada punto.
        const resultados = votacion.puntos.map(punto => {
            const votosDelPunto = votos.filter(voto =>
                String(voto.puntoIdFK) === String(punto._id)
            );

            // Un docente cuenta una sola vez por punto.
            const votosPorDocente = new Map();

            for (const voto of votosDelPunto) {
                const usuarioId = String(voto.usuarioIdFK);

                if (!votosPorDocente.has(usuarioId)) {
                    votosPorDocente.set(usuarioId, voto.opcionId);
                }
            }

            const totalVotosEmitidos = votosPorDocente.size;

            const opciones = opcionesDisponibles.map(opcion => {
                let cantidadVotos = 0;

                for (const opcionVotada of votosPorDocente.values()) {
                    if (opcionVotada === opcion.id) {
                        cantidadVotos++;
                    }
                }

                return {
                    opcionId: opcion.id,
                    texto: opcion.texto,
                    cantidadVotos,
                    porcentaje: totalVotosEmitidos > 0
                        ? Number(
                            ((cantidadVotos / totalVotosEmitidos) * 100).toFixed(2)
                        )
                        : 0
                };
            });

            return {
                puntoId: punto._id,
                texto: punto.texto,

                totalDocentes: totalDocentesHabilitados,

                totalVotaron: totalVotosEmitidos,

                faltanVotar: Math.max(
                    totalDocentesHabilitados - totalVotosEmitidos,
                    0
                ),

                porcentajeParticipacion: totalDocentesHabilitados > 0
                    ? Number(
                        ((totalVotosEmitidos / totalDocentesHabilitados) * 100).toFixed(2)
                    )
                    : 0,

                totalVotosEmitidos,
                opciones
            };
        });

        const totalVotosEmitidos = resultados.reduce(
            (total, punto) => total + punto.totalVotosEmitidos,
            0
        );

        return res.status(200).json({
            votacion: votacion.titulo,
            estado: votacion.estado,

            totalDocentes: totalDocentesHabilitados,
            totalDocentesHabilitados,

            totalCompletaron,
            totalIncompletos,

            totalPuntos: votacion.puntos.length,
            totalVotosEmitidos,

            resultados
        });

    } catch (error) {
        console.error('Error al obtener los resultados:', error);

        return res.status(500).json({
            mensaje: 'Error al obtener los resultados'
        });
    }
};

// --------------------------------------------------
// 9. VOLVER UNA VOTACIÓN A PREPARACIÓN
// --------------------------------------------------

export const revertirPreparacion = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'ID de votación inválido'
            });
        }

        const votacion = await Votacion.findById(id);

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'Votación no encontrada'
            });
        }

        const usuarioAutorizado = await validarPermisoAdministrarVotacion(
            req,
            res,
            votacion
        );

        if (!usuarioAutorizado) return;

        if (votacion.estado !== 'trabajo_mesas') {
            return res.status(400).json({
                mensaje: 'Solo se puede volver a preparación desde el trabajo de mesas'
            });
        }

        votacion.estado = 'preparacion';

        await votacion.save();

        return res.status(200).json({
            mensaje: 'La votación volvió a preparación correctamente',
            votacion
        });

    } catch (error) {
        console.error('Error al revertir la votación:', error);

        return res.status(500).json({
            mensaje: 'Error al volver la votación a preparación'
        });
    }
};


// --------------------------------------------------
// 10. ELIMINAR UNA VOTACIÓN
// --------------------------------------------------

export const eliminarVotacion = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'ID de votación inválido'
            });
        }

        // Obtener la votación para comprobar la autorización.
        const votacionParaAutorizar = await Votacion.findById(id);

        if (!votacionParaAutorizar) {
            return res.status(404).json({
                mensaje: 'Votación no encontrada'
            });
        }

        const usuarioAutorizado = await validarPermisoAdministrarVotacion(
            req,
            res,
            votacionParaAutorizar
        );

        if (!usuarioAutorizado) return;

        let archivosPDF = [];
        let archivosMateriales = [];

        await session.withTransaction(async () => {
            const votacion = await Votacion.findById(id).session(session);

            if (!votacion) {
                const error = new Error('Votación no encontrada');
                error.statusCode = 404;
                throw error;
            }

            // Continúa aquí el contenido actual de la transacción.

            if (votacion.estado !== 'preparacion') {
                const error = new Error(
                    'Solo se pueden eliminar votaciones en preparación'
                );
                error.statusCode = 400;
                throw error;
            }

            archivosMateriales = votacion.materiales
                .map(material => material.ubicacionArchivo)
                .filter(Boolean);

            // Obtener las rutas de los PDF antes de eliminar las mesas.
            const mesas = await Mesa.find({
                votacionId: votacion._id
            })
                .select('documentoPDF.ubicacionArchivo')
                .session(session);

            archivosPDF = mesas
                .map(mesa => mesa.documentoPDF?.ubicacionArchivo)
                .filter(Boolean);

            // Eliminar los votos registrados.
            await Voto.deleteMany({
                votacionIdFK: votacion._id
            }).session(session);

            // Eliminar los registros de participación.
            await ParticipacionVoto.deleteMany({
                votacionIdFK: votacion._id
            }).session(session);

            // Eliminar todas las mesas de la votación.
            await Mesa.deleteMany({
                votacionId: votacion._id
            }).session(session);

            // Eliminar el evento asociado.
            await Evento.deleteOne({
                votacionFK: votacion._id
            }).session(session);

            // Eliminar la votación.
            await Votacion.deleteOne({
                _id: votacion._id
            }).session(session);
        });

        // Una vez confirmada la eliminación en MongoDB,
        // eliminar los archivos físicos de los PDF.
        for (const archivo of archivosPDF) {
            try {
                await fs.unlink(archivo);
            } catch (errorArchivo) {
                if (errorArchivo.code !== 'ENOENT') {
                    continue;
                }
            }
        }

        await eliminarArchivosFisicos(archivosMateriales);

        return res.status(200).json({
            mensaje: 'Votación y datos relacionados eliminados correctamente'
        });

    } catch (error) {
        return res.status(error.statusCode || 500).json({
            mensaje: error.statusCode
                ? error.message
                : 'Error al eliminar la votación'
        });

    } finally {
        await session.endSession();
    }
};

// DESCARGAR UN MATERIAL DE UNA VOTACIÓN
export const descargarMaterialVotacion = async (req, res) => {
    try {
        const resultado = await obtenerMaterialAutorizado(req, res);

        if (!resultado) return;

        const { material, ruta } = resultado;

        return res.download(
            ruta,
            material.nombreOriginal,
            error => {
                if (error && !res.headersSent) {
                    res.status(500).json({
                        mensaje: 'Error al descargar el archivo'
                    });
                }
            }
        );

    } catch {
        return res.status(500).json({
            mensaje: 'Error al obtener el archivo'
        });
    }
};

// Verifica que el archivo pertenezca a la carpeta de adjuntos de votaciones.
const obtenerRutaMaterial = async (material) => {
    if (!material?.ubicacionArchivo) return null;

    const carpeta = path.resolve(
        process.cwd(),
        'uploads',
        'votaciones'
    );

    const ruta = path.resolve(material.ubicacionArchivo);

    // Evita que una ruta almacenada en la base de datos permita
    // acceder a archivos fuera de la carpeta de votaciones.
    if (!ruta.startsWith(carpeta + path.sep)) {
        return null;
    }

    try {
        await fs.access(ruta);
        return ruta;
    } catch {
        return null;
    }
};

// Obtener un adjunto de una votación, respetando la institución del usuario.
const obtenerMaterialAutorizado = async (req, res) => {
    const { id, materialId } = req.params;

    if (
        !mongoose.Types.ObjectId.isValid(id) ||
        !mongoose.Types.ObjectId.isValid(materialId)
    ) {
        res.status(400).json({
            mensaje: 'Identificador de votación o material inválido'
        });
        return null;
    }

    const usuario = await obtenerUsuario(req.user.id);

    if (!usuario || usuario.estado !== 'activo') {
        res.status(403).json({
            mensaje: 'Usuario no autorizado'
        });
        return null;
    }

    // Buscar la votación sin aplicar todavía el filtro institucional.
    const votacion = await Votacion.findById(id);

    if (!votacion) {
        res.status(404).json({
            mensaje: 'Votación no encontrada'
        });
        return null;
    }

    // Las votaciones no finalizadas siguen siendo privadas
    // para usuarios de otras instituciones.
    if (
        votacion.estado !== 'finalizada' &&
        String(votacion.institucion) !== String(usuario.institucion)
    ) {
        const perteneceAMesa = await MesaPermanente.exists({
            titulo: votacion.institucion,
            integrantes: usuario._id
        });

        if (!perteneceAMesa) {
            res.status(404).json({
                mensaje: 'Votación no encontrada'
            });
            return null;
        }
    }

    // Los materiales pertenecen a la propia votación.
    const material = votacion.materiales.id(materialId);

    if (!material) {
        res.status(404).json({
            mensaje: 'Material no encontrado'
        });
        return null;
    }

    const ruta = await obtenerRutaMaterial(material);

    if (!ruta) {
        res.status(404).json({
            mensaje: 'El archivo no está disponible en el servidor'
        });
        return null;
    }

    return { material, ruta };
};

// VISUALIZAR UN MATERIAL
export const visualizarMaterialVotacion = async (req, res) => {
    try {
        const resultado = await obtenerMaterialAutorizado(req, res);
        if (!resultado) return;

        const { material, ruta } = resultado;

        // Solo permitimos visualizar directamente PDF e imágenes.
        // Los documentos de Office se podrán descargar.
        const tiposVisualizables = [
            'application/pdf',
            'image/jpeg',
            'image/png',
            'image/gif',
            'image/webp'
        ];

        if (!tiposVisualizables.includes(material.mimeType)) {
            return res.status(415).json({
                mensaje: 'Este formato no permite visualización directa. Descargá el archivo para abrirlo.'
            });
        }

        const contenido = await fs.readFile(ruta);

        res.setHeader('Content-Type', material.mimeType);
        res.setHeader(
            'Content-Disposition',
            `inline; filename*=UTF-8''${encodeURIComponent(material.nombreOriginal)}`
        );
        res.setHeader('X-Content-Type-Options', 'nosniff');

        return res.status(200).send(contenido);

    } catch {
        return res.status(500).json({
            mensaje: 'Error al visualizar el material'
        });
    }
};