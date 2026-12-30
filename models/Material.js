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

    // Para materiales generales sigue siendo el nombre del archivo local.
    // Para votaciones guardaremos aquí el identificador de GridFS.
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
    },

    // Distingue el catálogo general de los adjuntos de votaciones.
    origen: {
        type: String,
        enum: ['catalogo', 'votacion'],
        default: 'catalogo',
        required: true
    },

    // Solo se completa cuando el material pertenece a una votación.
    votacionFK: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Votacion',
        default: null
    },

    // Identificador del archivo almacenado en GridFS.
    // Los materiales generales existentes pueden seguir sin este campo.
    gridFsId: {
        type: mongoose.Schema.Types.ObjectId,
        default: null
    },

    mimeType: {
        type: String,
        default: null
    },

    extension: {
        type: String,
        trim: true,
        lowercase: true,
        default: null
    },

    tamano: {
        type: Number,
        default: null
    },

    nombreOriginal: {
        type: String,
        default: null,
        trim: true
    }
}, { timestamps: true });

materialSchema.index({ fechaSubida: -1 });
materialSchema.index({ titulo: 1 });
materialSchema.index({ activo: 1 });
materialSchema.index({ categoria: 1 });
materialSchema.index({ tipoArchivo: 1 });

materialSchema.index({ origen: 1, votacionFK: 1 });

const Material = mongoose.model('Material', materialSchema);

export default Material;