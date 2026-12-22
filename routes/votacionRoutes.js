
import express from 'express';

import {
    crearVotacion,
    listarVotaciones,
    obtenerVotacion,
    editarVotacion,
    iniciarTrabajoMesas,
    iniciarVotacion,
    finalizarVotacion,
    obtenerResultados
} from '../controllers/votacionController.js';

import {
    protegerRuta,
    autorizarRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protegerRuta);

// Consultar votaciones de la institución.
router.get('/', listarVotaciones);

// Crear votaciones: solamente administradores.
router.post(
    '/',
    autorizarRoles('admin'),
    crearVotacion
);

// Consultar resultados.
router.get('/:id/resultados', obtenerResultados);

// Editar votación.
router.put(
    '/:id',
    autorizarRoles('admin'),
    editarVotacion
);

// Iniciar trabajo de mesas.
router.patch(
    '/:id/iniciar-mesas',
    autorizarRoles('admin'),
    iniciarTrabajoMesas
);

// Habilitar voto general.
router.patch(
    '/:id/iniciar-votacion',
    autorizarRoles('admin'),
    iniciarVotacion
);

// Finalizar votación.
router.patch(
    '/:id/finalizar',
    autorizarRoles('admin'),
    finalizarVotacion
);

// Consultar una votación específica.
router.get('/:id', obtenerVotacion);

export default router;
