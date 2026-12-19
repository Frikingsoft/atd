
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

// Índice para el filtro frecuente de novedades publicadas
novedadSchema.index({ publicada: 1, createdAt: -1 });

novedadSchema.index({ creadoPorFK: 1 });

const Novedad = mongoose.model('Novedad', novedadSchema);

export default Novedad;
