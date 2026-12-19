
import mongoose from 'mongoose';
import Votacion from '../models/Votacion.js';
import Voto from '../models/Voto.js';
import Material from '../models/Material.js';

// Función auxiliar: comprobar permisos de gestión.
const puedeGestionar = (votacion, usuario) => {
  return (
    votacion.creador.toString() === usuario.id.toString() ||
    usuario.rol === 'admin'
  );
};

// 1. CREAR UNA VOTACIÓN
export const crearVotacion = async (req, res) => {
  try {
    const {
      titulo,
      descripcion,
      materialRelacionado,
      categoria,
      opciones,
      tipoVotacion,
      requiereRegistro,
      fechaInicio,
      fechaFin
    } = req.body;

    if (!titulo || !titulo.trim()) {
      return res.status(400).json({
        mensaje: 'El título es obligatorio'
      });
    }

    if (!Array.isArray(opciones) || opciones.length < 2) {
      return res.status(400).json({
        mensaje: 'La votación debe tener al menos dos opciones'
      });
    }

    const tiposPermitidos = ['simple', 'multiple', 'ponderada'];

    if (tipoVotacion && !tiposPermitidos.includes(tipoVotacion)) {
      return res.status(400).json({
        mensaje: 'Tipo de votación inválido'
      });
    }

    const inicio = new Date(fechaInicio);
    const fin = new Date(fechaFin);

    if (
      !fechaInicio ||
      !fechaFin ||
      Number.isNaN(inicio.getTime()) ||
      Number.isNaN(fin.getTime()) ||
      fin <= inicio
    ) {
      return res.status(400).json({
        mensaje: 'Las fechas de inicio y fin no son válidas'
      });
    }

    const opcionesValidas = opciones.every(
      opcion => opcion.texto && opcion.texto.trim()
    );

    if (!opcionesValidas) {
      return res.status(400).json({
        mensaje: 'Todas las opciones deben tener un texto'
      });
    }

    if (materialRelacionado) {
      if (!mongoose.Types.ObjectId.isValid(materialRelacionado)) {
        return res.status(400).json({
          mensaje: 'ID de material inválido'
        });
      }

      const material = await Material.findOne({
        _id: materialRelacionado,
        activo: true
      });

      if (!material) {
        return res.status(404).json({
          mensaje: 'El material relacionado no existe o está inactivo'
        });
      }
    }

    const nuevaVotacion = await Votacion.create({
      titulo: titulo.trim(),
      descripcion,
      materialRelacionado: materialRelacionado || null,
      categoria,
      opciones,
      tipoVotacion: tipoVotacion || 'simple',
      requiereRegistro: requiereRegistro ?? true,
      fechaInicio: inicio,
      fechaFin: fin,
      estado: 'programada',
      creador: req.user.id
    });

    return res.status(201).json({
      mensaje: 'Votación creada correctamente',
      votacion: nuevaVotacion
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
    const { estado, categoria, tipoVotacion } = req.query;

    const filtros = {};

    if (estado) filtros.estado = estado;
    if (categoria) filtros.categoria = categoria;
    if (tipoVotacion) filtros.tipoVotacion = tipoVotacion;

    const votaciones = await Votacion.find(filtros)
      .populate('creador', 'nombre apellido')
      .populate('materialRelacionado', 'titulo')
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

    const votacion = await Votacion.findById(id)
      .populate('creador', 'nombre apellido')
      .populate('materialRelacionado', 'titulo');

    if (!votacion) {
      return res.status(404).json({
        mensaje: 'Votación no encontrada'
      });
    }
    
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

    if (!puedeGestionar(votacion, req.user)) {
      return res.status(403).json({
        mensaje: 'No tienes permiso para editar esta votación'
      });
    }

    if (votacion.estado !== 'programada') {
      return res.status(400).json({
        mensaje: 'Solo se pueden editar votaciones programadas'
      });
    }

    const votosExistentes = await Voto.exists({
      votacionId: id
    });

    if (votosExistentes) {
      return res.status(400).json({
        mensaje: 'No se puede editar una votación que ya tiene votos'
      });
    }

    const camposPermitidos = [
      'titulo',
      'descripcion',
      'categoria',
      'opciones',
      'tipoVotacion',
      'requiereRegistro',
      'fechaInicio',
      'fechaFin'
    ];

    camposPermitidos.forEach(campo => {
      if (req.body[campo] !== undefined) {
        votacion[campo] = req.body[campo];
      }
    });

    if (req.body.titulo !== undefined && !req.body.titulo.trim()) {
      return res.status(400).json({
        mensaje: 'El título no puede estar vacío'
      });
    }

    if (req.body.opciones !== undefined) {
      if (
        !Array.isArray(req.body.opciones) ||
        req.body.opciones.length < 2 ||
        !req.body.opciones.every(opcion => opcion.texto?.trim())
      ) {
        return res.status(400).json({
          mensaje: 'Debes proporcionar al menos dos opciones válidas'
        });
      }
    }

    if (req.body.tipoVotacion !== undefined &&
        !['simple', 'multiple', 'ponderada'].includes(req.body.tipoVotacion)) {
      return res.status(400).json({
        mensaje: 'Tipo de votación inválido'
      });
    }

    const inicio = new Date(votacion.fechaInicio);
    const fin = new Date(votacion.fechaFin);

    if (
      Number.isNaN(inicio.getTime()) ||
      Number.isNaN(fin.getTime()) ||
      fin <= inicio
    ) {
      return res.status(400).json({
        mensaje: 'Las fechas de la votación no son válidas'
      });
    }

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


// 5. ACTIVAR UNA VOTACIÓN
export const activarVotacion = async (req, res) => {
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

    if (!puedeGestionar(votacion, req.user)) {
      return res.status(403).json({
        mensaje: 'No tienes permiso para activar esta votación'
      });
    }

    if (votacion.estado !== 'programada') {
      return res.status(400).json({
        mensaje: 'Solo se pueden activar votaciones programadas'
      });
    }

    const ahora = new Date();

    if (ahora < votacion.fechaInicio || ahora >= votacion.fechaFin) {
      return res.status(400).json({
        mensaje: 'La votación solo puede activarse dentro de su período programado',
        fechaInicio: votacion.fechaInicio,
        fechaFin: votacion.fechaFin
      });
    }

    votacion.estado = 'activa';
    await votacion.save();

    return res.status(200).json({
      mensaje: 'Votación activada correctamente',
      votacion
    });

  } catch (error) {
    console.error('Error al activar votación:', error);

    return res.status(500).json({
      mensaje: 'Error al activar la votación'
    });
  }
};


// 6. FINALIZAR UNA VOTACIÓN
export const finalizarVotacion = async (req, res) => {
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

    if (!puedeGestionar(votacion, req.user)) {
      return res.status(403).json({
        mensaje: 'No tienes permiso para finalizar esta votación'
      });
    }

    if (votacion.estado !== 'activa') {
      return res.status(400).json({
        mensaje: 'Solo se pueden finalizar votaciones activas'
      });
    }

    votacion.estado = 'finalizada';
    await votacion.save();

    return res.status(200).json({
      mensaje: 'Votación finalizada correctamente',
      votacion
    });

  } catch (error) {
    console.error('Error al finalizar votación:', error);

    return res.status(500).json({
      mensaje: 'Error al finalizar la votación'
    });
  }
};


// 7. REGISTRAR UN VOTO
export const registrarVoto = async (req, res) => {
  try {
    const { id } = req.params;
    const { opcionIds } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        mensaje: 'ID de votación inválido'
      });
    }

    if (!Array.isArray(opcionIds) || opcionIds.length === 0) {
      return res.status(400).json({
        mensaje: 'Debes seleccionar al menos una opción'
      });
    }

    if (opcionIds.some(opcionId =>
      !mongoose.Types.ObjectId.isValid(opcionId)
    )) {
      return res.status(400).json({
        mensaje: 'Uno o más identificadores de opción son inválidos'
      });
    }

    if (new Set(opcionIds.map(String)).size !== opcionIds.length) {
      return res.status(400).json({
        mensaje: 'No puedes seleccionar la misma opción más de una vez'
      });
    }

    const votacion = await Votacion.findById(id);

    if (!votacion) {
      return res.status(404).json({
        mensaje: 'Votación no encontrada'
      });
    }

    const ahora = new Date();

    if (
      votacion.estado !== 'activa' ||
      ahora < votacion.fechaInicio ||
      ahora >= votacion.fechaFin
    ) {
      return res.status(400).json({
        mensaje: 'La votación no está disponible para recibir votos'
      });
    }

    if (
      votacion.tipoVotacion === 'simple' &&
      opcionIds.length !== 1
    ) {
      return res.status(400).json({
        mensaje: 'Esta votación permite seleccionar una sola opción'
      });
    }

    if (
      votacion.tipoVotacion === 'ponderada' &&
      opcionIds.length !== 1
    ) {
      return res.status(400).json({
        mensaje: 'Esta votación permite seleccionar una sola opción'
      });
    }

    const opcionesValidas = opcionIds.every(opcionId =>
      votacion.opciones.some(
        opcion => opcion._id.toString() === opcionId
      )
    );

    if (!opcionesValidas) {
      return res.status(400).json({
        mensaje: 'Una o más opciones no pertenecen a esta votación'
      });
    }

    try {
      const nuevoVoto = await Voto.create({
        votacionId: id,
        usuarioId: req.user.id,
        opcionIds,
        peso: 1,
        ipOrigen: req.ip
      });

      return res.status(201).json({
        mensaje: 'Voto registrado correctamente',
        voto: nuevoVoto
      });

    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          mensaje: 'Ya has votado en esta votación'
        });
      }

      throw error;
    }

  } catch (error) {
    console.error('Error al registrar voto:', error);

    return res.status(500).json({
      mensaje: 'Error al registrar el voto'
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

    const votacion = await Votacion.findById(id);

    if (!votacion) {
      return res.status(404).json({
        mensaje: 'Votación no encontrada'
      });
    }

    const votos = await Voto.find({ votacionId: id });

    const resultados = votacion.opciones.map(opcion => {
      const votosOpcion = votos.filter(voto =>
        voto.opcionIds.some(
          opcionId => opcionId.toString() === opcion._id.toString()
        )
      );

      const totalPonderado = votosOpcion.reduce(
        (total, voto) => total + voto.peso,
        0
      );

      return {
        opcionId: opcion._id,
        texto: opcion.texto,
        cantidadVotos: votosOpcion.length,
        totalPonderado
      };
    });

    return res.status(200).json({
      votacion: votacion.titulo,
      estado: votacion.estado,
      totalParticipantes: votos.length,
      resultados
    });

  } catch (error) {
    console.error('Error al obtener resultados:', error);

    return res.status(500).json({
      mensaje: 'Error al obtener los resultados'
    });
  }
};
