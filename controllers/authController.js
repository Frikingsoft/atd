import Usuario from '../models/Usuario.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { sendVerificationEmail } from './validar_correo.js';

import {
    DEPARTAMENTOS_URUGUAY,
    validarCedulaUruguaya
} from '../utils/validacionesUruguay.js';

const LIMITES = {
    nombre: 80,
    apellido: 80,
    email: 254,
    institucion: 150,
    passwordBytes: 72
};

const esTexto = (valor) =>
    typeof valor === 'string';

const validarTextoObligatorio = (valor, maximo) =>
    esTexto(valor) &&
    valor.trim().length > 0 &&
    [...valor.trim()].length <= maximo;

const validarEmail = (email) =>
    esTexto(email) &&
    email.length <= LIMITES.email &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const validarLongitudPassword = (password) =>
    esTexto(password) &&
    [...password].length >= 8 &&
    Buffer.byteLength(password, 'utf8') <= LIMITES.passwordBytes;


// ---------- Helpers ----------

const generarToken = (usuario) => {
    const secret = process.env.JWT_SECRET;

    if (
        typeof secret !== 'string' ||
        Buffer.byteLength(secret, 'utf8') < 32
    ) {
        throw new Error('JWT_SECRET ausente o demasiado corto.');
    }

    const expiresIn = process.env.JWT_EXPIRES_IN || '1d';

    return jwt.sign(
        { id: usuario._id.toString() },
        secret,
        {
            expiresIn,
            algorithm: 'HS256'
        }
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
            .filter(([, valor]) =>
                typeof valor !== 'string' || !valor.trim()
            )
            .map(([campo]) => campo);

        if (camposFaltantes.length > 0) {
            return res.status(400).json({
                mensaje: `Debés completar los siguientes campos: ${camposFaltantes.join(', ')}`,
                campos: camposFaltantes
            });
        }

        if (!validarTextoObligatorio(nombre, LIMITES.nombre)) {
            return res.status(400).json({
                mensaje: 'El nombre es obligatorio y no puede superar los 80 caracteres.'
            });
        }

        if (!validarTextoObligatorio(apellido, LIMITES.apellido)) {
            return res.status(400).json({
                mensaje: 'El apellido es obligatorio y no puede superar los 80 caracteres.'
            });
        }

        if (!validarEmail(email.trim())) {
            return res.status(400).json({
                mensaje: 'El correo electrónico no es válido o supera los 254 caracteres.'
            });
        }

        if (!validarLongitudPassword(password)) {
            return res.status(400).json({
                mensaje: 'La contraseña debe tener al menos 8 caracteres y no superar los 72 bytes.'
            });
        }

        if (
            institucion !== undefined &&
            institucion !== null &&
            (
                typeof institucion !== 'string' ||
                institucion.length > LIMITES.institucion
            )
        ) {
            return res.status(400).json({
                mensaje: 'La institución debe ser un texto de hasta 150 caracteres.'
            });
        }


        const nombreLimpio = nombre.trim();
        const apellidoLimpio = apellido.trim();
        const emailLimpio = email.trim().toLowerCase();
        const cedulaLimpia = cedula;

        // -----------------------------------------
        // VALIDACIÓN DE CÉDULA URUGUAYA
        // -----------------------------------------

        if (!validarCedulaUruguaya(cedulaLimpia)) {
            return res.status(400).json({
                mensaje: 'La cédula debe contener 8 dígitos numéricos y tener un dígito verificador válido.'
            });
        }

        // -----------------------------------------
        // VALIDACIÓN DE DEPARTAMENTO
        // -----------------------------------------

        if (departamento !== undefined && departamento !== null) {
            if (
                typeof departamento !== 'string' ||
                (
                    departamento.trim() !== '' &&
                    !DEPARTAMENTOS_URUGUAY.includes(departamento.trim())
                )
            ) {
                return res.status(400).json({
                    mensaje: 'El departamento seleccionado no es válido.'
                });
            }
        }

        // -----------------------------------------
        // VALIDACIÓN DE CONTRASEÑA
        // -----------------------------------------


        const requisitosPassword = [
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
            departamento: typeof departamento === 'string' &&
                departamento.trim() !== ''
                ? departamento.trim()
                : undefined,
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
            console.error('Error enviando email de verificación:', mailError?.name || 'Error desconocido');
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
        console.error(
            'Error al registrar usuario:',
            error?.name || 'Error desconocido',
            error?.code || ''
        );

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

        if (
            typeof token !== 'string' ||
            !/^[a-fA-F0-9]{64}$/.test(token)
        ) {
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

        if (usuario.estado !== 'pendiente') {
            return res.status(403).json({
                mensaje: 'Esta cuenta no puede activarse mediante este enlace.'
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
        console.error(
            'Error interno:',
            error?.name || 'Error desconocido',
            error?.code || ''
        ); return res.status(500).json({ mensaje: 'Error al verificar el correo' });
    }
};

// ---------- REENVIAR VERIFICACIÓN ----------
// POST /api/auth/reenviar-verificacion  { email }
export const resendVerification = async (req, res) => {
    try {
        const { email } = req.body || {};

        if (!validarEmail(typeof email === 'string' ? email.trim() : email)) {
            return res.status(400).json({
                mensaje: 'Debés proporcionar un correo electrónico válido.'
            });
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

        const horas =
            Number(process.env.EMAIL_VERIFICATION_EXPIRES_HOURS) || 24;

        // Conservar el token anterior por si falla el envío.
        const tokenAnterior = usuario.emailVerificationToken;
        const expiracionAnterior = usuario.emailVerificationExpires;

        usuario.emailVerificationToken = hashed;
        usuario.emailVerificationExpires = new Date(
            Date.now() + horas * 60 * 60 * 1000
        );

        await usuario.save();

        try {
            await sendVerificationEmail({
                to: usuario.email,
                nombre: usuario.nombre,
                token
            });
        } catch (mailError) {
            console.error(
                'Error enviando email de verificación:',
                mailError?.name || 'Error desconocido'
            );

            // Restaurar el enlace anterior.
            usuario.emailVerificationToken = tokenAnterior;
            usuario.emailVerificationExpires = expiracionAnterior;

            try {
                await usuario.save();
            } catch (restoreError) {
                console.error(
                    'Error restaurando token de verificación:',
                    restoreError?.name || 'Error desconocido'
                );
            }
        }

        return res.status(200).json(generic);

    } catch (error) {
        console.error(
            'Error interno:',
            error?.name || 'Error desconocido',
            error?.code || ''
        );
        return res.status(500).json({ mensaje: 'Error al reenviar la verificación' });
    }
};

// ---------- LOGIN ----------
export const login = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (
            !validarEmail(typeof email === 'string' ? email.trim() : email) ||
            typeof password !== 'string' ||
            password.length === 0 ||
            Buffer.byteLength(password, 'utf8') > LIMITES.passwordBytes
        ) {
            return res.status(400).json({
                mensaje: 'Email o contraseña inválidos.'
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
        console.error(
            'Error interno:',
            error?.name || 'Error desconocido',
            error?.code || ''
        );
        return res.status(500).json({ mensaje: 'Error al iniciar sesión' });
    }
};

// ---------- PERFIL ----------
export const profile = (req, res) => {
    return res.status(200).json({
        usuario: req.user
    });
};