
import mongoose from 'mongoose';
import Voto from '../models/Voto.js';

// CONSULTAR MIS VOTOS
export const listarMisVotos = async (req, res) => {
  try {
    const votos = await Voto.find({
      usuarioIdFK: req.user.id
    })
      .populate('votacionIdFK', 'titulo tipoVotacion estado')
      .sort({ fechaVoto: -1 });

    return res.status(200).json({
      total: votos.length,
      votos
    });

  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al consultar tus votos',
      error: error.message
    });
  }
};

// CONSULTAR VOTOS DE UNA VOTACIÓN (ADMINISTRADOR)
export const listarVotosPorVotacion = async (req, res) => {
  try {
    const { votacionId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(votacionId)) {
      return res.status(400).json({
        mensaje: 'ID de votación inválido'
      });
    }

    const votos = await Voto.find({
      votacionIdFK: votacionId
    })
      .populate('usuarioIdFK', 'nombre apellido email')
      .populate('votacionIdFK', 'titulo')
      .sort({ fechaVoto: 1 });

    return res.status(200).json({
      total: votos.length,
      votos
    });

  } catch (error) {
    return res.status(500).json({
      mensaje: 'Error al consultar los votos',
      error: error.message
    });
  }
};
