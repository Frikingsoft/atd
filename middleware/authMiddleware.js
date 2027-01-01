
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import Usuario from '../models/Usuario.js';

const rolesPermitidos = ['admin', 'docente'];

export const protegerRuta = async (req, res, next) => {
    // 1. Comprobar encabezado Authorization.
    const authorization = req.headers.authorization;

    if (typeof authorization !== 'string') {
        return res.status(401).json({
            mensaje: 'Autenticación requerida.'
        });
    }

    const coincidencia = authorization.match(/^Bearer\s+(\S+)$/i);

    if (!coincidencia) {
        return res.status(401).json({
            mensaje: 'Token de autenticación inválido.'
        });
    }

    const token = coincidencia[1];

    // 2. Comprobar configuración del servidor.
    if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET no está configurado.');

        return res.status(500).json({
            mensaje: 'Error interno de autenticación.'
        });
    }

    // 3. Verificar el JWT.
    let decoded;

    try {
        decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ['HS256']
            }
        );
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            return res.status(401).json({
                codigo: 'TOKEN_EXPIRADO',
                mensaje: 'La sesión ha expirado. Iniciá sesión nuevamente.'
            });
        }

        if (
            error instanceof jwt.JsonWebTokenError ||
            error instanceof jwt.NotBeforeError
        ) {
            return res.status(401).json({
                mensaje: 'La sesión no es válida.'
            });
        }

        console.error(
            'Error interno verificando JWT:',
            error?.name || 'Error desconocido'
        );

        return res.status(500).json({
            mensaje: 'Error interno de autenticación.'
        });
    }

    // 4. Validar estructura e identificador del token.
    if (
        !decoded ||
        typeof decoded !== 'object' ||
        typeof decoded.id !== 'string' ||
        !/^[a-fA-F0-9]{24}$/.test(decoded.id) ||
        !mongoose.Types.ObjectId.isValid(decoded.id)
    ) {
        return res.status(401).json({
            mensaje: 'Token de autenticación inválido.'
        });
    }

    // 5. Consultar el usuario directamente en MongoDB.
    let usuario;

    try {
        usuario = await Usuario.findById(decoded.id)
            .select('_id nombre apellido email rol estado');

    } catch (error) {
        console.error(
            'Error consultando usuario durante autenticación:',
            error?.name || 'Error desconocido'
        );

        return res.status(503).json({
            mensaje: 'No se pudo verificar la sesión. Intentá nuevamente.'
        });
    }

    // 6. Comprobar existencia del usuario.
    if (!usuario) {
        return res.status(401).json({
            mensaje: 'Sesión no válida.'
        });
    }

    // 7. Comprobar estado de la cuenta.
    if (usuario.estado !== 'activo') {
        return res.status(403).json({
            codigo: 'CUENTA_NO_ACTIVA',
            mensaje: 'Tu cuenta no está activa.'
        });
    }

    // 8. Comprobar rol.
    if (!rolesPermitidos.includes(usuario.rol)) {
        return res.status(403).json({
            codigo: 'ROL_NO_VALIDO',
            mensaje: 'Tu cuenta tiene un rol no permitido.'
        });
    }

    // 9. Establecer identidad autenticada.
    req.user = {
        id: usuario._id.toString(),
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        email: usuario.email,
        rol: usuario.rol
    };

    return next();
};


// Middleware para autorizar roles específicos.
export const autorizarRoles = (...roles) => {
    return (req, res, next) => {

        if (
            !req.user ||
            !Array.isArray(roles) ||
            roles.length === 0 ||
            !roles.includes(req.user.rol)
        ) {
            return res.status(403).json({
                codigo: 'PERMISOS_INSUFICIENTES',
                mensaje: 'No tienes permisos para realizar esta acción.'
            });
        }

        return next();
    };
};
