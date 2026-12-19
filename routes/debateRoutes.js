
import express from 'express';

import {
  crearDebate,
  listarDebates,
  editarDebate,
  eliminarDebate,
  alternarApoyo
} from '../controllers/debateController.js';

import { protegerRuta } from '../middleware/authMiddleware.js';

const router = express.Router();

// Todas las rutas requieren autenticación.
router.use(protegerRuta);

// Publicar un comentario o respuesta.
router.post('/material/:materialId', crearDebate);

// Consultar los comentarios de un material.
router.get('/material/:materialId', listarDebates);

// Editar un comentario.
router.put('/:id', editarDebate);

// Eliminar un comentario.
router.delete('/:id', eliminarDebate);

// Apoyar o retirar el apoyo.
router.patch('/:id/apoyo', alternarApoyo);

export default router;
