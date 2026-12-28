
import mongoose from 'mongoose';
import Evento from '../models/Evento.js';

// Verifica si el usuario es creador del evento o administrador
const puedeGestionar = (evento, usuario) =>
  evento.creadoPorFK.toString() === usuario.id.toString() ||
  usuario.rol === 'admin';


const filtroEventosVisibles = () => ({
  $or: [
    { votacionFK: null },
    { votacionFK: { $exists: false } },
    {
      $and: [
        { votacionFK: { $ne: null } },
        {
          $or: [
            { fechaFin: null },
            { fechaFin: { $gt: new Date() } }
          ]
        }
      ]
    }
  ]
});

// CREAR EVENTO
export const crearEvento = async (req, res) => {
  try {
    const {
      titulo,
      descripcion,
      fecha,
      fechaFin,
      lugar,
      modalidad,
      tipo,
      subsistema
    } = req.body;

    if (!titulo || !descripcion || !fecha || !modalidad || !tipo || !subsistema) {
      return res.status(400).json({
        mensaje: 'Completá todos los campos obligatorios'
      });
    }

    const fechaInicioDate = new Date(fecha);
    const fechaFinDate = fechaFin ? new Date(fechaFin) : null;

    if (isNaN(fechaInicioDate.getTime())) {
      return res.status(400).json({
        mensaje: 'La fecha de inicio no es válida'
      });
    }

    if (fechaFinDate && isNaN(fechaFinDate.getTime())) {
      return res.status(400).json({
        mensaje: 'La fecha de finalización no es válida'
      });
    }

    if (fechaFinDate && fechaFinDate < fechaInicioDate) {
      return res.status(400).json({
        mensaje: 'La fecha de finalización no puede ser anterior a la fecha de inicio'
      });
    }

    const evento = await Evento.create({
      titulo,
      descripcion,
      fecha: fechaInicioDate,
      fechaFin: fechaFinDate,
      lugar,
      modalidad,
      tipo,
      subsistema,
      creadoPorFK: req.user.id
    });

    return res.status(201).json({
      mensaje: 'Evento creado correctamente',
      evento
    });

  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al crear el evento',
      error: error.message
    });
  }
};

// LISTAR EVENTOS
export const listarEventos = async (req, res) => {
  try {
    const { tipo, modalidad, subsistema } = req.query;

    const filtros = {};

    if (tipo) filtros.tipo = tipo;
    if (modalidad) filtros.modalidad = modalidad;
    if (subsistema) filtros.subsistema = subsistema;

    const eventos = await Evento.find({
      $and: [
        filtros,
        filtroEventosVisibles()
      ]
    })
      .populate('creadoPorFK', 'nombre apellido')
      .populate('votacionFK', 'titulo descripcion estado institucion')
      .sort({ fecha: 1 });

    return res.status(200).json({
      total: eventos.length,
      eventos
    });

  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al listar los eventos',
      error: error.message
    });
  }
};

// PRÓXIMAS ACTIVIDADES

export const obtenerProximosEventos = async (req, res) => {
  try {
    const limite = Math.min(
      Math.max(parseInt(req.query.limite, 10) || 5, 1),
      20
    );

    const ahora = new Date();

    const eventos = await Evento.find({
      $and: [
        {
          $or: [
            { fecha: { $gte: ahora } },
            { fechaFin: { $gt: ahora } }
          ]
        },
        filtroEventosVisibles()
      ]
    })
      .populate('creadoPorFK', 'nombre apellido')
      .populate('votacionFK', 'titulo descripcion estado institucion')
      .sort({ fecha: 1 })
      .limit(limite);

    return res.status(200).json({
      total: eventos.length,
      eventos
    });

  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al obtener las próximas actividades',
      error: error.message
    });
  }
};


// OBTENER UN EVENTO
export const obtenerEvento = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        mensaje: 'ID de evento inválido'
      });
    }

    const evento = await Evento.findById(id)
      .populate('creadoPorFK', 'nombre apellido');

    if (!evento) {
      return res.status(404).json({
        mensaje: 'Evento no encontrado'
      });
    }

    return res.status(200).json(evento);

  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al obtener el evento',
      error: error.message
    });
  }
};

// EDITAR EVENTO
export const editarEvento = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        mensaje: 'ID de evento inválido'
      });
    }

    const evento = await Evento.findById(id);

    if (!evento) {
      return res.status(404).json({
        mensaje: 'Evento no encontrado'
      });
    }

    if (!puedeGestionar(evento, req.user)) {
      return res.status(403).json({
        mensaje: 'No tenés permisos para editar este evento'
      });
    }

    // Validar fechas recibidas
    if (req.body.fecha !== undefined) {
      const fechaNueva = new Date(req.body.fecha);

      if (isNaN(fechaNueva.getTime())) {
        return res.status(400).json({
          mensaje: 'La fecha de inicio no es válida'
        });
      }
    }

    if (req.body.fechaFin !== undefined && req.body.fechaFin !== null && req.body.fechaFin !== '') {
      const fechaFinNueva = new Date(req.body.fechaFin);

      if (isNaN(fechaFinNueva.getTime())) {
        return res.status(400).json({
          mensaje: 'La fecha de finalización no es válida'
        });
      }
    }

    const camposPermitidos = [
      'titulo',
      'descripcion',
      'fecha',
      'fechaFin',
      'lugar',
      'modalidad',
      'tipo',
      'subsistema'
    ];

    camposPermitidos.forEach(campo => {
      if (req.body[campo] !== undefined) {
        evento[campo] = req.body[campo];
      }
    });

    if (
      evento.fechaFin &&
      evento.fechaFin < evento.fecha
    ) {
      return res.status(400).json({
        mensaje: 'La fecha de finalización no puede ser anterior a la fecha de inicio'
      });
    }

    await evento.save();

    return res.status(200).json({
      mensaje: 'Evento actualizado correctamente',
      evento
    });

  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al editar el evento',
      error: error.message
    });
  }
};

// ELIMINAR EVENTO
export const eliminarEvento = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        mensaje: 'ID de evento inválido'
      });
    }

    const evento = await Evento.findById(id);

    if (!evento) {
      return res.status(404).json({
        mensaje: 'Evento no encontrado'
      });
    }

    if (!puedeGestionar(evento, req.user)) {
      return res.status(403).json({
        mensaje: 'No tenés permisos para eliminar este evento'
      });
    }

    await evento.deleteOne();

    return res.status(200).json({
      mensaje: 'Evento eliminado correctamente'
    });

  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al eliminar el evento',
      error: error.message
    });
  }
};
