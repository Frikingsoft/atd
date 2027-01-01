
import mongoose from 'mongoose';
import Novedad from '../models/Novedad.js';

const puedeGestionar = (novedad, usuario) =>
  novedad.creadoPorFK.toString() === usuario.id.toString() ||
  usuario.rol === 'admin';

// CREAR NOVEDAD
export const crearNovedad = async (req, res) => {
  try {
    const {
      titulo,
      contenido,
      fechaEvento,
      enlaceAccion,
      textoEnlace
    } = req.body;

    if (!titulo || !contenido) {
      return res.status(400).json({
        mensaje: 'El título y el contenido son obligatorios'
      });
    }

    if (fechaEvento && isNaN(new Date(fechaEvento).getTime())) {
      return res.status(400).json({
        mensaje: 'La fecha del evento no es válida'
      });
    }

    const novedad = await Novedad.create({
      titulo,
      contenido,
      fechaEvento: fechaEvento || null,
      enlaceAccion,
      textoEnlace,
      creadoPorFK: req.user.id,
      publicada: false
    });

    return res.status(201).json({
      mensaje: 'Novedad creada correctamente como borrador',
      novedad
    });

  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al crear la novedad',
      error: error.message
    });
  }
};

// LISTAR NOVEDADES

export const listarNovedades = async (req, res) => {
  try {
    const incluirBorradores =
      req.query.incluirBorradores === 'true' &&
      req.user?.rol === 'admin';

    const filtros = incluirBorradores
      ? {}
      : { publicada: true };

    let consulta = Novedad.find(filtros)
      .populate('creadoPorFK', 'nombre apellido')
      .sort({ createdAt: -1 });

    // El límite es opcional para no afectar otras pantallas.
    if (req.query.limite !== undefined) {
      const limite = Math.min(
        Math.max(parseInt(req.query.limite, 10) || 5, 1),
        20
      );

      consulta = consulta.limit(limite);
    }

    const novedades = await consulta;

    return res.status(200).json({
      total: novedades.length,
      novedades
    });

  } catch (error) {
    console.error('Error al listar las novedades:', error);

    return res.status(500).json({
      mensaje: 'Error al listar las novedades',
      error: error.message
    });
  }
};


// OBTENER UNA NOVEDAD
export const obtenerNovedad = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        mensaje: 'ID de novedad inválido'
      });
    }

    const novedad = await Novedad.findById(id)
      .populate('creadoPorFK', 'nombre apellido');

    if (!novedad) {
      return res.status(404).json({
        mensaje: 'Novedad no encontrada'
      });
    }

    if (!novedad.publicada && !puedeGestionar(novedad, req.user)) {
      return res.status(403).json({
        mensaje: 'No tenés permisos para consultar esta novedad'
      });
    }

    return res.status(200).json(novedad);

  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al obtener la novedad',
      error: error.message
    });
  }
};

// EDITAR NOVEDAD
export const editarNovedad = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        mensaje: 'ID de novedad inválido'
      });
    }

    const novedad = await Novedad.findById(id);

    if (!novedad) {
      return res.status(404).json({
        mensaje: 'Novedad no encontrada'
      });
    }

    if (!puedeGestionar(novedad, req.user)) {
      return res.status(403).json({
        mensaje: 'No tenés permisos para editar esta novedad'
      });
    }

    const camposPermitidos = [
      'titulo',
      'contenido',
      'fechaEvento',
      'enlaceAccion',
      'textoEnlace'
    ];

    for (const campo of camposPermitidos) {
      if (req.body[campo] !== undefined) {
        novedad[campo] = req.body[campo];
      }
    }

    if (
      novedad.fechaEvento &&
      isNaN(new Date(novedad.fechaEvento).getTime())
    ) {
      return res.status(400).json({
        mensaje: 'La fecha del evento no es válida'
      });
    }

    await novedad.save();

    return res.status(200).json({
      mensaje: 'Novedad actualizada correctamente',
      novedad
    });

  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al editar la novedad',
      error: error.message
    });
  }
};

// PUBLICAR NOVEDAD
export const publicarNovedad = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        mensaje: 'ID de novedad inválido'
      });
    }

    const novedad = await Novedad.findById(id);

    if (!novedad) {
      return res.status(404).json({
        mensaje: 'Novedad no encontrada'
      });
    }

    if (!puedeGestionar(novedad, req.user)) {
      return res.status(403).json({
        mensaje: 'No tenés permisos para publicar esta novedad'
      });
    }

    if (novedad.publicada) {
      return res.status(400).json({
        mensaje: 'La novedad ya está publicada'
      });
    }

    novedad.publicada = true;
    await novedad.save();

    return res.status(200).json({
      mensaje: 'Novedad publicada correctamente',
      novedad
    });

  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al publicar la novedad',
      error: error.message
    });
  }
};

// ELIMINAR NOVEDAD
export const eliminarNovedad = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        mensaje: 'ID de novedad inválido'
      });
    }

    const novedad = await Novedad.findById(id);

    if (!novedad) {
      return res.status(404).json({
        mensaje: 'Novedad no encontrada'
      });
    }

    if (!puedeGestionar(novedad, req.user)) {
      return res.status(403).json({
        mensaje: 'No tenés permisos para eliminar esta novedad'
      });
    }

    await novedad.deleteOne();

    return res.status(200).json({
      mensaje: 'Novedad eliminada correctamente'
    });

  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al eliminar la novedad',
      error: error.message
    });
  }
};
