
import mongoose from 'mongoose';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import crypto from 'crypto';

import Mesa from '../models/Mesa.js';
import Votacion from '../models/Votacion.js';
import Usuario from '../models/Usuario.js';
import MesaPermanente from '../models/MesaPermanente.js';


const corregirNombreArchivo = (nombre) => {
    if (!nombre) return nombre;

    return Buffer.from(nombre, 'latin1').toString('utf8');
};

// --------------------------------------------------
// GRIDFS: DOCUMENTOS PDF DE MESAS
// --------------------------------------------------

const obtenerBucketMesas = () => {
    if (!mongoose.connection.db) {
        throw new Error('MongoDB todavía no está conectado');
    }

    return new mongoose.mongo.GridFSBucket(
        mongoose.connection.db,
        {
            bucketName: 'documentosMesas'
        }
    );
};

// Guardar un PDF en GridFS.
const guardarPDFEnGridFS = async (archivo) => {
    const bucket = obtenerBucketMesas();

    const nombreAlmacenado =
        `${Date.now()}-${crypto.randomUUID()}.pdf`;

    const uploadStream = bucket.openUploadStream(
        nombreAlmacenado,
        {
            contentType: 'application/pdf'
        }
    );

    await pipeline(
        Readable.from(archivo.buffer),
        uploadStream
    );

    return {
        archivoId: uploadStream.id,
        nombreAlmacenado
    };
};

// Eliminar un PDF de GridFS.
const eliminarPDFDeGridFS = async (archivoId) => {
    if (!archivoId) return;

    const bucket = obtenerBucketMesas();

    try {
        await bucket.delete(
            new mongoose.Types.ObjectId(archivoId)
        );
    } catch (error) {
        if (error.code !== 'ENOENT') {
            console.error('Error al eliminar PDF de GridFS:', error);
        }
    }
};

// Validar que el usuario pueda administrar una institución.
//
// Administradores: acceso global.
// Docentes: acceso únicamente a las instituciones de las Mesas Permanentes
// en las que están registrados.
const obtenerAdministrador = async (req, res, institucion) => {
    const usuarioAutorizado = await Usuario.findById(req.user.id);

    if (
        !usuarioAutorizado ||
        usuarioAutorizado.estado !== 'activo'
    ) {
        res.status(403).json({
            mensaje: 'Usuario no autorizado'
        });

        return null;
    }

    // El administrador conserva acceso global.
    if (usuarioAutorizado.rol === 'admin') {
        return usuarioAutorizado;
    }

    // Los docentes necesitan pertenecer a la Mesa Permanente
    // correspondiente a la institución de la votación.
    if (usuarioAutorizado.rol === 'docente' && institucion) {
        const perteneceAMesa = await MesaPermanente.exists({
            titulo: institucion,
            integrantes: usuarioAutorizado._id
        });

        if (perteneceAMesa) {
            return usuarioAutorizado;
        }
    }

    res.status(403).json({
        mensaje: 'No tenés permisos para administrar las mesas de esta institución'
    });

    return null;
};


// Obtener una votación si el usuario tiene acceso a ella.
//
// Administradores: todas las instituciones.
// Docentes: su institución personal y las instituciones de sus
// Mesas Permanentes.
// Votaciones finalizadas: visibles para todos los usuarios activos.
const obtenerVotacion = async (votacionId, usuario) => {
    if (!usuario || usuario.estado !== 'activo') {
        return null;
    }

    const votacion = await Votacion.findById(votacionId);

    if (!votacion) {
        return null;
    }

    if (usuario.rol === 'admin') {
        return votacion;
    }

    if (votacion.estado === 'finalizada') {
        return votacion;
    }

    // Acceso por institución personal.
    if (
        usuario.institucion &&
        usuario.institucion === votacion.institucion
    ) {
        return votacion;
    }

    // Acceso por pertenencia a una Mesa Permanente.
    const perteneceAMesa = await MesaPermanente.exists({
        titulo: votacion.institucion,
        integrantes: usuario._id
    });

    return perteneceAMesa ? votacion : null;
};


// Obtener un usuario activo.
const obtenerUsuarioActivo = async (req) => {
    return Usuario.findById(req.user.id)
        .select('nombre apellido email rol estado institucion');
};


// Obtener mesa y comprobar acceso institucional.
const obtenerMesaInstitucional = async (mesaId, usuario) => {
    if (!mongoose.Types.ObjectId.isValid(mesaId)) {
        return null;
    }

    const mesa = await Mesa.findById(mesaId);

    if (!mesa) {
        return null;
    }

    const votacion = await obtenerVotacion(
        mesa.votacionId,
        usuario
    );

    if (!votacion) {
        return null;
    }

    return { mesa, votacion };
};


// 1. CREAR MESA
export const crearMesa = async (req, res) => {
    try {
        const { votacionId } = req.params;
        const { nombre, descripcion } = req.body;

        if (!mongoose.Types.ObjectId.isValid(votacionId)) {
            return res.status(400).json({
                mensaje: 'ID de votación inválido'
            });
        }

        if (!nombre || !nombre.trim()) {
            return res.status(400).json({
                mensaje: 'El nombre de la mesa es obligatorio'
            });
        }

        const votacion = await Votacion.findById(votacionId);

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'Votación no encontrada'
            });
        }

        const administrador = await obtenerAdministrador(
            req,
            res,
            votacion.institucion
        );

        if (!administrador) return;

        if (!['preparacion', 'trabajo_mesas'].includes(votacion.estado)) {
            return res.status(400).json({
                mensaje: 'No se pueden crear mesas en esta etapa de la votación'
            });
        }

        const mesaExistente = await Mesa.findOne({
            votacionId,
            nombre: nombre.trim()
        });

        if (mesaExistente) {
            return res.status(409).json({
                mensaje: 'Ya existe una mesa con ese nombre en esta votación'
            });
        }

        const mesa = await Mesa.create({
            votacionId,
            nombre: nombre.trim(),
            descripcion: descripcion || '',
            integrantes: [],
            puntosAsignados: [],
            documentoPDF: null,
            pdfBloqueado: false
        });

        return res.status(201).json({
            mensaje: 'Mesa creada correctamente',
            mesa
        });

    } catch (error) {
        console.error('Error al crear mesa:', error);

        return res.status(500).json({
            mensaje: 'Error al crear la mesa'
        });
    }
};


// 2. LISTAR MESAS DE UNA VOTACIÓN
export const listarMesas = async (req, res) => {
    try {
        const { votacionId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(votacionId)) {
            return res.status(400).json({
                mensaje: 'ID de votación inválido'
            });
        }

        const usuario = await obtenerUsuarioActivo(req);

        if (!usuario || usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'Usuario no autorizado'
            });
        }

        const votacion = await obtenerVotacion(
            votacionId,
            usuario
        );

        if (!votacion) {
            return res.status(404).json({
                mensaje: 'Votación no encontrada'
            });
        }

        const mesas = await Mesa.find({ votacionId })
            .select(
                'nombre descripcion integrantes puntosAsignados documentoPDF pdfBloqueado'
            )
            .populate('integrantes', 'nombre apellido email')
            .sort({ nombre: 1 })
            .lean();

        return res.status(200).json({
            total: mesas.length,
            mesas
        });

    } catch (error) {
        console.error('Error al listar mesas:', error);

        return res.status(500).json({
            mensaje: 'Error al obtener las mesas'
        });
    }
};



// 3. CONSULTAR UNA MESA
export const obtenerMesa = async (req, res) => {
    try {
        const usuario = await obtenerUsuarioActivo(req);

        if (!usuario || usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'Usuario no autorizado'
            });
        }

        const resultado = await obtenerMesaInstitucional(
            req.params.id,
            usuario
        );

        if (!resultado) {
            return res.status(404).json({
                mensaje: 'Mesa no encontrada'
            });
        }

        const { mesa } = resultado;

        await mesa.populate(
            'integrantes',
            'nombre apellido email'
        );

        return res.status(200).json({
            mesa
        });

    } catch (error) {
        console.error('Error al consultar mesa:', error);

        return res.status(500).json({
            mensaje: 'Error al obtener la mesa'
        });
    }
};

// 4. EDITAR MESA, INTEGRANTES Y PUNTOS
export const editarMesa = async (req, res) => {
    try {
        const usuario = await obtenerUsuarioActivo(req);

        if (!usuario || usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'Usuario no autorizado'
            });
        }

        const resultado = await obtenerMesaInstitucional(
            req.params.id,
            usuario
        );

        if (!resultado) {
            return res.status(404).json({
                mensaje: 'Mesa no encontrada'
            });
        }

        const { mesa, votacion } = resultado;

        const administrador = await obtenerAdministrador(
            req,
            res,
            votacion.institucion
        );

        if (!administrador) return;

        // Solo se permite editar durante estas etapas.
        if (!['preparacion', 'trabajo_mesas'].includes(votacion.estado)) {
            return res.status(400).json({
                mensaje: 'No se puede editar una mesa en esta etapa'
            });
        }

        const {
            nombre,
            descripcion,
            integrantes,
            puntosAsignados
        } = req.body;

        // Comprobar que se haya enviado al menos un campo editable.
        if (
            nombre === undefined &&
            descripcion === undefined &&
            integrantes === undefined &&
            puntosAsignados === undefined
        ) {
            return res.status(400).json({
                mensaje: 'Debes enviar al menos un campo para modificar'
            });
        }

        // 1. Validar nombre.
        if (nombre !== undefined) {
            if (
                typeof nombre !== 'string' ||
                !nombre.trim()
            ) {
                return res.status(400).json({
                    mensaje: 'El nombre no puede estar vacío'
                });
            }

            if (nombre.trim().length > 100) {
                return res.status(400).json({
                    mensaje: 'El nombre no puede superar los 100 caracteres'
                });
            }

            const duplicada = await Mesa.findOne({
                votacionId: mesa.votacionId,
                nombre: nombre.trim(),
                _id: { $ne: mesa._id }
            });

            if (duplicada) {
                return res.status(409).json({
                    mensaje: 'Ya existe otra mesa con ese nombre'
                });
            }
        }

        // 2. Validar descripción.
        if (descripcion !== undefined) {
            if (typeof descripcion !== 'string') {
                return res.status(400).json({
                    mensaje: 'La descripción debe ser un texto'
                });
            }

            if (descripcion.length > 1000) {
                return res.status(400).json({
                    mensaje: 'La descripción no puede superar los 1000 caracteres'
                });
            }
        }

        // 3. Validar integrantes, si fueron enviados.
        let docentesValidados = null;

        if (integrantes !== undefined) {
            if (!Array.isArray(integrantes)) {
                return res.status(400).json({
                    mensaje: 'Debes enviar un listado de integrantes'
                });
            }

            const idsIntegrantes = integrantes.map(String);

            if (new Set(idsIntegrantes).size !== idsIntegrantes.length) {
                return res.status(400).json({
                    mensaje: 'No puedes repetir integrantes'
                });
            }

            if (
                !idsIntegrantes.every(id =>
                    mongoose.Types.ObjectId.isValid(id)
                )
            ) {
                return res.status(400).json({
                    mensaje: 'Uno o más identificadores de integrantes son inválidos'
                });
            }

            docentesValidados = await Usuario.find({
                _id: { $in: idsIntegrantes },
                rol: 'docente',
                estado: 'activo',
                institucion: votacion.institucion
            }).select('_id');

            if (docentesValidados.length !== idsIntegrantes.length) {
                return res.status(400).json({
                    mensaje: 'Todos los integrantes deben ser docentes activos de la institución de la votación'
                });
            }

            const docentesEnOtrasMesas = await Mesa.find({
                votacionId: mesa.votacionId,
                _id: { $ne: mesa._id },
                integrantes: { $in: idsIntegrantes }
            }).select('nombre integrantes');

            if (docentesEnOtrasMesas.length > 0) {
                return res.status(409).json({
                    mensaje: 'Uno o más docentes ya pertenecen a otra mesa de esta votación.',
                    mesas: docentesEnOtrasMesas.map(mesa => mesa.nombre)
                });
            }
        }

        // 4. Validar puntos, si fueron enviados.
        let puntosValidados = null;

        if (puntosAsignados !== undefined) {
            if (!Array.isArray(puntosAsignados)) {
                return res.status(400).json({
                    mensaje: 'Debes enviar un listado de puntos'
                });
            }

            const idsPuntos = puntosAsignados.map(String);

            if (new Set(idsPuntos).size !== idsPuntos.length) {
                return res.status(400).json({
                    mensaje: 'No puedes asignar un mismo punto dos veces'
                });
            }

            if (
                !idsPuntos.every(id =>
                    mongoose.Types.ObjectId.isValid(id)
                )
            ) {
                return res.status(400).json({
                    mensaje: 'Uno o más identificadores de puntos son inválidos'
                });
            }

            const puntosDisponibles = votacion.puntos.map(punto =>
                punto._id.toString()
            );

            if (!idsPuntos.every(id => puntosDisponibles.includes(id))) {
                return res.status(400).json({
                    mensaje: 'Uno o más puntos no pertenecen a esta votación'
                });
            }

            // Comprobar que los puntos no estén asignados a otra mesa.
            const otrasMesas = await Mesa.find({
                votacionId: mesa.votacionId,
                _id: { $ne: mesa._id },
                puntosAsignados: { $in: idsPuntos }
            });

            if (otrasMesas.length > 0) {
                return res.status(409).json({
                    mensaje: 'Uno o más puntos ya están asignados a otra mesa',
                    mesas: otrasMesas.map(otraMesa => otraMesa.nombre)
                });
            }

            puntosValidados = idsPuntos;
        }

        // 5. Aplicar únicamente los campos enviados.
        if (nombre !== undefined) {
            mesa.nombre = nombre.trim();
        }

        if (descripcion !== undefined) {
            mesa.descripcion = descripcion.trim();
        }

        if (docentesValidados !== null) {
            mesa.integrantes = docentesValidados.map(docente => docente._id);
        }

        if (puntosValidados !== null) {
            mesa.puntosAsignados = puntosValidados;
        }

        await mesa.save();

        await mesa.populate('integrantes', 'nombre apellido email');

        return res.status(200).json({
            mensaje: 'Mesa actualizada correctamente',
            mesa
        });

    } catch (error) {
        console.error('Error al editar mesa:', error);

        if (error.code === 11000) {
            return res.status(409).json({
                mensaje: 'Ya existe una mesa con ese nombre en esta votación'
            });
        }

        return res.status(500).json({
            mensaje: 'Error al actualizar la mesa'
        });
    }
};




// 7. SUBIR PDF DE LA MESA
// Solamente los docentes activos que integran la mesa pueden entregar el PDF.
export const subirDocumento = async (req, res) => {
    let nuevoArchivoId = null;

    try {
        const { id } = req.params;

        const usuario = await Usuario.findById(req.user.id);

        if (!usuario || usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'Usuario no autorizado'
            });
        }

        if (usuario.rol !== 'docente') {
            return res.status(403).json({
                mensaje: 'Solo los docentes pueden entregar documentos de mesa'
            });
        }

        const resultado = await obtenerMesaInstitucional(
            id,
            usuario
        );

        if (!resultado) {
            return res.status(404).json({
                mensaje: 'Mesa no encontrada'
            });
        }

        const { mesa, votacion } = resultado;

        if (votacion.estado !== 'trabajo_mesas') {
            return res.status(400).json({
                mensaje: 'Solo se pueden entregar documentos durante el trabajo de mesas'
            });
        }

        const esIntegrante = mesa.integrantes.some(
            integrante =>
                integrante.toString() === usuario._id.toString()
        );

        if (!esIntegrante) {
            return res.status(403).json({
                mensaje: 'No perteneces a esta mesa'
            });
        }

        if (!req.file) {
            return res.status(400).json({
                mensaje: 'Debes seleccionar un archivo PDF'
            });
        }

        if (mesa.pdfBloqueado) {
            return res.status(409).json({
                mensaje: 'La entrega está bloqueada. Un administrador debe habilitar una corrección'
            });
        }

        // Guardar el archivo nuevo en MongoDB Atlas.
        const archivoGuardado = await guardarPDFEnGridFS(req.file);

        nuevoArchivoId = archivoGuardado.archivoId;

        const archivoAnterior = mesa.documentoPDF;

        mesa.documentoPDF = {
            nombreOriginal: corregirNombreArchivo(req.file.originalname),
            nombreAlmacenado: archivoGuardado.nombreAlmacenado,
            archivoId: archivoGuardado.archivoId,
            archivoUrl: `/api/mesas/${mesa._id}/documento`,
            tipoArchivo: 'application/pdf',
            tamano: req.file.size,
            fechaSubida: new Date()
        };

        mesa.pdfBloqueado = true;

        await mesa.save();

        // Eliminar el PDF anterior después de guardar correctamente el nuevo.
        if (archivoAnterior?.archivoId) {
            await eliminarPDFDeGridFS(archivoAnterior.archivoId);
        }

        return res.status(200).json({
            mensaje: 'Documento PDF entregado correctamente',
            mesa
        });

    } catch (error) {
        // Si falla el guardado de la mesa, limpiar el PDF recién subido.
        if (nuevoArchivoId) {
            await eliminarPDFDeGridFS(nuevoArchivoId);
        }

        console.error('Error al subir documento:', error);

        return res.status(500).json({
            mensaje: 'Error al entregar el documento PDF'
        });
    }
};



// 8. DESCARGAR PDF DE LA MESA
export const descargarDocumento = async (req, res) => {
    try {
        const usuario = await Usuario.findById(req.user.id);

        if (!usuario || usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'Usuario no autorizado'
            });
        }

        const resultado = await obtenerMesaInstitucional(
            req.params.id,
            usuario
        );

        if (!resultado) {
            return res.status(404).json({
                mensaje: 'Mesa no encontrada'
            });
        }

        const { mesa } = resultado;

        if (!mesa.documentoPDF) {
            return res.status(404).json({
                mensaje: 'La mesa todavía no ha entregado su documento'
            });
        }

        const documento = mesa.documentoPDF;

        if (!documento.archivoId) {
            return res.status(404).json({
                mensaje: 'No se encontró el archivo PDF'
            });
        }

        const bucket = obtenerBucketMesas();

        res.setHeader('Content-Type', 'application/pdf');

        res.setHeader(
            'Content-Disposition',
            `attachment; filename*=UTF-8''${encodeURIComponent(documento.nombreOriginal)}`
        );

        const descarga = bucket.openDownloadStream(
            documento.archivoId
        );

        try {
            await pipeline(descarga, res);
        } catch (error) {
            console.error('Error al transmitir PDF desde GridFS:', error);

            if (!res.headersSent) {
                return res.status(404).json({
                    mensaje: 'No se pudo encontrar el documento'
                });
            }

            res.destroy(error);
        }

    } catch (error) {
        console.error('Error al descargar documento:', error);

        if (!res.headersSent) {
            return res.status(500).json({
                mensaje: 'Error al descargar el documento'
            });
        }
    }
};


// 9. HABILITAR CORRECCIÓN DEL PDF
export const habilitarCorreccion = async (req, res) => {
    try {
        const usuario = await obtenerUsuarioActivo(req);

        if (!usuario || usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'Usuario no autorizado'
            });
        }

        const resultado = await obtenerMesaInstitucional(
            req.params.id,
            usuario
        );

        if (!resultado) {
            return res.status(404).json({
                mensaje: 'Mesa no encontrada'
            });
        }

        const { mesa, votacion } = resultado;

        const administrador = await obtenerAdministrador(
            req,
            res,
            votacion.institucion
        );

        if (!administrador) return;

        if (votacion.estado !== 'trabajo_mesas') {
            return res.status(400).json({
                mensaje: 'Solo se pueden habilitar correcciones durante el trabajo de mesas'
            });
        }

        if (!mesa.documentoPDF) {
            return res.status(400).json({
                mensaje: 'La mesa todavía no ha entregado un documento'
            });
        }

        if (!mesa.pdfBloqueado) {
            return res.status(400).json({
                mensaje: 'La entrega ya está habilitada para modificaciones'
            });
        }

        mesa.pdfBloqueado = false;

        await mesa.save();

        return res.status(200).json({
            mensaje: 'Se habilitó la corrección del documento',
            mesa
        });

    } catch (error) {
        console.error('Error al habilitar corrección:', error);

        return res.status(500).json({
            mensaje: 'Error al habilitar la corrección'
        });
    }
};


// 10. ELIMINAR MESA
export const eliminarMesa = async (req, res) => {
    try {
        const usuario = await obtenerUsuarioActivo(req);

        if (!usuario || usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'Usuario no autorizado'
            });
        }

        const resultado = await obtenerMesaInstitucional(
            req.params.id,
            usuario
        );

        if (!resultado) {
            return res.status(404).json({
                mensaje: 'Mesa no encontrada'
            });
        }

        const { mesa, votacion } = resultado;

        const administrador = await obtenerAdministrador(
            req,
            res,
            votacion.institucion
        );

        if (!administrador) return;

        if (!['preparacion', 'trabajo_mesas'].includes(votacion.estado)) {
            return res.status(400).json({
                mensaje: 'No se puede eliminar una mesa en esta etapa'
            });
        }

        // Guardar el identificador del archivo antes de eliminar la mesa.
        const archivoId = mesa.documentoPDF?.archivoId;

        await Mesa.findByIdAndDelete(mesa._id);

        if (archivoId) {
            await eliminarPDFDeGridFS(archivoId);
        }

        return res.status(200).json({
            mensaje: 'Mesa eliminada correctamente'
        });

    } catch (error) {
        console.error('Error al eliminar mesa:', error);

        return res.status(500).json({
            mensaje: 'Error al eliminar la mesa'
        });
    }
};
