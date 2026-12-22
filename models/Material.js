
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

// ======================================
// ÍNDICES PARA OPTIMIZAR LAS CONSULTAS
// ======================================

// Ordenamiento por fecha: recientes y antiguos.
materialSchema.index({
    fechaSubida: -1,
    _id: -1
});

// Ordenamiento alfabético por título.
materialSchema.index({
    titulo: 1,
    _id: 1
});

// Filtro por estado y ordenamiento por fecha.
materialSchema.index({
    activo: 1,
    fechaSubida: -1,
    _id: -1
});

// Filtro por categoría y ordenamiento por fecha.
materialSchema.index({
    categoria: 1,
    fechaSubida: -1,
    _id: -1
});

// Filtro por tipo de archivo y ordenamiento por fecha.
materialSchema.index({
    tipoArchivo: 1,
    fechaSubida: -1,
    _id: -1
});

const Material = mongoose.model('Material', materialSchema);

export default Material;
