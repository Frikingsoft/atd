
import mongoose from 'mongoose';

import Voto from '../models/Voto.js';
import ParticipacionVoto from '../models/ParticipacionVoto.js';
import Votacion from '../models/Votacion.js';
import Usuario from '../models/Usuario.js';

// --------------------------------------------------
// REGISTRAR VOTO
// --------------------------------------------------

export const registrarVoto = async (req, res) => {
    let session;

    try {
        const { votacionId } = req.params;
        const { opcionId } = req.body;

        // Validar identificador de votación
        if (!mongoose.Types.ObjectId.isValid(votacionId)) {
            return res.status(400).json({
                mensaje: 'El identificador de la votación no es válido.'
            });
        }

        // Validar opción
        const opcionesPermitidas = ['favor', 'contra', 'abstencion'];

        if (!opcionesPermitidas.includes(opcionId)) {
            return res.status(400).json({
                mensaje: 'La opción de voto no es válida.'
            });
        }

        // Obtener usuario
        const usuario = await Usuario.findById(req.user.id);

        if (!usuario || usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'El usuario no está habilitado para votar.'
            });
        }

        // Solamente pueden votar los docentes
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

        // Obtener votación
        const votacion = await Votacion.findById(votacionId);

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'La votación no existe.'
            });
        }

        // Verificar institución
        if (votacion.institucion !== usuario.institucion) {
            return res.status(403).json({
                mensaje: 'No tenés autorización para participar en esta votación.'
            });
        }

        // Verificar estado
        if (votacion.estado !== 'votacion') {
            return res.status(400).json({
                mensaje: 'La votación no se encuentra habilitada para recibir votos.'
            });
        }

        // Verificar fecha de inicio
        const ahora = new Date();

        if (ahora < new Date(votacion.fechaInicio)) {
            return res.status(400).json({
                mensaje: 'La votación todavía no está habilitada para recibir votos.'
            });
        }

        // Registrar participación y voto en una transacción
        // para evitar que quede registrado uno sin el otro.
        session = await mongoose.startSession();

        await session.withTransaction(async () => {
            await ParticipacionVoto.create([{
                votacionIdFK: votacion._id,
                usuarioIdFK: usuario._id
            }], { session });

            await Voto.create([{
                votacionIdFK: votacion._id,
                usuarioIdFK: usuario._id,
                opcionId,
                ipOrigen: req.ip || null
            }], { session });
        });

        return res.status(201).json({
            mensaje: 'Tu voto fue registrado correctamente.'
        });

    } catch (error) {
        // Los índices únicos impiden registrar más de un voto
        // por usuario y votación, incluso ante solicitudes simultáneas.
        if (error.code === 11000) {
            return res.status(409).json({
                mensaje: 'Ya registraste tu voto en esta votación.'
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
// LISTAR PARTICIPACIÓN DE UNA VOTACIÓN
// --------------------------------------------------

export const listarVotosPorVotacion = async (req, res) => {
    try {
        const { votacionId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(votacionId)) {
            return res.status(400).json({
                mensaje: 'El identificador de la votación no es válido.'
            });
        }

        // Obtener administrador
        const administrador = await Usuario.findById(req.user.id);

        if (
            !administrador ||
            administrador.estado !== 'activo' ||
            administrador.rol !== 'admin'
        ) {
            return res.status(403).json({
                mensaje: 'No tenés autorización para consultar esta información.'
            });
        }

        if (!administrador.institucion) {
            return res.status(403).json({
                mensaje: 'El administrador no tiene una institución asignada.'
            });
        }

        // Verificar votación e institución
        const votacion = await Votacion.findOne({
            _id: votacionId,
            institucion: administrador.institucion
        });

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'La votación no existe o no pertenece a tu institución.'
            });
        }

        // Obtener cantidad de docentes habilitados
        const totalDocentes = await Usuario.countDocuments({
            institucion: administrador.institucion,
            rol: 'docente',
            estado: 'activo'
        });

        // Obtener participaciones sin revelar la opción elegida
        const participaciones = await ParticipacionVoto.find({
            votacionIdFK: votacion._id
        })
            .populate({
                path: 'usuarioIdFK',
                select: 'nombre apellido email'
            })
            .sort({ fechaVoto: 1 });

        const participantes = participaciones
            .filter(p => p.usuarioIdFK)
            .map(p => ({
                usuario: p.usuarioIdFK,
                fechaVoto: p.fechaVoto
            }));

        const totalVotaron = participaciones.length;
        const faltanVotar = Math.max(0, totalDocentes - totalVotaron);

        return res.status(200).json({
            votacion: {
                id: votacion._id,
                titulo: votacion.titulo,
                estado: votacion.estado
            },
            participacion: {
                totalDocentes,
                totalVotaron,
                faltanVotar,
                porcentajeParticipacion: totalDocentes > 0
                    ? Number(((totalVotaron / totalDocentes) * 100).toFixed(2))
                    : 0
            },
            participantes
        });

    } catch (error) {
        console.error('Error al consultar participación:', error);

        return res.status(500).json({
            mensaje: 'Ocurrió un error al consultar la participación.'
        });
    }
};


// --------------------------------------------------
// CONSULTAR PARTICIPACIÓN INSTITUCIONAL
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

        // Primero buscamos la votación sin filtrar por institución.
        const votacion = await Votacion.findById(votacionId)
            .select('_id titulo estado institucion');

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'La votación no existe.'
            });
        }

        // Si todavía no finalizó, solo puede consultarla su institución.
        if (
            votacion.estado !== 'finalizada' &&
            String(votacion.institucion) !== String(usuario.institucion)
        ) {
            return res.status(404).json({
                mensaje: 'La votación no existe o no pertenece a tu institución.'
            });
        }

        // La participación siempre se calcula sobre la institución
        // a la que pertenece la votación, no sobre la del visitante.
        const totalDocentes = await Usuario.countDocuments({
            institucion: votacion.institucion,
            rol: 'docente',
            estado: 'activo'
        });

        const totalVotaron = await ParticipacionVoto.countDocuments({
            votacionIdFK: votacion._id
        });

        const faltanVotar = Math.max(0, totalDocentes - totalVotaron);

        const porcentajeParticipacion = totalDocentes > 0
            ? Number(((totalVotaron / totalDocentes) * 100).toFixed(2))
            : 0;

        return res.status(200).json({
            votacion: {
                id: votacion._id,
                titulo: votacion.titulo,
                estado: votacion.estado
            },
            participacion: {
                totalDocentes,
                totalVotaron,
                faltanVotar,
                porcentajeParticipacion
            }
        });

    } catch (error) {
        console.error('Error al obtener participación institucional:', error);

        return res.status(500).json({
            mensaje: 'Ocurrió un error al consultar la participación.'
        });
    }
};

