import mongoose from 'mongoose';

const eventoSchema = new mongoose.Schema({
    titulo: {
        type: String,
        required: true,
        trim: true
    },

    descripcion: {
        type: String,
        trim: true,
        default: ''
    },

    fecha: {
        type: Date,
        required: true
    },

    lugar: {
        type: String,
        trim: true,
        default: ''
    },

    modalidad: {
        type: String,
        enum: ['presencial', 'virtual', 'hibrida'],
        default: null
    },

    tipo: {
        type: String,
        enum: ['asamblea', 'plazo_propuestas', 'votacion'],
        required: true
    },

    subsistema: {
        type: String,
        enum: ['General', 'Primaria', 'Secundaria', 'Técnica'],
        default: null
    },

    institucion: {
        type: String,
        trim: true,
        default: ''
    },

    votacionFK: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Votacion',
        default: null
    },

    creadoPorFK: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true
    }

}, {
    timestamps: true
});

eventoSchema.index({ fecha: 1 });
eventoSchema.index({ subsistema: 1, fecha: 1 });

eventoSchema.index(
    { votacionFK: 1 },
    {
        unique: true,
        partialFilterExpression: {
            votacionFK: { $type: 'objectId' }
        }
    }
);

const Evento = mongoose.model('Evento', eventoSchema);

export default Evento;