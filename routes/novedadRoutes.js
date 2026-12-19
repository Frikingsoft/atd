
import express from 'express';

import {
  crearNovedad,
  listarNovedades,
  obtenerNovedad,
  editarNovedad,
  publicarNovedad,
  eliminarNovedad
} from '../controllers/novedadController.js';

import { protegerRuta } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protegerRuta);

// Listar novedades publicadas
router.get('/', listarNovedades);

// Crear novedad
router.post('/', crearNovedad);

// Consultar novedad
router.get('/:id', obtenerNovedad);

// Editar novedad
router.put('/:id', editarNovedad);

// Publicar novedad
router.patch('/:id/publicar', publicarNovedad);

// Eliminar novedad
router.delete('/:id', eliminarNovedad);

export default router;
