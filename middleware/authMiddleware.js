import jwt from 'jsonwebtoken';
import Usuario from '../models/Usuario.js';

const rolesPermitidos = ['admin', 'docente'];

export const protegerRuta = async (req, res, next) => {
    try {
        const authorization = req.headers.authorization;

        if (!authorization) {
            return res.status(401).json({
                mensaje: 'No se recibió el encabezado Authorization'
            });
        }

        if (!authorization.startsWith('Bearer ')) {
            return res.status(401).json({
                mensaje: 'El formato del token debe ser Bearer TOKEN'
            });
        }

        const token = authorization.split(' ')[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const usuario = await Usuario.findById(decoded.id);

        if (!usuario) {
            return res.status(401).json({
                mensaje: 'Usuario no encontrado'
            });
        }

        // La cuenta debe estar activa.
        if (usuario.estado !== 'activo') {
            return res.status(403).json({
                codigo: 'CUENTA_NO_ACTIVA',
                mensaje: 'Tu cuenta fue suspendida o no está activa. Contactá con un administrador.'
            });
        }

        // Solo se admiten los roles definidos por el sistema.
        // Esto también detecta roles modificados directamente en MongoDB.
        if (!rolesPermitidos.includes(usuario.rol)) {
            return res.status(403).json({
                codigo: 'ROL_NO_VALIDO',
                mensaje: 'Tu cuenta tiene un rol no permitido. Contactá con un administrador.'
            });
        }

        req.user = {
            id: usuario._id,
            nombre: usuario.nombre,
            apellido: usuario.apellido,
            email: usuario.email,
            rol: usuario.rol
        };

        next();

    } catch (error) {
        console.error('ERROR JWT:', error.message);

        return res.status(401).json({
            mensaje: 'Error de autenticación',
            error: error.message
        });
    }
};

export const autorizarRoles = (...rolesPermitidos) => {
    return (req, res, next) => {
        if (!req.user || !rolesPermitidos.includes(req.user.rol)) {
            return res.status(403).json({
                codigo: 'PERMISOS_INSUFICIENTES',
                mensaje: 'No tienes permisos para realizar esta acción.'
            });
        }

        next();
    };
};