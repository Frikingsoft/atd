
import mongoose from 'mongoose';

const materialSchema = new mongoose.Schema({
    titulo: {
        type: String,
        required: true,
        trim: true,
        maxlength: 150
    },

    descripcion: {
        type: String,
        trim: true,
        maxlength: 2000
    },

    archivoUrl: {
        type: String,
        required: true
    },

    tipoArchivo: {
        type: String,
        required: true,
        enum: ['PDF', 'Word', 'Excel', 'Imagen']
    },

    ubicacionArchivo: {
        type: String,
        required: true
    },

    categoria: {
        type: String,
        required: true,
        trim: true
    },

    subidoPor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true
    },

    activo: {
        type: Boolean,
        default: true
    },

    fechaSubida: {
        type: Date,
        default: Date.now
    }

}, {
    timestamps: true
});

const Material = mongoose.model('Material', materialSchema);

export default Material;
