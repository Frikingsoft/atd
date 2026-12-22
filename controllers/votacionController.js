import mongoose from 'mongoose';

import Votacion from '../models/Votacion.js';
import Material from '../models/Material.js';
import Usuario from '../models/Usuario.js';
import Mesa from '../models/Mesa.js';
import ParticipacionVoto from '../models/ParticipacionVoto.js';
import Voto from '../models/Voto.js';

const obtenerUsuario = async (usuarioId) => {
    return Usuario.findById(usuarioId).select(
        'nombre apellido email rol institucion estado'
    );
};

const validarAdministrador = async (req, res) => {
    const usuario = await obtenerUsuario(req.user.id);

    if (!usuario) {
        res.status(404).json({ mensaje: 'Usuario no encontrado' });
        return null;
    }

    if (usuario.rol !== 'admin' || usuario.estado !== 'activo') {
        res.status(403).json({
            mensaje: 'Solo los administradores activos pueden gestionar votaciones'
        });
        return null;
    }

    return usuario;
};

const validarFechas = (fechaInicio, fechaFin) => {
    const inicio = new Date(fechaInicio);
    const fin = new Date(fechaFin);

    if (
        !fechaInicio ||
        !fechaFin ||
        Number.isNaN(inicio.getTime()) ||
        Number.isNaN(fin.getTime()) ||
        fin <= inicio
    ) {
        return null;
    }

    return { inicio, fin };
};

const validarMateriales = async (materiales) => {
    if (!Array.isArray(materiales) || materiales.length === 0) {
        return {
            error: 'Debes seleccionar al menos un material'
        };
    }

    const ids = materiales.map(String);

    if (new Set(ids).size !== ids.length) {
        return {
            error: 'No puedes seleccionar un mismo material más de una vez'
        };
    }

    if (!ids.every(id => mongoose.Types.ObjectId.isValid(id))) {
        return {
            error: 'Uno o más identificadores de materiales son inválidos'
        };
    }

    const encontrados = await Material.find({
        _id: { $in: ids },
        activo: true
    }).select('_id');

    if (encontrados.length !== ids.length) {
        return {
            error: 'Uno o más materiales no existen o están inactivos'
        };
    }

    return { ids };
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

const obtenerVotacionParaAdministrador = async (id) => {
    return Votacion.findById(id);
};

const obtenerVotacionParaUsuario = async (id, usuario) => {
    if (usuario.rol === 'admin') {
        return Votacion.findById(id);
    }

    if (!usuario.institucion) return null;

    return Votacion.findOne({
        _id: id,
        institucion: usuario.institucion
    });
};


// 1. CREAR UNA VOTACIÓN
export const crearVotacion = async (req, res) => {
    try {
        const administrador = await validarAdministrador(req, res);
        if (!administrador) return;

        const {
            titulo,
            descripcion,
            institucion,
            materiales,
            categoria,
            puntos,
            fechaInicio,
            fechaFin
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

        const institucionExiste = await Usuario.exists({
            institucion: institucion.trim()
        });

        if (!institucionExiste) {
            return res.status(400).json({
                mensaje: 'La institución seleccionada no existe'
            });
        }

        const resultadoMateriales = await validarMateriales(materiales);

        if (resultadoMateriales.error) {
            return res.status(400).json({
                mensaje: resultadoMateriales.error
            });
        }

        const puntosValidados = validarPuntos(puntos);

        if (!puntosValidados) {
            return res.status(400).json({
                mensaje: 'Debes agregar al menos un punto válido'
            });
        }

        const fechas = validarFechas(fechaInicio, fechaFin);

        if (!fechas) {
            return res.status(400).json({
                mensaje: 'Las fechas de inicio y fin no son válidas'
            });
        }

        const votacion = await Votacion.create({
            titulo: titulo.trim(),
            descripcion: descripcion || '',
            institucion: institucion.trim(),
            materiales: resultadoMateriales.ids,
            categoria: categoria || 'General',
            puntos: puntosValidados,
            fechaInicio: fechas.inicio,
            fechaFin: fechas.fin,
            estado: 'preparacion',
            creador: administrador._id
        });

        return res.status(201).json({
            mensaje: 'Votación creada correctamente',
            votacion
        });

    } catch (error) {
        console.error('Error al crear votación:', error);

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

        const { estado, categoria, institucion } = req.query;

        const filtros = {};

        // Los administradores pueden consultar todas las instituciones.
        // Los demás usuarios quedan limitados a la propia.
        if (usuario.rol !== 'admin') {
            if (!usuario.institucion) {
                return res.status(400).json({
                    mensaje: 'El usuario no tiene una institución asignada'
                });
            }

            filtros.institucion = usuario.institucion;
        } else if (institucion) {
            filtros.institucion = institucion;
        }

        if (estado) filtros.estado = estado;
        if (categoria) filtros.categoria = categoria;

        const votaciones = await Votacion.find(filtros)
            .populate('creador', 'nombre apellido')
            .populate('materiales', 'titulo tipoArchivo')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            total: votaciones.length,
            votaciones
        });

    } catch (error) {
        console.error('Error al listar votaciones:', error);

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

        const usuario = await obtenerUsuario(req.user.id);

        if (!usuario || usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'Usuario no autorizado'
            });
        }

        const votacion = await obtenerVotacionParaUsuario(id, usuario);

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'Votación no encontrada'
            });
        }

        await votacion.populate([
            { path: 'creador', select: 'nombre apellido' },
            { path: 'materiales', select: 'titulo tipoArchivo descripcion' }
        ]);

        return res.status(200).json({ votacion });

    } catch (error) {
        console.error('Error al consultar votación:', error);

        return res.status(500).json({
            mensaje: 'Error al obtener la votación'
        });
    }
};


// 4. EDITAR UNA VOTACIÓN
export const editarVotacion = async (req, res) => {
    try {
        const administrador = await validarAdministrador(req, res);
        if (!administrador) return;

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'ID de votación inválido'
            });
        }

        const votacion = await obtenerVotacionParaAdministrador(id);

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'Votación no encontrada'
            });
        }

        if (!['preparacion', 'trabajo_mesas'].includes(votacion.estado)) {
            return res.status(400).json({
                mensaje: 'No se puede editar una votación en esta etapa'
            });
        }

        const {
            titulo,
            descripcion,
            categoria,
            institucion,
            materiales,
            puntos,
            fechaInicio,
            fechaFin
        } = req.body;

        // En trabajo de mesas solo se permite agregar puntos.
        if (votacion.estado === 'trabajo_mesas') {
            if (
                institucion !== undefined ||
                materiales !== undefined ||
                titulo !== undefined ||
                descripcion !== undefined ||
                categoria !== undefined ||
                fechaInicio !== undefined ||
                fechaFin !== undefined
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

                // El frontend envía todos los puntos actuales y los nuevos.
                // Se verifica que los existentes no hayan sido alterados.
                if (puntos.length < actuales.length) {
                    return res.status(400).json({
                        mensaje: 'No se pueden eliminar puntos durante el trabajo de mesas'
                    });
                }

                for (let i = 0; i < actuales.length; i++) {
                    const punto = puntos[i];

                    if (
                        punto._id !== actuales[i].id ||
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

        // A partir de aquí, la votación está en preparación.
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

        if (categoria !== undefined) {
            votacion.categoria = categoria;
        }

        if (institucion !== undefined) {
            if (typeof institucion !== 'string' || !institucion.trim()) {
                return res.status(400).json({
                    mensaje: 'Debes seleccionar una institución'
                });
            }

            const institucionExiste = await Usuario.exists({
                institucion: institucion.trim()
            });

            if (!institucionExiste) {
                return res.status(400).json({
                    mensaje: 'La institución seleccionada no existe'
                });
            }

            // Si se cambia la institución, los integrantes asignados
            // deben pertenecer a la nueva institución.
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
                    return res.status(400).json({
                        mensaje: 'No se puede cambiar la institución porque hay integrantes de mesas que no pertenecen a la nueva institución'
                    });
                }
            }

            votacion.institucion = institucion.trim();
        }

        if (materiales !== undefined) {
            const resultadoMateriales = await validarMateriales(materiales);

            if (resultadoMateriales.error) {
                return res.status(400).json({
                    mensaje: resultadoMateriales.error
                });
            }

            votacion.materiales = resultadoMateriales.ids;
        }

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

            // Se conservan los identificadores de los puntos existentes.
            votacion.puntos = puntos.map(punto => ({
                ...(punto._id &&
                    mongoose.Types.ObjectId.isValid(punto._id)
                    ? { _id: punto._id }
                    : {}),
                texto: punto.texto.trim(),
                descripcion: punto.descripcion || ''
            }));
        }

        const nuevaFechaInicio = fechaInicio ?? votacion.fechaInicio;
        const nuevaFechaFin = fechaFin ?? votacion.fechaFin;

        const fechas = validarFechas(
            nuevaFechaInicio,
            nuevaFechaFin
        );

        if (!fechas) {
            return res.status(400).json({
                mensaje: 'Las fechas de la votación no son válidas'
            });
        }

        votacion.fechaInicio = fechas.inicio;
        votacion.fechaFin = fechas.fin;

        await votacion.save();

        return res.status(200).json({
            mensaje: 'Votación actualizada correctamente',
            votacion
        });

    } catch (error) {
        console.error('Error al editar votación:', error);

        return res.status(500).json({
            mensaje: 'Error al actualizar la votación'
        });
    }
};



// 5. INICIAR EL TRABAJO DE LAS MESAS
export const iniciarTrabajoMesas = async (req, res) => {
    try {
        const administrador = await validarAdministrador(req, res);
        if (!administrador) return;

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'ID de votación inválido'
            });
        }

        const votacion = await obtenerVotacionParaAdministrador(id);

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'Votación no encontrada'
            });
        }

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

        if (puntosSinAsignar.length > 0 || puntosDuplicados.length > 0) {
            return res.status(400).json({
                mensaje: 'No se puede iniciar el trabajo de mesas porque hay puntos pendientes de asignación',
                puntosSinAsignar,
                puntosDuplicados
            });
        }

        votacion.estado = 'trabajo_mesas';
        await votacion.save();

        return res.status(200).json({
            mensaje: 'Se inició el trabajo de las mesas',
            votacion
        });

    } catch (error) {
        console.error('Error al iniciar trabajo de mesas:', error);

        return res.status(500).json({
            mensaje: 'Error al iniciar el trabajo de las mesas'
        });
    }
};

// 6. INICIAR LA VOTACIÓN GENERAL
export const iniciarVotacion = async (req, res) => {
    try {
        const administrador = await validarAdministrador(req, res);
        if (!administrador) return;

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'ID de votación inválido'
            });
        }

        const votacion = await obtenerVotacionParaAdministrador(id);

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'Votación no encontrada'
            });
        }

        if (votacion.estado !== 'trabajo_mesas') {
            return res.status(400).json({
                mensaje: 'La votación debe estar en la etapa de trabajo de mesas'
            });
        }

        // Comprobar que todas las mesas hayan entregado su PDF.
        const mesas = await Mesa.find({
            votacionId: votacion._id
        }).select('nombre documentoPDF');

        if (mesas.length === 0) {
            return res.status(400).json({
                mensaje: 'La votación no tiene mesas creadas'
            });
        }

        const mesasPendientes = mesas
            .filter(mesa =>
                !mesa.documentoPDF ||
                !mesa.documentoPDF.ubicacionArchivo
            )
            .map(mesa => mesa.nombre);

        if (mesasPendientes.length > 0) {
            return res.status(400).json({
                mensaje: 'No se puede iniciar la votación porque hay mesas que todavía no entregaron su PDF',
                mesasPendientes
            });
        }

        // Comprobar que la fecha actual esté dentro del período establecido.
        const ahora = new Date();

        if (ahora < votacion.fechaInicio || ahora >= votacion.fechaFin) {
            return res.status(400).json({
                mensaje: 'La votación solo puede iniciarse dentro del período establecido',
                fechaInicio: votacion.fechaInicio,
                fechaFin: votacion.fechaFin
            });
        }

        votacion.estado = 'votacion';
        await votacion.save();

        return res.status(200).json({
            mensaje: 'La votación general fue habilitada correctamente',
            votacion
        });

    } catch (error) {
        console.error('Error al iniciar votación general:', error);

        return res.status(500).json({
            mensaje: 'Error al iniciar la votación general'
        });
    }
};


// 7. FINALIZAR UNA VOTACIÓN
export const finalizarVotacion = async (req, res) => {
    try {
        const administrador = await validarAdministrador(req, res);
        if (!administrador) return;

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                mensaje: 'ID de votación inválido'
            });
        }

        const votacion = await obtenerVotacionParaAdministrador(id);

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'Votación no encontrada'
            });
        }

        if (votacion.estado !== 'votacion') {
            return res.status(400).json({
                mensaje: 'Solo se pueden finalizar votaciones en curso'
            });
        }

        // Contar docentes activos de la institución.
        const totalDocentes = await Usuario.countDocuments({
            institucion: votacion.institucion,
            rol: 'docente',
            estado: 'activo'
        });

        // Contar docentes que ya participaron.
        const totalParticipantes = await ParticipacionVoto.countDocuments({
            votacionIdFK: votacion._id
        });

        const faltanVotar = Math.max(
            totalDocentes - totalParticipantes,
            0
        );

        if (faltanVotar > 0) {
            return res.status(400).json({
                mensaje: 'No se puede finalizar la votación porque todavía hay docentes que no han votado',
                totalDocentes,
                totalParticipantes,
                faltanVotar
            });
        }

        votacion.estado = 'finalizada';
        await votacion.save();

        return res.status(200).json({
            mensaje: 'Votación finalizada correctamente',
            votacion,
            totalDocentes,
            totalParticipantes
        });

    } catch (error) {
        console.error('Error al finalizar votación:', error);

        return res.status(500).json({
            mensaje: 'Error al finalizar la votación'
        });
    }
};

// 8. CONSULTAR RESULTADOS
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

        const votacion = await obtenerVotacionParaUsuario(id, usuario);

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

        const [votos, totalParticipantes] = await Promise.all([
            Voto.find({ votacionIdFK: id }).select('opcionId'),
            ParticipacionVoto.countDocuments({ votacionIdFK: id })
        ]);

        const totalVotos = votos.length;

        const opciones = [
            { id: 'favor', texto: 'Favor' },
            { id: 'contra', texto: 'Contra' },
            { id: 'abstencion', texto: 'Abstención' }
        ];

        const resultados = opciones.map(opcion => {
            const cantidad = votos.filter(
                voto => voto.opcionId === opcion.id
            ).length;

            return {
                opcionId: opcion.id,
                texto: opcion.texto,
                cantidadVotos: cantidad,
                porcentaje: totalVotos > 0
                    ? Number(((cantidad / totalVotos) * 100).toFixed(2))
                    : 0
            };
        });

        const docentesHabilitados = await Usuario.countDocuments({
            institucion: votacion.institucion,
            rol: 'docente',
            estado: 'activo'
        });

        const faltanVotar = Math.max(
            docentesHabilitados - totalParticipantes,
            0
        );

        return res.status(200).json({
            votacion: votacion.titulo,
            estado: votacion.estado,
            totalDocentesHabilitados: docentesHabilitados,
            totalParticipantes,
            faltanVotar,
            porcentajeParticipacion: docentesHabilitados > 0
                ? Number(((totalParticipantes / docentesHabilitados) * 100).toFixed(2))
                : 0,
            totalVotosEmitidos: totalVotos,
            resultados
        });

    } catch (error) {
        console.error('Error al obtener resultados:', error);

        return res.status(500).json({
            mensaje: 'Error al obtener los resultados'
        });
    }
};