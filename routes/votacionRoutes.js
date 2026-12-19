
import express from 'express';

import {
  crearVotacion,
  listarVotaciones,
  obtenerVotacion,
  editarVotacion,
  activarVotacion,
  finalizarVotacion,
  registrarVoto,
  obtenerResultados
} from '../controllers/votacionController.js';

import {
  protegerRuta,
  autorizarRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

// Todas las operaciones requieren autenticación.
router.use(protegerRuta);

// Consultar votaciones.
router.get('/', listarVotaciones);

// Crear votaciones: administradores y docentes.
router.post(
  '/',
  autorizarRoles('admin', 'docente'),
  crearVotacion
);

// Consultar resultados.
router.get('/:id/resultados', obtenerResultados);

// Registrar un voto.
router.post('/:id/votar', registrarVoto);

// Editar una votación.
router.put(
  '/:id',
  autorizarRoles('admin', 'docente'),
  editarVotacion
);

// Activar una votación.
router.patch(
  '/:id/activar',
  autorizarRoles('admin', 'docente'),
  activarVotacion
);

// Finalizar una votación.
router.patch(
  '/:id/finalizar',
  autorizarRoles('admin', 'docente'),
  finalizarVotacion
);

// Consultar una votación específica.
// Conviene dejar esta ruta después de las rutas específicas.
router.get('/:id', obtenerVotacion);

export default router;
