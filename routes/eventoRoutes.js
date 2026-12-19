
import express from 'express';

import {
  crearEvento,
  listarEventos,
  obtenerProximosEventos,
  obtenerEvento,
  editarEvento,
  eliminarEvento
} from '../controllers/eventoController.js';

import { protegerRuta } from '../middleware/authMiddleware.js';

const router = express.Router();

// Todas las rutas requieren autenticación
router.use(protegerRuta);

// Próximas actividades para el inicio
router.get('/proximos', obtenerProximosEventos);

// Listar todos los eventos
router.get('/', listarEventos);

// Crear evento
router.post('/', crearEvento);

// Consultar un evento
router.get('/:id', obtenerEvento);

// Editar evento
router.put('/:id', editarEvento);

// Eliminar evento
router.delete('/:id', eliminarEvento);

export default router;
