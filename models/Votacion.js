
import mongoose from 'mongoose';

// Puntos a tratar de la votación.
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

// Modelo principal de votaciones.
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

    // Institución a la que está dirigida la votación.
    institucion: {
        type: String,
        required: [true, 'La institución es obligatoria'],
        trim: true
    },

    // Materiales asociados a la votación.
    materiales: {
        type: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Material'
        }],
        required: true,
        validate: {
            validator: materiales => materiales.length >= 1,
            message: 'La votación debe tener al menos un material relacionado'
        }
    },

    categoria: {
        type: String,
        trim: true,
        default: 'General'
    },

    // Puntos que se tratarán durante el trabajo de las mesas.
    puntos: {
        type: [puntoSchema],
        required: true,
        validate: {
            validator: puntos => puntos.length >= 1,
            message: 'La votación debe tener al menos un punto a tratar'
        }
    },

    // Ciclo de vida de la votación.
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

// Índices para consultas.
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
