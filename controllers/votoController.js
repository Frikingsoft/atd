
import mongoose from 'mongoose';

import Voto from '../models/Voto.js';
import ParticipacionVoto from '../models/ParticipacionVoto.js';
import Votacion from '../models/Votacion.js';
import Usuario from '../models/Usuario.js';
import MesaPermanente from '../models/MesaPermanente.js';

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const obtenerInstitucionesAdministrables = async (usuario) => {
    if (usuario.rol === 'admin') return null;

    if (usuario.rol !== 'docente') return [];

    const mesas = await MesaPermanente.find({
        integrantes: usuario._id
    }).select('titulo').lean();

    return mesas.map(mesa => mesa.titulo);
};

const puedeConsultarVotacion = async (usuario, votacion) => {
    if (votacion.estado === 'finalizada') return true;

    if (String(usuario.institucion) === String(votacion.institucion)) {
        return true;
    }

    if (usuario.rol === 'admin') return true;

    const pertenece = await MesaPermanente.exists({
        titulo: votacion.institucion,
        integrantes: usuario._id
    });

    return Boolean(pertenece);
};

const obtenerDocentesHabilitados = (institucion) => {
    return Usuario.find({
        institucion,
        rol: 'docente',
        estado: 'activo'
    }).select('_id nombre apellido email');
};

// --------------------------------------------------
// REGISTRAR VOTO POR PUNTO
// --------------------------------------------------

export const registrarVoto = async (req, res) => {
    let session;

    try {
        const { votacionId, puntoId } = req.params;
        const { opcionId } = req.body;

        if (
            !mongoose.Types.ObjectId.isValid(votacionId) ||
            !mongoose.Types.ObjectId.isValid(puntoId)
        ) {
            return res.status(400).json({
                mensaje: 'El identificador de la votación o del punto no es válido.'
            });
        }

        const opcionesPermitidas = ['favor', 'contra', 'abstencion'];

        if (!opcionesPermitidas.includes(opcionId)) {
            return res.status(400).json({
                mensaje: 'La opción de voto no es válida.'
            });
        }

        const usuario = await Usuario.findById(req.user.id);

        if (!usuario || usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'El usuario no está habilitado para votar.'
            });
        }

        if (usuario.rol !== 'docente') {
            return res.status(403).json({
                mensaje: 'Solamente los docentes pueden participar en esta votación.'
            });
        }

        if (!usuario.institucion) {
            return res.status(403).json({
                mensaje: 'El usuario no tiene una institución asignada.'
            });
        }

        const votacion = await Votacion.findById(votacionId);

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'La votación no existe.'
            });
        }

        // El padrón electoral sigue dependiendo de Usuario.institucion.
        if (String(votacion.institucion) !== String(usuario.institucion)) {
            return res.status(403).json({
                mensaje: 'No tenés autorización para participar en esta votación.'
            });
        }

        if (votacion.estado !== 'votacion') {
            return res.status(400).json({
                mensaje: 'La votación no se encuentra habilitada para recibir votos.'
            });
        }

        if (new Date() < new Date(votacion.fechaInicio)) {
            return res.status(400).json({
                mensaje: 'La votación todavía no está habilitada para recibir votos.'
            });
        }

        // Los puntos son subdocumentos de Votacion.
        const punto = votacion.puntos.id(puntoId);

        if (!punto) {
            return res.status(404).json({
                mensaje: 'El punto indicado no pertenece a esta votación.'
            });
        }

        session = await mongoose.startSession();

        await session.withTransaction(async () => {
            await ParticipacionVoto.create([{
                votacionIdFK: votacion._id,
                puntoIdFK: punto._id,
                usuarioIdFK: usuario._id
            }], { session });

            await Voto.create([{
                votacionIdFK: votacion._id,
                puntoIdFK: punto._id,
                usuarioIdFK: usuario._id,
                opcionId,
                ipOrigen: req.ip || null
            }], { session });
        });

        return res.status(201).json({
            mensaje: 'Tu voto para este punto fue registrado correctamente.',
            puntoId: String(punto._id)
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                mensaje: 'Ya registraste tu voto en este punto de la votación.'
            });
        }

        console.error('Error al registrar voto:', error);

        return res.status(500).json({
            mensaje: 'Ocurrió un error al registrar el voto.'
        });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};


// --------------------------------------------------
// LISTAR MIS VOTOS
// --------------------------------------------------

export const listarMisVotos = async (req, res) => {
    try {
        const votos = await Voto.find({
            usuarioIdFK: req.user.id
        })
            .populate({
                path: 'votacionIdFK',
                select: 'titulo descripcion institucion estado fechaInicio'
            })
            .sort({ fechaVoto: -1 });

        return res.status(200).json({
            total: votos.length,
            votos
        });

    } catch (error) {
        console.error('Error al listar mis votos:', error);

        return res.status(500).json({
            mensaje: 'Ocurrió un error al obtener tus votos.'
        });
    }
};


// --------------------------------------------------
// LISTAR PARTICIPACIÓN DETALLADA POR PUNTO
// --------------------------------------------------


export const listarVotosPorVotacion = async (req, res) => {
    try {
        const { votacionId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(votacionId)) {
            return res.status(400).json({
                mensaje: 'El identificador de la votación no es válido.'
            });
        }

        const usuario = await Usuario.findById(req.user.id);

        if (!usuario || usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'No tenés autorización para consultar esta información.'
            });
        }

        const votacion = await Votacion.findById(votacionId);

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'La votación no existe.'
            });
        }

        const instituciones = await obtenerInstitucionesAdministrables(usuario);

        if (
            usuario.rol !== 'admin' &&
            !instituciones.includes(votacion.institucion)
        ) {
            return res.status(403).json({
                codigo: 'PERMISOS_INSUFICIENTES',
                mensaje: 'No tenés autorización para consultar la participación administrativa de esta votación.'
            });
        }

        const docentes = await obtenerDocentesHabilitados(
            votacion.institucion
        );

        const totalDocentes = docentes.length;

        const idsDocentes = docentes.map(docente => docente._id);
        const idsPuntos = votacion.puntos.map(punto => punto._id);

        const votos = await Voto.find({
            votacionIdFK: votacion._id,
            usuarioIdFK: { $in: idsDocentes },
            puntoIdFK: { $in: idsPuntos }
        })
            .select('usuarioIdFK puntoIdFK fechaVoto')
            .populate({
                path: 'usuarioIdFK',
                select: 'nombre apellido email'
            })
            .sort({ fechaVoto: 1 })
            .lean();

        // Agrupar los puntos votados por cada docente.
        const puntosPorUsuario = new Map();

        for (const voto of votos) {
            if (!voto.usuarioIdFK) continue;

            const idUsuario = String(voto.usuarioIdFK._id);

            if (!puntosPorUsuario.has(idUsuario)) {
                puntosPorUsuario.set(idUsuario, new Set());
            }

            puntosPorUsuario.get(idUsuario).add(
                String(voto.puntoIdFK)
            );
        }

        const totalPuntos = votacion.puntos.length;

        const totalCompletaron = docentes.filter(docente =>
            (puntosPorUsuario.get(String(docente._id))?.size || 0)
            === totalPuntos
        ).length;

        // Crear el detalle de participación por punto.
        const puntos = votacion.puntos.map(punto => {
            const participantesPorUsuario = new Map();

            for (const voto of votos) {
                if (
                    String(voto.puntoIdFK) !== String(punto._id) ||
                    !voto.usuarioIdFK
                ) {
                    continue;
                }

                const idUsuario = String(voto.usuarioIdFK._id);

                if (!participantesPorUsuario.has(idUsuario)) {
                    participantesPorUsuario.set(idUsuario, {
                        usuario: voto.usuarioIdFK,
                        fechaVoto: voto.fechaVoto
                    });
                }
            }

            const participantes = [...participantesPorUsuario.values()];
            const totalVotaron = participantes.length;

            return {
                puntoId: punto._id,
                texto: punto.texto,
                totalDocentes,
                totalVotaron,
                faltanVotar: Math.max(
                    0,
                    totalDocentes - totalVotaron
                ),
                porcentajeParticipacion: totalDocentes > 0
                    ? Number(
                        ((totalVotaron / totalDocentes) * 100).toFixed(2)
                    )
                    : 0,
                participantes
            };
        });

        return res.status(200).json({
            votacion: {
                id: votacion._id,
                titulo: votacion.titulo,
                estado: votacion.estado
            },
            participacion: {
                totalDocentes,
                totalCompletaron,
                totalIncompletos: totalDocentes - totalCompletaron,
                totalPuntos
            },
            puntos
        });

    } catch (error) {
        console.error('Error al consultar participación:', error);

        return res.status(500).json({
            mensaje: 'Ocurrió un error al consultar la participación.'
        });
    }
};



// --------------------------------------------------
// CONSULTAR PARTICIPACIÓN INSTITUCIONAL POR PUNTO
// --------------------------------------------------


export const obtenerParticipacion = async (req, res) => {
    try {
        const { votacionId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(votacionId)) {
            return res.status(400).json({
                mensaje: 'El identificador de la votación no es válido.'
            });
        }

        const usuario = await Usuario.findById(req.user.id);

        if (!usuario || usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'No tenés autorización para consultar esta información.'
            });
        }

        const votacion = await Votacion.findById(votacionId)
            .select('_id titulo estado institucion puntos');

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'La votación no existe.'
            });
        }

        const autorizado = await puedeConsultarVotacion(
            usuario,
            votacion
        );

        if (!autorizado) {
            return res.status(404).json({
                mensaje: 'La votación no existe o no pertenece a una institución habilitada para tu usuario.'
            });
        }

        // Obtener exclusivamente el padrón habilitado.
        const docentes = await obtenerDocentesHabilitados(
            votacion.institucion
        );

        const totalDocentes = docentes.length;

        const idsDocentes = docentes.map(docente => docente._id);
        const idsPuntos = votacion.puntos.map(punto => punto._id);

        // Consultar votos reales, excluyendo usuarios fuera del padrón.
        const votos = totalDocentes > 0 && idsPuntos.length > 0
            ? await Voto.find({
                votacionIdFK: votacion._id,
                usuarioIdFK: { $in: idsDocentes },
                puntoIdFK: { $in: idsPuntos }
            })
                .select('usuarioIdFK puntoIdFK fechaVoto')
                .lean()
            : [];

        // Agrupar los puntos votados por docente.
        const puntosPorUsuario = new Map();

        for (const voto of votos) {
            const idUsuario = String(voto.usuarioIdFK);

            if (!puntosPorUsuario.has(idUsuario)) {
                puntosPorUsuario.set(idUsuario, new Set());
            }

            puntosPorUsuario.get(idUsuario).add(
                String(voto.puntoIdFK)
            );
        }

        const totalPuntos = votacion.puntos.length;

        // Contar únicamente docentes del padrón actual.
        const totalCompletaron = docentes.filter(docente => {
            const puntosVotados =
                puntosPorUsuario.get(String(docente._id)) || new Set();

            return totalPuntos > 0 &&
                votacion.puntos.every(punto =>
                    puntosVotados.has(String(punto._id))
                );
        }).length;

        const totalIncompletos = totalDocentes - totalCompletaron;

        // Calcular participación independiente de cada punto.
        const puntos = votacion.puntos.map(punto => {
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
                faltanVotar: Math.max(
                    0,
                    totalDocentes - totalVotaron
                ),
                porcentajeParticipacion: totalDocentes > 0
                    ? Number(
                        ((totalVotaron / totalDocentes) * 100).toFixed(2)
                    )
                    : 0
            };
        });

        return res.status(200).json({
            votacion: {
                id: votacion._id,
                titulo: votacion.titulo,
                estado: votacion.estado
            },
            participacion: {
                totalDocentes,
                totalCompletaron,
                totalIncompletos,
                totalPuntos
            },
            puntos
        });

    } catch (error) {
        console.error(
            'Error al obtener participación institucional:',
            error
        );

        return res.status(500).json({
            mensaje: 'Ocurrió un error al consultar la participación.'
        });
    }
};

