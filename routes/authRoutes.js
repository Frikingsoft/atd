
import express from 'express';

import {
    register,
    login,
    profile,
    verifyEmail,
    resendVerification
} from '../controllers/authController.js';

import { protegerRuta } from '../middleware/authMiddleware.js';
import { rateLimit } from 'express-rate-limit';

const router = express.Router();

// Respuesta común cuando se supera el límite.
const respuestaLimite = (mensaje) => (req, res) => {
    return res.status(429).json({
        mensaje
    });
};

const limitarVerificacion = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: respuestaLimite(
        'Demasiados intentos de verificación. Intentá nuevamente más tarde.'
    )
});

// Limitar intentos de inicio de sesión.
const limitarLogin = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: respuestaLimite(
        'Demasiados intentos de inicio de sesión. Intentá nuevamente en 15 minutos.'
    )
});

// Limitar registros desde una misma IP.
const limitarRegistro = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    handler: respuestaLimite(
        'Se alcanzó el límite de registros. Intentá nuevamente más tarde.'
    )
});

// Limitar solicitudes de reenvío de verificación.
const limitarReenvioVerificacion = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 3,
    standardHeaders: true,
    legacyHeaders: false,
    handler: respuestaLimite(
        'Demasiadas solicitudes de verificación. Intentá nuevamente en 15 minutos.'
    )
});

// Rutas públicas.

router.get(
    '/verificar-email',
    limitarVerificacion,
    verifyEmail
);

router.post('/register', limitarRegistro, register);

router.post('/login', limitarLogin, login);

router.post(
    '/reenviar-verificacion',
    limitarReenvioVerificacion,
    resendVerification
);

// Ruta privada.
router.get('/profile', protegerRuta, profile);

export default router;
