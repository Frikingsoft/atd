
import mongoose from 'mongoose';
import {
    DEPARTAMENTOS_URUGUAY,
    validarCedulaUruguaya
} from '../utils/validacionesUruguay.js';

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
        unique: true,
        trim: false,
        validate: {
            validator: validarCedulaUruguaya,
            message: 'La cédula debe contener 8 dígitos numéricos y tener un dígito verificador válido.'
        }
    },
    rol: {
        type: String,
        enum: ['admin', 'docente'],
        default: 'docente'
    },
    institucion: {
        type: String
    },
    departamento: {
        type: String,
        enum: DEPARTAMENTOS_URUGUAY,
        default: undefined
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
