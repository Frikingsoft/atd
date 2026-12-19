
import mongoose from 'mongoose';

const materialSchema = new mongoose.Schema({
    titulo: {
        type: String,
        required: true,
        trim: true
    },
    descripcion: {
        type: String
    },
    archivoUrl: {
        type: String,
        required: true
    },
    tipoArchivo: {
        type: String,
        enum: ['PDF', 'Word', 'Excel', 'Imagen', 'Otro']
    },
    ubicacionArchivo: {
        type: String
    },
    categoria: {
        type: String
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
});

const Material = mongoose.model('Material', materialSchema);

export default Material;
