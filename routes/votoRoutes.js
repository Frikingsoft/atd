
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

router.use(protegerRuta);

// Registrar un voto para un punto específico.
router.post(
    '/votacion/:votacionId/punto/:puntoId',
    autorizarRoles('docente'),
    registrarVoto
);

// Consultar los votos propios.
router.get(
    '/mis-votos',
    listarMisVotos
);

// Consultar participación porcentual por punto.
router.get(
    '/votacion/:votacionId/participacion',
    obtenerParticipacion
);

// Consultar participantes por punto.
// La autorización se verifica dentro del controlador:
// admin global o docente miembro de la Mesa Permanente.
router.get(
    '/votacion/:votacionId',
    listarVotosPorVotacion
);

export default router;
