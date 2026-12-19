
import mongoose from 'mongoose';

const votoSchema = new mongoose.Schema({

  votacionIdFK: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Votacion',
    required: true,
    immutable: true
  },

  usuarioIdFK: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario',
    required: true,
    immutable: true
  },

  opcionId: {
    type: String,
    required: true,
    trim: true,
    immutable: true
  },

  fechaVoto: {
    type: Date,
    default: Date.now,
    immutable: true
  },

  ipOrigen: {
    type: String,
    default: null,
    immutable: true
  }

}, {
  timestamps: false
});

// Evita registrar dos veces la misma opción
// para un mismo usuario en una votación.
votoSchema.index(
  {
    votacionIdFK: 1,
    usuarioIdFK: 1,
    opcionId: 1
  },
  { unique: true }
);

const Voto = mongoose.model('Voto', votoSchema);

export default Voto;
