
import express from 'express';

import {
    registrarVoto,
    listarMisVotos,
    listarVotosPorVotacion,
    obtenerParticipacion
} from '../controllers/votoController.js';

import {
    protegerRuta,
    autorizarRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

// Todas las rutas requieren autenticación
router.use(protegerRuta);

// Registrar un voto: solamente docentes
router.post(
    '/votacion/:votacionId',
    autorizarRoles('docente'),
    registrarVoto
);

// Consultar los votos propios
router.get(
    '/mis-votos',
    listarMisVotos
);

// Consultar cantidades de participación: cualquier usuario autenticado
router.get(
    '/votacion/:votacionId/participacion',
    obtenerParticipacion
);

// Consultar participación de una votación: solamente administradores
router.get(
    '/votacion/:votacionId',
    autorizarRoles('admin'),
    listarVotosPorVotacion
);

export default router;
