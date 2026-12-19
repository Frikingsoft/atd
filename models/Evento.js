
import mongoose from 'mongoose';

const eventoSchema = new mongoose.Schema({
    titulo: {
        type: String,
        required: true,
        trim: true
    },

    descripcion: {
        type: String,
        required: true,
        trim: true
    },

    fecha: {
        type: Date,
        required: true
    },

    fechaFin: {
        type: Date,
        default: null
    },

    lugar: {
        type: String,
        trim: true,
        default: ''
    },

    modalidad: {
        type: String,
        enum: ['presencial', 'virtual', 'hibrida'],
        required: true
    },

    tipo: {
        type: String,
        enum: ['asamblea', 'plazo_propuestas', 'votacion'],
        required: true
    },

    subsistema: {
        type: String,
        enum: ['General', 'Primaria', 'Secundaria', 'Técnica'],
        required: true
    },

    creadoPorFK: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true
    }

}, {
    timestamps: true
});

// Índice para consultar próximos eventos por fecha
eventoSchema.index({ fecha: 1 });

// Índice para filtrar eventos por subsistema
eventoSchema.index({ subsistema: 1, fecha: 1 });

const Evento = mongoose.model('Evento', eventoSchema);

export default Evento;
