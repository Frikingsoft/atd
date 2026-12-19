
import mongoose from 'mongoose';

const opcionSchema = new mongoose.Schema({
    texto: {
        type: String,
        required: true
    },
    descripcion: {
        type: String
    }
}, { _id: true });

const votacionSchema = new mongoose.Schema({
    titulo: {
        type: String,
        required: true
    },
    descripcion: {
        type: String
    },
    materialRelacionado: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Material'
    },
    categoria: {
        type: String
    },
    opciones: {
        type: [opcionSchema],
        validate: {
            validator: opciones => opciones.length >= 2,
            message: 'La votación debe tener al menos dos opciones'
        }
    },
    tipoVotacion: {
        type: String,
        enum: ['simple', 'multiple', 'ponderada'],
        default: 'simple'
    },
    estado: {
        type: String,
        enum: ['programada', 'activa', 'finalizada'],
        default: 'programada'
    },
    requiereRegistro: {
        type: Boolean,
        default: true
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
});

const Votacion = mongoose.model('Votacion', votacionSchema);

export default Votacion;
