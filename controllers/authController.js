import Usuario from '../models/Usuario.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { sendVerificationEmail } from './validar_correo.js';

// ---------- Helpers ----------
const generarToken = (usuario) => {
    return jwt.sign(
        { id: usuario._id, rol: usuario.rol },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );
};

const generateVerificationToken = () => {
    const token = crypto.randomBytes(32).toString('hex');
    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    return { token, hashed };
};

const hashToken = (token) =>
    crypto.createHash('sha256').update(token).digest('hex');

// ---------- REGISTRO ----------
export const register = async (req, res) => {
    try {
        const {
            nombre, apellido, email, password,
            cedula, institucion, departamento
        } = req.body;

        if (!nombre || !apellido || !email || !password || !cedula) {
            return res.status(400).json({
                mensaje: 'Todos los campos obligatorios deben completarse'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                mensaje: 'La contraseña debe tener al menos 8 caracteres'
            });
        }

        const existeUsuario = await Usuario.findOne({
            $or: [
                { email: email.toLowerCase().trim() },
                { cedula: cedula.trim() }
            ]
        });

        if (existeUsuario) {
            return res.status(409).json({
                mensaje: 'El email o la cédula ya están registrados'
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        // Token de verificación (hasheado en BD, en claro solo en el correo)
        const { token, hashed } = generateVerificationToken();
        const horas = Number(process.env.EMAIL_VERIFICATION_EXPIRES_HOURS) || 24;

        const usuario = await Usuario.create({
            nombre,
            apellido,
            email: email.toLowerCase().trim(),
            password: passwordHash,
            cedula: cedula.trim(),
            institucion,
            departamento,
            rol: 'estudiante',
            estado: 'pendiente',
            emailVerificationToken: hashed,
            emailVerificationExpires: new Date(Date.now() + horas * 60 * 60 * 1000)
        });

        // Enviar correo (si falla, no bloqueamos el registro)
        try {
            await sendVerificationEmail({
                to: usuario.email,
                nombre: usuario.nombre,
                token
            });
        } catch (mailError) {
            console.error('Error enviando email de verificación:', mailError);
        }

        return res.status(201).json({
            mensaje: 'Usuario registrado. Revisá tu correo para activar tu cuenta.',
            usuario: {
                id: usuario._id,
                nombre: usuario.nombre,
                apellido: usuario.apellido,
                email: usuario.email,
                rol: usuario.rol,
                estado: usuario.estado
            }
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensaje: 'Error al registrar usuario' });
    }
};

// ---------- VERIFICAR EMAIL ----------
// GET /api/auth/verificar-email?token=...
export const verifyEmail = async (req, res) => {
    try {
        const { token } = req.query;

        if (!token || typeof token !== 'string') {
            return res.status(400).json({ mensaje: 'Token inválido' });
        }

        const hashed = hashToken(token);

        const usuario = await Usuario.findOne({
            emailVerificationToken: hashed,
            emailVerificationExpires: { $gt: new Date() }
        }).select('+emailVerificationToken +emailVerificationExpires');

        if (!usuario) {
            return res.status(400).json({
                mensaje: 'El enlace es inválido o ha expirado'
            });
        }

        if (usuario.estado === 'activo') {
            return res.status(200).json({
                mensaje: 'La cuenta ya estaba verificada'
            });
        }

        usuario.estado = 'activo';
        usuario.emailVerificationToken = null;
        usuario.emailVerificationExpires = null;
        await usuario.save();

        return res.status(200).json({
            mensaje: 'Correo verificado correctamente. Ya podés iniciar sesión.'
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensaje: 'Error al verificar el correo' });
    }
};

// ---------- REENVIAR VERIFICACIÓN ----------
// POST /api/auth/reenviar-verificacion  { email }
export const resendVerification = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ mensaje: 'Email obligatorio' });
        }

        const generic = {
            mensaje: 'Si el correo está registrado y pendiente, recibirás un nuevo enlace.'
        };

        const usuario = await Usuario.findOne({
            email: email.toLowerCase().trim()
        }).select('+emailVerificationToken +emailVerificationExpires');

        if (!usuario || usuario.estado === 'activo') {
            return res.status(200).json(generic);
        }

        const { token, hashed } = generateVerificationToken();
        const horas = Number(process.env.EMAIL_VERIFICATION_EXPIRES_HOURS) || 24;

        usuario.emailVerificationToken = hashed;
        usuario.emailVerificationExpires = new Date(Date.now() + horas * 60 * 60 * 1000);
        await usuario.save();

        try {
            await sendVerificationEmail({
                to: usuario.email,
                nombre: usuario.nombre,
                token
            });
        } catch (mailError) {
            console.error('Error reenviando email:', mailError);
        }

        return res.status(200).json(generic);

    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensaje: 'Error al reenviar la verificación' });
    }
};

// ---------- LOGIN ----------
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                mensaje: 'Email y contraseña son obligatorios'
            });
        }

        const usuario = await Usuario.findOne({
            email: email.toLowerCase().trim()
        }).select('+password');

        if (!usuario) {
            return res.status(401).json({ mensaje: 'Credenciales incorrectas' });
        }

        const passwordValida = await bcrypt.compare(password, usuario.password);
        if (!passwordValida) {
            return res.status(401).json({ mensaje: 'Credenciales incorrectas' });
        }

        if (usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'Tu cuenta todavía no está habilitada. Verificá tu correo.'
            });
        }

        const token = generarToken(usuario);

        return res.status(200).json({
            mensaje: 'Inicio de sesión exitoso',
            token,
            usuario: {
                id: usuario._id,
                nombre: usuario.nombre,
                apellido: usuario.apellido,
                email: usuario.email,
                rol: usuario.rol
            }
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensaje: 'Error al iniciar sesión' });
    }
};

// ---------- PERFIL ----------
export const profile = async (req, res) => {
    try {
        return res.status(200).json({ usuario: req.user });
    } catch (error) {
        return res.status(500).json({ mensaje: 'Error al obtener el perfil' });
    }
};