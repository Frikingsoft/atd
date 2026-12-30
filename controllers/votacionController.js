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
import Material from '../models/Material.js';
import {
    guardarArchivoGridFS,
    crearStreamDescargaGridFS,
    obtenerArchivoGridFS,
    eliminarArchivoGridFS
} from '../utils/gridfs.js';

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

// Validar fecha de inicio:
// - Debe existir.
// - Debe ser una fecha válida.
// - No puede ser anterior al día actual en Uruguay.
const validarFechaInicio = (fechaInicio) => {
    if (!fechaInicio) return null;

    let fecha;
    let fechaCalendario;

    // Los campos HTML de tipo date normalmente envían YYYY-MM-DD.
    if (
        typeof fechaInicio === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(fechaInicio)
    ) {
        const [anio, mes, dia] = fechaInicio.split('-').map(Number);

        // Comprobar que sea una fecha real del calendario.
        const fechaUTC = new Date(Date.UTC(anio, mes - 1, dia));

        if (
            fechaUTC.getUTCFullYear() !== anio ||
            fechaUTC.getUTCMonth() + 1 !== mes ||
            fechaUTC.getUTCDate() !== dia
        ) {
            return null;
        }

        fechaCalendario = fechaInicio;

        // Guardar al mediodía UTC para evitar que la fecha
        // cambie de día al visualizarla en Uruguay.
        fecha = new Date(Date.UTC(anio, mes - 1, dia, 15));
    } else {
        fecha = new Date(fechaInicio);

        if (Number.isNaN(fecha.getTime())) {
            return null;
        }

        fechaCalendario = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Montevideo',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).format(fecha);
    }

    // Obtener el día actual en Uruguay.
    const hoyUruguay = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Montevideo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(new Date());

    // Comparar fechas en formato YYYY-MM-DD.
    if (fechaCalendario < hoyUruguay) {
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

// --------------------------------------------------
// MATERIALES DE VOTACIONES - GRIDFS
// --------------------------------------------------

const eliminarArchivosFisicos = async (rutas = []) => {
    for (const ruta of rutas.filter(Boolean)) {
        try {
            await fs.unlink(ruta);
        } catch (error) {
            if (error.code !== 'ENOENT') {
                console.error('Error al eliminar archivo físico:', error);
            }
        }
    }
};

// Los archivos de Multer están en memoria.
// No hay archivos temporales en disco para limpiar.
const limpiarArchivosSubidos = async () => { };

// Crear documentos Material y almacenar sus binarios en GridFS.
const crearMaterialesVotacion = async (archivos, votacionId, usuarioId) => {
    const materialesCreados = [];

    try {
        for (const archivo of archivos) {

            // Primero guardar el archivo en GridFS.
            const archivoGuardado = await guardarArchivoGridFS(archivo);

            // Recuperar los datos devueltos por GridFS.
            const {
                gridFsId,
                nombreOriginal,
                extension,
                tipoArchivo,
                mimeType,
                tamano
            } = archivoGuardado;

            // Generar el identificador antes de crear el documento.
            const materialId = new mongoose.Types.ObjectId();

            // Crear el registro en MongoDB.
            const material = await Material.create({
                _id: materialId,
                titulo: nombreOriginal,
                descripcion: '',
                archivoUrl: `/api/votaciones/${votacionId}/materiales/${materialId}/descargar`,
                tipoArchivo,
                ubicacionArchivo: String(gridFsId),
                categoria: 'Votaciones',
                subidoPor: usuarioId,
                activo: true,
                fechaSubida: new Date(),
                votacionFK: votacionId,
                nombreOriginal,
                mimeType,
                extension,
                tamano,
                gridFsId
            });

            materialesCreados.push(material);
        }

        return materialesCreados;

    } catch (error) {
        // Limpiar los materiales que llegaron a crearse.
        await eliminarMaterialesGridFS(materialesCreados);
        throw error;
    }
};

// Eliminar documentos Material y sus respectivos binarios GridFS.
const eliminarMaterialesVotacion = async (idsMateriales = []) => {
    if (!idsMateriales.length) return;

    const materiales = await Material.find({
        _id: { $in: idsMateriales },
        votacionFK: { $exists: true, $ne: null }
    }).select('_id gridFsId');

    for (const material of materiales) {
        if (material.gridFsId) {
            try {
                await eliminarArchivoGridFS(material.gridFsId);
            } catch (error) {
                console.error(
                    'Error al eliminar archivo GridFS:',
                    material.gridFsId,
                    error
                );
            }
        }
    }

    await Material.deleteMany({
        _id: { $in: materiales.map(material => material._id) },
        votacionFK: { $exists: true, $ne: null }
    });
};

// Actualizar las URL de descarga de los materiales.
const actualizarUrlsMateriales = async (votacion) => {
    const materiales = await Material.find({
        _id: { $in: votacion.materiales },
        votacionFK: votacion._id
    });

    for (const material of materiales) {
        material.archivoUrl =
            `/api/votaciones/${votacion._id}/materiales/${material._id}/descargar`;

        await material.save();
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
                returnDocument: 'after',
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
            codigo: 'CUENTA_NO_ACTIVA',
            mensaje: 'Tu cuenta ya no está habilitada.'
        });
        return null;
    }

    if (!['admin', 'docente'].includes(usuario.rol)) {
        res.status(403).json({
            codigo: 'ROL_NO_VALIDO',
            mensaje: 'Tu cuenta tiene un rol no permitido.'
        });
        return null;
    }

    if (usuario.rol === 'admin') {
        return usuario;
    }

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
        codigo: 'PERMISOS_INSUFICIENTES',
        mensaje: 'No tenés permisos para administrar votaciones de esta institución.'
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
                codigo: 'PERMISOS_INSUFICIENTES',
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
        codigo: 'PERMISOS_INSUFICIENTES',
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

export const crearVotacion = async (req, res) => {
    let materialesCreados = [];
    let votacionCreada = null;

    try {
        const {
            titulo,
            descripcion,
            institucion,
            fechaInicio
        } = req.body;

        if (typeof titulo !== 'string' || !titulo.trim()) {
            return res.status(400).json({
                mensaje: 'El título es obligatorio'
            });
        }

        if (
            typeof institucion !== 'string' ||
            !institucion.trim()
        ) {
            return res.status(400).json({
                mensaje: 'Debes seleccionar una institución'
            });
        }

        const institucionSeleccionada = institucion.trim();

        const autorizacion = await validarPermisoCrearVotacion(
            req.user.id,
            institucionSeleccionada
        );

        if (!autorizacion.autorizado) {
            return res.status(403).json({
                codigo: autorizacion.codigo || 'PERMISOS_INSUFICIENTES',
                mensaje: autorizacion.mensaje
            });
        }

        const creador = autorizacion.usuario;

        const institucionExiste = await Usuario.exists({
            institucion: institucionSeleccionada
        });

        if (!institucionExiste) {
            return res.status(400).json({
                mensaje: 'La institución seleccionada no existe'
            });
        }

        const puntos = interpretarJSON(req.body.puntos);
        const puntosValidados = validarPuntos(puntos);

        if (!puntosValidados) {
            return res.status(400).json({
                mensaje: 'Debes agregar al menos un punto válido'
            });
        }

        const fechaValidada = validarFechaInicio(fechaInicio);

        if (!fechaValidada) {
            return res.status(400).json({
                codigo: 'FECHA_INICIO_INVALIDA',
                mensaje: 'La fecha de inicio debe ser válida y no puede ser anterior al día actual.'
            });
        }

        // Primero creamos la votación sin materiales.
        const votacion = new Votacion({
            titulo: titulo.trim(),
            descripcion: descripcion || '',
            institucion: institucionSeleccionada,
            materiales: [],
            puntos: puntosValidados,
            fechaInicio: fechaValidada,
            estado: 'preparacion',
            creador: creador._id
        });

        await votacion.save();
        votacionCreada = votacion;

        // Guardar cada archivo en GridFS y crear su documento Material.
        materialesCreados = await crearMaterialesVotacion(
            req.files || [],
            votacion._id,
            creador._id
        );

        // Guardar las referencias de Material en la votación.
        votacion.materiales = materialesCreados.map(
            material => material._id
        );

        await actualizarUrlsMateriales(votacion);
        await votacion.save();

        const eventoSincronizado = await sincronizarEventoVotacion(
            votacion,
            creador
        );

        // Devolver la votación con sus materiales completos.
        await votacion.populate('materiales');

        return res.status(201).json({
            mensaje: 'Votación creada correctamente',
            votacion,
            eventoSincronizado
        });

    } catch (error) {
        console.error('Error al crear la votación:', error);

        if (materialesCreados.length) {
            await eliminarMaterialesVotacion(
                materialesCreados.map(material => material._id)
            );
        }

        if (votacionCreada?._id) {
            await Votacion.deleteOne({
                _id: votacionCreada._id
            });
        }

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
            .populate({
                path: 'materiales',
                match: {
                    votacionFK: { $exists: true, $ne: null }
                },
                select: 'titulo descripcion archivoUrl tipoArchivo mimeType extension tamano nombreOriginal fechaSubida gridFsId'
            })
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
            .populate({
                path: 'materiales',
                match: {
                    votacionFK: { $exists: true, $ne: null }
                },
                select: 'titulo descripcion archivoUrl tipoArchivo mimeType extension tamano nombreOriginal fechaSubida gridFsId'
            })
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



export const editarVotacion = async (req, res) => {
    let materialesNuevos = [];
    let idsMaterialesParaEliminar = [];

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

        if (!['preparacion', 'trabajo_mesas'].includes(votacion.estado)) {
            return res.status(400).json({
                mensaje: 'No se puede editar una votación en esta etapa'
            });
        }

        const titulo = req.body.titulo;
        const descripcion = req.body.descripcion;
        const institucion = req.body.institucion;
        const fechaInicio = req.body.fechaInicio;
        const puntos = interpretarJSON(req.body.puntos);

        // Durante trabajo de mesas solo se pueden agregar puntos.
        if (votacion.estado === 'trabajo_mesas') {
            if (
                req.files?.length ||
                institucion !== undefined ||
                titulo !== undefined ||
                descripcion !== undefined ||
                fechaInicio !== undefined ||
                req.body.materialesConservar !== undefined
            ) {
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
                return res.status(400).json({
                    mensaje: 'Debes seleccionar una institución'
                });
            }

            const institucionNueva = institucion.trim();

            const institucionExiste = await Usuario.exists({
                institucion: institucionNueva
            });

            if (usuarioAutorizado.rol !== 'admin') {
                const perteneceAMesa = await MesaPermanente.exists({
                    titulo: institucionNueva,
                    integrantes: usuarioAutorizado._id
                });

                if (!perteneceAMesa) {
                    return res.status(403).json({
                        codigo: 'PERMISOS_INSUFICIENTES',
                        mensaje: 'No podés cambiar la votación a una institución que no administrás.'
                    });
                }
            }

            if (!institucionExiste) {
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
                    institucion: institucionNueva
                }).select('_id');

                if (docentes.length !== idsIntegrantes.length) {
                    return res.status(400).json({
                        mensaje: 'No se puede cambiar la institución porque hay integrantes de mesas que no pertenecen a la nueva institución'
                    });
                }
            }

            votacion.institucion = institucionNueva;
        }

        // Actualizar puntos.
        if (puntos !== undefined) {
            const puntosValidados = validarPuntos(puntos);

            if (!puntosValidados) {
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

        // Actualizar fecha.
        if (fechaInicio !== undefined) {
            const fechaValidada = validarFechaInicio(fechaInicio);

            if (!fechaValidada) {
                return res.status(400).json({
                    codigo: 'FECHA_INICIO_INVALIDA',
                    mensaje: 'La fecha de inicio debe ser válida y no puede ser anterior al día actual.'
                });
            }

            votacion.fechaInicio = fechaValidada;
        }

        // Validar materiales que se conservarán.
        const idsConservar = interpretarJSON(
            req.body.materialesConservar,
            votacion.materiales.map(id => id.toString())
        );

        if (
            !Array.isArray(idsConservar) ||
            !idsConservar.every(id =>
                mongoose.Types.ObjectId.isValid(id)
            )
        ) {
            return res.status(400).json({
                mensaje: 'La lista de materiales a conservar no es válida'
            });
        }

        const idsUnicos = new Set(idsConservar.map(String));

        if (idsUnicos.size !== idsConservar.length) {
            return res.status(400).json({
                mensaje: 'Hay materiales repetidos en la lista'
            });
        }

        const idsActuales = votacion.materiales.map(id =>
            id.toString()
        );

        if (idsConservar.some(id => !idsActuales.includes(String(id)))) {
            return res.status(400).json({
                mensaje: 'Uno o más materiales que intentas conservar no pertenecen a esta votación'
            });
        }

        idsMaterialesParaEliminar = idsActuales.filter(
            id => !idsUnicos.has(id)
        );

        // Crear los nuevos documentos y binarios.
        materialesNuevos = await crearMaterialesVotacion(
            req.files || [],
            votacion._id,
            usuarioAutorizado._id
        );

        votacion.materiales = [
            ...idsConservar,
            ...materialesNuevos.map(material => material._id)
        ];

        await votacion.save();

        await actualizarUrlsMateriales(votacion);

        const eventoSincronizado = await sincronizarEventoVotacion(
            votacion,
            usuarioAutorizado
        );

        // Eliminar materiales retirados únicamente después
        // de guardar correctamente las nuevas referencias.
        await eliminarMaterialesVotacion(idsMaterialesParaEliminar);

        await votacion.populate('materiales');

        return res.status(200).json({
            mensaje: 'Votación actualizada correctamente',
            votacion,
            eventoSincronizado
        });

    } catch (error) {
        console.error('Error al actualizar la votación:', error);

        if (materialesNuevos.length) {
            await eliminarMaterialesVotacion(
                materialesNuevos.map(material => material._id)
            );
        }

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

        if (votacion.estado !== 'finalizada') {
            return res.status(403).json({
                mensaje: 'Los resultados estarán disponibles cuando finalice la votación'
            });
        }

        // Solo administradores y miembros de la Mesa Permanente
        // correspondiente pueden consultar los nombres pendientes.
        const puedeVerDocentesPendientes =
            usuario.rol === 'admin' ||
            (
                usuario.rol === 'docente' &&
                await MesaPermanente.exists({
                    titulo: votacion.institucion,
                    integrantes: usuario._id
                })
            );

        // Obtener el padrón electoral de la institución.
        const docentes = await Usuario.find({
            institucion: votacion.institucion,
            rol: 'docente',
            estado: 'activo'
        }).select('_id nombre apellido cedula');

        const idsDocentes = docentes.map(docente => docente._id);
        const idsPuntos = votacion.puntos.map(punto => punto._id);

        const totalDocentesHabilitados = docentes.length;

        // Obtener los votos de los docentes habilitados.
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

        // Identificar quiénes completaron y quiénes tienen puntos pendientes.
        let totalCompletaron = 0;
        const docentesPendientes = [];

        for (const docente of docentes) {
            const puntosVotados =
                puntosPorDocente.get(String(docente._id)) || new Set();

            const puntosPendientes = votacion.puntos
                .filter(punto =>
                    !puntosVotados.has(String(punto._id))
                )
                .map(punto => ({
                    puntoId: punto._id,
                    texto: punto.texto
                }));

            if (puntosPendientes.length === 0) {
                totalCompletaron++;
            } else {
                docentesPendientes.push({
                    docenteId: docente._id,
                    nombre: `${docente.nombre || ''} ${docente.apellido || ''}`.trim(),
                    cedula: docente.cedula,
                    puntosPendientes
                });
            }
        }

        const totalIncompletos = Math.max(
            0,
            totalDocentesHabilitados - totalCompletaron
        );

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

            // Datos administrativos de participación.
            puedeVerDocentesPendientes,
            docentesPendientes: puedeVerDocentesPendientes
                ? docentesPendientes
                : null,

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
        let idsMateriales = [];

        await session.withTransaction(async () => {
            const votacion = await Votacion.findById(id).session(session);

            if (!votacion) {
                const error = new Error('Votación no encontrada');
                error.statusCode = 404;
                throw error;
            }

            if (votacion.estado !== 'preparacion') {
                const error = new Error(
                    'Solo se pueden eliminar votaciones en preparación'
                );
                error.statusCode = 400;
                throw error;
            }

            idsMateriales = votacion.materiales.map(
                materialId => materialId
            );

            const mesas = await Mesa.find({
                votacionId: votacion._id
            })
                .select('documentoPDF.ubicacionArchivo')
                .session(session);

            archivosPDF = mesas
                .map(mesa => mesa.documentoPDF?.ubicacionArchivo)
                .filter(Boolean);

            await Voto.deleteMany({
                votacionIdFK: votacion._id
            }).session(session);

            await ParticipacionVoto.deleteMany({
                votacionIdFK: votacion._id
            }).session(session);

            await Mesa.deleteMany({
                votacionId: votacion._id
            }).session(session);

            await Evento.deleteOne({
                votacionFK: votacion._id
            }).session(session);

            await Votacion.deleteOne({
                _id: votacion._id
            }).session(session);
        });

        // La transacción ya fue confirmada.
        // Ahora eliminamos los binarios de GridFS y los documentos Material.
        await eliminarMaterialesVotacion(idsMateriales);

        // Los PDF de las mesas continúan almacenados localmente.
        await eliminarArchivosFisicos(archivosPDF);

        return res.status(200).json({
            mensaje: 'Votación y datos relacionados eliminados correctamente'
        });

    } catch (error) {
        console.error('Error al eliminar la votación:', error);

        return res.status(error.statusCode || 500).json({
            mensaje: error.statusCode
                ? error.message
                : 'Error al eliminar la votación'
        });

    } finally {
        await session.endSession();
    }
};

// --------------------------------------------------
// AUTORIZACIÓN Y CONSULTA DE MATERIALES
// --------------------------------------------------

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

    const votacion = await Votacion.findById(id);

    if (!votacion) {
        res.status(404).json({
            mensaje: 'Votación no encontrada'
        });
        return null;
    }

    // Mantener las reglas de visibilidad institucional.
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

    // Buscar el documento Material y comprobar su pertenencia.
    const material = await Material.findOne({
        _id: materialId,
        votacionFK: votacion._id,
        activo: true
    });

    if (!material) {
        res.status(404).json({
            mensaje: 'Material no encontrado'
        });
        return null;
    }

    if (!material.gridFsId) {
        res.status(404).json({
            mensaje: 'El archivo no tiene un binario asociado en GridFS'
        });
        return null;
    }

    const archivoGridFS = await obtenerArchivoGridFS(
        material.gridFsId.toString()
    );

    if (!archivoGridFS) {
        res.status(404).json({
            mensaje: 'El archivo no está disponible en MongoDB'
        });
        return null;
    }

    return {
        votacion,
        material,
        archivoGridFS
    };
};


// --------------------------------------------------
// DESCARGAR UN MATERIAL
// --------------------------------------------------

export const descargarMaterialVotacion = async (req, res) => {
    try {
        const resultado = await obtenerMaterialAutorizado(req, res);

        if (!resultado) return;

        const { material } = resultado;

        res.setHeader(
            'Content-Type',
            material.mimeType || 'application/octet-stream'
        );

        res.setHeader(
            'Content-Disposition',
            `attachment; filename*=UTF-8''${encodeURIComponent(
                material.nombreOriginal || material.titulo
            )}`
        );

        res.setHeader('X-Content-Type-Options', 'nosniff');

        const stream = crearStreamDescargaGridFS(
            material.gridFsId.toString()
        );

        stream.on('error', error => {
            console.error('Error al descargar material:', error);

            if (!res.headersSent) {
                res.status(500).json({
                    mensaje: 'Error al descargar el archivo'
                });
            } else {
                res.destroy(error);
            }
        });

        stream.pipe(res);

    } catch (error) {
        console.error('Error al descargar material de votación:', error);

        if (!res.headersSent) {
            return res.status(500).json({
                mensaje: 'Error al obtener el archivo'
            });
        }
    }
};


// --------------------------------------------------
// VISUALIZAR UN MATERIAL
// --------------------------------------------------

export const visualizarMaterialVotacion = async (req, res) => {
    try {
        const resultado = await obtenerMaterialAutorizado(req, res);

        if (!resultado) return;

        const { material } = resultado;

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

        res.setHeader(
            'Content-Type',
            material.mimeType
        );

        res.setHeader(
            'Content-Disposition',
            `inline; filename*=UTF-8''${encodeURIComponent(
                material.nombreOriginal || material.titulo
            )}`
        );

        res.setHeader('X-Content-Type-Options', 'nosniff');

        const stream = crearStreamDescargaGridFS(
            material.gridFsId.toString()
        );

        stream.on('error', error => {
            console.error('Error al visualizar material:', error);

            if (!res.headersSent) {
                res.status(500).json({
                    mensaje: 'Error al visualizar el material'
                });
            } else {
                res.destroy(error);
            }
        });

        stream.pipe(res);

    } catch (error) {
        console.error('Error al visualizar material de votación:', error);

        if (!res.headersSent) {
            return res.status(500).json({
                mensaje: 'Error al visualizar el material'
            });
        }
    }
};