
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
        required: true,
        trim: true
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
});

const Debate = mongoose.model('Debate', debateSchema);

export default Debate;
