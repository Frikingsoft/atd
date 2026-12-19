
import mongoose from 'mongoose';

const debateSchema = new mongoose.Schema({
    materialId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Material',
        required: true
    },

    usuarioId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true
    },

    mensaje: {
        type: String,
        required: [true, 'El mensaje es obligatorio'],
        trim: true,
        maxlength: [3000, 'El mensaje no puede superar los 3000 caracteres']
    },

    respuestaPadre: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Debate',
        default: null
    },

    apoyos: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario'
    }],

    editado: {
        type: Boolean,
        default: false
    },

    fechaCreacion: {
        type: Date,
        default: Date.now
    }

}, {
    timestamps: true
});

// Facilita la búsqueda de debates por material y fecha.
debateSchema.index({ materialId: 1, fechaCreacion: -1 });

const Debate = mongoose.model('Debate', debateSchema);

export default Debate;
