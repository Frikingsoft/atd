
import mongoose from 'mongoose';

const votoSchema = new mongoose.Schema({
  votacionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Votacion',
    required: true
  },

  usuarioId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario',
    required: true
  },

  // Un voto puede contener una o varias opciones.
  opcionIds: [{
    type: mongoose.Schema.Types.ObjectId,
    required: true
  }],

  // Peso asignado por el sistema, no por el usuario.
  peso: {
    type: Number,
    default: 1,
    min: 0
  },

  fechaVoto: {
    type: Date,
    default: Date.now
  },

  ipOrigen: {
    type: String,
    default: null
  }

}, {
  timestamps: true
});

// Un único registro de voto por usuario y votación.
// Las votaciones múltiples guardan varias opciones
// dentro del mismo registro.
votoSchema.index(
  { votacionId: 1, usuarioId: 1 },
  { unique: true }
);

const Voto = mongoose.model('Voto', votoSchema);

export default Voto;
