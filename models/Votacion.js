
import mongoose from 'mongoose';

const opcionSchema = new mongoose.Schema({
  texto: {
    type: String,
    required: [true, 'El texto de la opción es obligatorio'],
    trim: true
  },

  descripcion: {
    type: String,
    trim: true,
    default: ''
  }
});

const votacionSchema = new mongoose.Schema({
  titulo: {
    type: String,
    required: [true, 'El título es obligatorio'],
    trim: true
  },

  descripcion: {
    type: String,
    trim: true,
    default: ''
  },

  materialRelacionado: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Material',
    default: null
  },

  categoria: {
    type: String,
    trim: true,
    default: 'General'
  },

  opciones: {
    type: [opcionSchema],
    validate: {
      validator: opciones => opciones.length >= 2,
      message: 'La votación debe tener al menos dos opciones'
    }
  },

  tipoVotacion: {
    type: String,
    enum: ['simple', 'multiple', 'ponderada'],
    default: 'simple',
    required: true
  },

  estado: {
    type: String,
    enum: ['programada', 'activa', 'finalizada'],
    default: 'programada'
  },

  requiereRegistro: {
    type: Boolean,
    default: true
  },

  fechaInicio: {
    type: Date,
    required: true
  },

  fechaFin: {
    type: Date,
    required: true
  },

  creador: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario',
    required: true
  }

}, {
  timestamps: true
});

// Índices para facilitar las consultas.
votacionSchema.index({ estado: 1, fechaInicio: 1 });
votacionSchema.index({ creador: 1 });

const Votacion = mongoose.model('Votacion', votacionSchema);

export default Votacion;
    