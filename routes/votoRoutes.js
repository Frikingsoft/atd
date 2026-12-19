
import express from 'express';

import {
  listarMisVotos,
  listarVotosPorVotacion
} from '../controllers/votoController.js';

import {
  protegerRuta,
  autorizarRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protegerRuta);

// Consultar los votos propios
router.get('/mis-votos', listarMisVotos);

// Auditoría de votos: solamente administradores
router.get(
  '/votacion/:votacionId',
  autorizarRoles('admin'),
  listarVotosPorVotacion
);

export default router;
