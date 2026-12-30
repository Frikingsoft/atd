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
            nombre,
            apellido,
            email,
            password,
            cedula,
            institucion,
            departamento
        } = req.body || {};

        // -----------------------------------------
        // VALIDACIÓN DE TIPOS Y CAMPOS OBLIGATORIOS
        // -----------------------------------------

        const campos = {
            nombre,
            apellido,
            email,
            password,
            cedula
        };

        const camposFaltantes = Object.entries(campos)
            .filter(([campo, valor]) =>
                typeof valor !== 'string' || !valor.trim()
            )
            .map(([campo]) => campo);

        if (camposFaltantes.length > 0) {
            return res.status(400).json({
                mensaje: `Debés completar los siguientes campos: ${camposFaltantes.join(', ')}`,
                campos: camposFaltantes
            });
        }

        const nombreLimpio = nombre.trim();
        const apellidoLimpio = apellido.trim();
        const emailLimpio = email.trim().toLowerCase();
        const cedulaLimpia = cedula.trim();

        // -----------------------------------------
        // VALIDACIÓN DE FORMATO
        // -----------------------------------------

        const formatoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!formatoEmail.test(emailLimpio)) {
            return res.status(400).json({
                mensaje: 'El formato del correo electrónico no es válido'
            });
        }

        // -----------------------------------------
        // VALIDACIÓN DE CONTRASEÑA
        // -----------------------------------------

        const requisitosPassword = [
            {
                valido: [...password].length >= 8,
                mensaje: 'Debe tener al menos 8 caracteres'
            },
            {
                valido: /[A-Z]/.test(password),
                mensaje: 'Debe incluir al menos una letra mayúscula'
            },
            {
                valido: /[a-z]/.test(password),
                mensaje: 'Debe incluir al menos una letra minúscula'
            },
            {
                valido: /[0-9]/.test(password),
                mensaje: 'Debe incluir al menos un número'
            },
            {
                valido: /[^A-Za-z0-9]/.test(password),
                mensaje: 'Debe incluir al menos un carácter especial'
            }
        ];

        const requisitosIncumplidos = requisitosPassword
            .filter(requisito => !requisito.valido)
            .map(requisito => requisito.mensaje);

        if (requisitosIncumplidos.length > 0) {
            return res.status(400).json({
                mensaje: `La contraseña no cumple los requisitos: ${requisitosIncumplidos.join('. ')}.`,
                errores: requisitosIncumplidos
            });
        }

        // -----------------------------------------
        // COMPROBAR USUARIO EXISTENTE
        // -----------------------------------------

        const existeUsuario = await Usuario.findOne({
            $or: [
                { email: emailLimpio },
                { cedula: cedulaLimpia }
            ]
        });

        if (existeUsuario) {
            return res.status(409).json({
                mensaje: 'El correo electrónico o la cédula ya están registrados'
            });
        }

        // -----------------------------------------
        // HASH DE CONTRASEÑA
        // -----------------------------------------

        const passwordHash = await bcrypt.hash(password, 12);

        // -----------------------------------------
        // GENERAR TOKEN DE VERIFICACIÓN
        // -----------------------------------------

        const { token, hashed } = generateVerificationToken();

        const horas =
            Number(process.env.EMAIL_VERIFICATION_EXPIRES_HOURS) || 24;

        // -----------------------------------------
        // CREAR USUARIO
        // -----------------------------------------

        const usuario = await Usuario.create({
            nombre: nombreLimpio,
            apellido: apellidoLimpio,
            email: emailLimpio,
            password: passwordHash,
            cedula: cedulaLimpia,
            institucion: typeof institucion === 'string'
                ? institucion.trim()
                : '',
            departamento: typeof departamento === 'string'
                ? departamento.trim()
                : '',
            rol: 'docente',
            estado: 'pendiente',
            emailVerificationToken: hashed,
            emailVerificationExpires: new Date(
                Date.now() + horas * 60 * 60 * 1000
            )
        });

        // -----------------------------------------
        // ENVIAR CORREO DE VERIFICACIÓN
        // -----------------------------------------

        try {
            await sendVerificationEmail({
                to: usuario.email,
                nombre: usuario.nombre,
                token
            });
        } catch (mailError) {
            console.error(
                'Error enviando email de verificación:',
                mailError
            );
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
        console.error('Error al registrar usuario:', error);

        // Protección ante registros simultáneos con el mismo email o cédula.
        if (error.code === 11000) {
            return res.status(409).json({
                mensaje: 'El correo electrónico o la cédula ya están registrados'
            });
        }

        return res.status(500).json({
            mensaje: 'Error al registrar usuario'
        });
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

        if (usuario.estado === 'suspendido') {
            return res.status(403).json({
                codigo: 'CUENTA_NO_ACTIVA',
                mensaje: 'Tu cuenta está suspendida. Contactá con un administrador.'
            });
        }

        if (usuario.estado === 'pendiente') {
            return res.status(403).json({
                codigo: 'CUENTA_NO_ACTIVA',
                mensaje: 'Tu cuenta todavía no está habilitada. Verificá tu correo.'
            });
        }

        const rolesPermitidos = ['admin', 'docente'];

        if (!rolesPermitidos.includes(usuario.rol)) {
            return res.status(403).json({
                codigo: 'ROL_NO_VALIDO',
                mensaje: 'Tu cuenta tiene un rol no permitido. Contactá con un administrador.'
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