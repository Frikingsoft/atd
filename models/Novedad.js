
import mongoose from 'mongoose';

const novedadSchema = new mongoose.Schema({

  titulo: {
    type: String,
    required: true,
    trim: true
  },

  contenido: {
    type: String,
    required: true,
    trim: true
  },

  fechaEvento: {
    type: Date,
    default: null
  },

  enlaceAccion: {
    type: String,
    trim: true,
    default: ''
  },

  textoEnlace: {
    type: String,
    trim: true,
    default: ''
  },

  // Referencia a la votación que generó la novedad.
  // Es opcional para mantener la compatibilidad con novedades anteriores.
  votacionFK: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Votacion',
    default: null
  },

  creadoPorFK: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario',
    required: true
  },

  publicada: {
    type: Boolean,
    default: false
  }

}, {
  timestamps: true
});

novedadSchema.index({ publicada: 1, createdAt: -1 });
novedadSchema.index({ creadoPorFK: 1 });
novedadSchema.index({ votacionFK: 1 });

const Novedad = mongoose.model('Novedad', novedadSchema);

export default Novedad;
