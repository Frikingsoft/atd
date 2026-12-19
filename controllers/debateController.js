
import mongoose from 'mongoose';
import Debate from '../models/Debate.js';
import Material from '../models/Material.js';

// 1. PUBLICAR UN COMENTARIO O RESPUESTA
export const crearDebate = async (req, res) => {
  try {
    const { materialId } = req.params;
    const { mensaje, respuestaPadre } = req.body;

    if (!mongoose.Types.ObjectId.isValid(materialId)) {
      return res.status(400).json({
        mensaje: 'ID de material inválido'
      });
    }

    if (!mensaje || !mensaje.trim()) {
      return res.status(400).json({
        mensaje: 'El mensaje es obligatorio'
      });
    }

    const material = await Material.findOne({
      _id: materialId,
      activo: true
    });

    if (!material) {
      return res.status(404).json({
        mensaje: 'Material no encontrado o inactivo'
      });
    }

    // Si es una respuesta, comprobar que el comentario padre exista
    // y pertenezca al mismo material.
    if (respuestaPadre) {
      if (!mongoose.Types.ObjectId.isValid(respuestaPadre)) {
        return res.status(400).json({
          mensaje: 'ID del comentario padre inválido'
        });
      }

      const padre = await Debate.findOne({
        _id: respuestaPadre,
        materialId
      });

      if (!padre) {
        return res.status(404).json({
          mensaje: 'El comentario al que intentas responder no existe'
        });
      }
    }

    const nuevoDebate = await Debate.create({
      materialId,
      usuarioId: req.user.id,
      mensaje: mensaje.trim(),
      respuestaPadre: respuestaPadre || null
    });

    await nuevoDebate.populate(
      'usuarioId',
      'nombre apellido'
    );

    return res.status(201).json({
      mensaje: 'Comentario publicado correctamente',
      debate: nuevoDebate
    });

  } catch (error) {
    console.error('Error al crear debate:', error);

    return res.status(500).json({
      mensaje: 'Error al publicar el comentario'
    });
  }
};


// 2. LISTAR LOS COMENTARIOS DE UN MATERIAL
export const listarDebates = async (req, res) => {
  try {
    const { materialId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(materialId)) {
      return res.status(400).json({
        mensaje: 'ID de material inválido'
      });
    }

    const material = await Material.findOne({
      _id: materialId,
      activo: true
    });

    if (!material) {
      return res.status(404).json({
        mensaje: 'Material no encontrado o inactivo'
      });
    }

    const debates = await Debate.find({ materialId })
      .populate('usuarioId', 'nombre apellido')
      .sort({ fechaCreacion: 1 })
      .lean();

    return res.status(200).json({
      total: debates.length,
      debates
    });

  } catch (error) {
    console.error('Error al listar debates:', error);

    return res.status(500).json({
      mensaje: 'Error al obtener los comentarios'
    });
  }
};


// 3. EDITAR UN COMENTARIO
export const editarDebate = async (req, res) => {
  try {
    const { id } = req.params;
    const { mensaje } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        mensaje: 'ID de comentario inválido'
      });
    }

    if (!mensaje || !mensaje.trim()) {
      return res.status(400).json({
        mensaje: 'El mensaje es obligatorio'
      });
    }

    const debate = await Debate.findById(id);

    if (!debate) {
      return res.status(404).json({
        mensaje: 'Comentario no encontrado'
      });
    }

    const esAutor = debate.usuarioId.toString() === req.user.id;
    const esAdmin = req.user.rol === 'admin';

    if (!esAutor && !esAdmin) {
      return res.status(403).json({
        mensaje: 'No tienes permiso para editar este comentario'
      });
    }

    debate.mensaje = mensaje.trim();
    debate.editado = true;

    await debate.save();

    return res.status(200).json({
      mensaje: 'Comentario actualizado correctamente',
      debate
    });

  } catch (error) {
    console.error('Error al editar debate:', error);

    return res.status(500).json({
      mensaje: 'Error al editar el comentario'
    });
  }
};


// 4. ELIMINAR UN COMENTARIO
export const eliminarDebate = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        mensaje: 'ID de comentario inválido'
      });
    }

    const debate = await Debate.findById(id);

    if (!debate) {
      return res.status(404).json({
        mensaje: 'Comentario no encontrado'
      });
    }

    const esAutor = debate.usuarioId.toString() === req.user.id;
    const esAdmin = req.user.rol === 'admin';

    if (!esAutor && !esAdmin) {
      return res.status(403).json({
        mensaje: 'No tienes permiso para eliminar este comentario'
      });
    }

    // Si tiene respuestas, conservamos el comentario para
    // no romper la estructura de la conversación.
    const tieneRespuestas = await Debate.exists({
      respuestaPadre: debate._id
    });

    if (tieneRespuestas) {
      debate.mensaje = 'Este comentario fue eliminado.';
      debate.editado = true;
      await debate.save();
    } else {
      await debate.deleteOne();
    }

    return res.status(200).json({
      mensaje: 'Comentario eliminado correctamente'
    });

  } catch (error) {
    console.error('Error al eliminar debate:', error);

    return res.status(500).json({
      mensaje: 'Error al eliminar el comentario'
    });
  }
};


// 5. APOYAR O QUITAR EL APOYO A UN COMENTARIO
export const alternarApoyo = async (req, res) => {
  try {
    const { id } = req.params;
    const usuarioId = req.user.id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        mensaje: 'ID de comentario inválido'
      });
    }

    const debate = await Debate.findById(id);

    if (!debate) {
      return res.status(404).json({
        mensaje: 'Comentario no encontrado'
      });
    }

    if (debate.usuarioId.toString() === usuarioId.toString()) {

      return res.status(400).json({
        mensaje: 'No puedes apoyar tu propio comentario'
      });
    }

    // Comprobar si el usuario ya apoyó.
    const yaApoyado = debate.apoyos.some(
      apoyo => apoyo.toString() === usuarioId.toString()
    );

    let resultado;

    if (yaApoyado) {
      resultado = await Debate.updateOne(
        { _id: id },
        { $pull: { apoyos: usuarioId } }
      );
    } else {
      resultado = await Debate.updateOne(
        { _id: id },
        { $addToSet: { apoyos: usuarioId } }
      );
    }

    // Consultar nuevamente el documento actualizado.
    const debateActualizado = await Debate.findById(id);

    return res.status(200).json({
      mensaje: yaApoyado
        ? 'Apoyo retirado correctamente'
        : 'Apoyo registrado correctamente',

      totalApoyos: debateActualizado.apoyos.length,

      apoyadoPorMi: !yaApoyado
    });

  } catch (error) {
    console.error('Error al alternar apoyo:', error);

    return res.status(500).json({
      mensaje: 'Error al procesar el apoyo'
    });
  }
};
