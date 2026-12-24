
import mongoose from 'mongoose';

const usuarioSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: true,
        trim: true
    },
    apellido: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true,
        select: false
    },
    cedula: {
        type: String,
        required: true,
        unique: true
    },
    rol: {
        type: String,
        enum: ['admin', 'docente', 'estudiante'],
        default: 'estudiante'
    },
    institucion: {
        type: String
    },
    departamento: {
        type: String
    },
    estado: {
        type: String,
        enum: ['pendiente', 'activo', 'suspendido'],
        default: 'pendiente'
    },
    fechaRegistro: {
        type: Date,
        default: Date.now
    },
    emailVerificationToken: {
        type: String,
        select: false,
        default: null,
        index: true
    },
    emailVerificationExpires: {
        type: Date,
        select: false,
        default: null
    }
});

const Usuario = mongoose.model('Usuario', usuarioSchema);

export default Usuario;
