
import mongoose from 'mongoose';

const documentoPDFSchema = new mongoose.Schema({
    nombreOriginal: {
        type: String,
        required: true,
        trim: true
    },

    nombreAlmacenado: {
        type: String,
        required: true
    },

    archivoId: {
        type: mongoose.Schema.Types.ObjectId,
        default: null
    },

    archivoUrl: {
        type: String,
        required: true
    },

    tipoArchivo: {
        type: String,
        default: 'application/pdf',
        enum: ['application/pdf']
    },

    tamano: {
        type: Number,
        required: true
    },

    fechaSubida: {
        type: Date,
        default: Date.now
    }

}, {
    _id: false
});

const mesaSchema = new mongoose.Schema({

    votacionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Votacion',
        required: true,
        immutable: true
    },

    nombre: {
        type: String,
        required: [true, 'El nombre de la mesa es obligatorio'],
        trim: true,
        maxlength: 100
    },

    descripcion: {
        type: String,
        trim: true,
        default: '',
        maxlength: 1000
    },

    // Docentes que integran la mesa.
    integrantes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario'
    }],

    // Identificadores de los puntos de la votación asignados a esta mesa.
    puntosAsignados: [{
        type: mongoose.Schema.Types.ObjectId
    }],

    // Documento PDF definitivo de la mesa.
    documentoPDF: {
        type: documentoPDFSchema,
        default: null
    },

    // Después de subir un PDF, queda bloqueado.
    // El administrador puede desbloquearlo para permitir una corrección.
    pdfBloqueado: {
        type: Boolean,
        default: false
    }

}, {
    timestamps: true
});

// Evita repetir el nombre de una mesa dentro de la misma votación.
mesaSchema.index(
    {
        votacionId: 1,
        nombre: 1
    },
    {
        unique: true
    }
);

// Facilita consultar las mesas de una votación.
mesaSchema.index({
    votacionId: 1
});

const Mesa = mongoose.model('Mesa', mesaSchema);

export default Mesa;
