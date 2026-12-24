
import mongoose from 'mongoose';

// Archivos adjuntos propios de cada votación
const materialSchema = new mongoose.Schema({
    nombreOriginal: {
        type: String,
        required: [true, 'El nombre del archivo es obligatorio'],
        trim: true
    },

    nombreAlmacenado: {
        type: String,
        required: true
    },

    archivoUrl: {
        type: String,
        required: true
    },

    ubicacionArchivo: {
        type: String,
        required: true
    },

    tipoArchivo: {
        type: String,
        required: true,
        enum: ['PDF', 'Word', 'Excel', 'Imagen']
    },

    mimeType: {
        type: String,
        required: true
    },

    extension: {
        type: String,
        trim: true,
        lowercase: true
    },

    tamano: {
        type: Number,
        required: true
    },

    fechaSubida: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });


const puntoSchema = new mongoose.Schema({
    texto: {
        type: String,
        required: [true, 'El texto del punto es obligatorio'],
        trim: true,
        maxlength: 500
    },

    descripcion: {
        type: String,
        trim: true,
        default: '',
        maxlength: 2000
    }
});


const votacionSchema = new mongoose.Schema({
    titulo: {
        type: String,
        required: [true, 'El título es obligatorio'],
        trim: true,
        maxlength: 200
    },

    descripcion: {
        type: String,
        trim: true,
        default: '',
        maxlength: 3000
    },

    institucion: {
        type: String,
        required: [true, 'La institución es obligatoria'],
        trim: true
    },

    // Archivos subidos directamente a esta votación
    materiales: {
        type: [materialSchema],
        default: []
    },

    puntos: {
        type: [puntoSchema],
        required: true,
        validate: {
            validator: puntos => puntos.length >= 1,
            message: 'La votación debe tener al menos un punto a tratar'
        }
    },

    estado: {
        type: String,
        enum: [
            'preparacion',
            'trabajo_mesas',
            'votacion',
            'finalizada'
        ],
        default: 'preparacion',
        required: true
    },

    fechaInicio: {
        type: Date,
        required: true
    },

    creador: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true
    }

}, { timestamps: true });


votacionSchema.index({
    institucion: 1,
    estado: 1,
    fechaInicio: 1
});

votacionSchema.index({
    creador: 1
});


const Votacion = mongoose.model('Votacion', votacionSchema);

export default Votacion;
