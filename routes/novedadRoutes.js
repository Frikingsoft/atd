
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

// Listado público: cualquier visitante puede consultar las novedades publicadas.
router.get('/', listarNovedades);

// A partir de aquí, las demás operaciones requieren autenticación.
router.use(protegerRuta);

router.post('/', crearNovedad);
router.get('/:id', obtenerNovedad);
router.put('/:id', editarNovedad);
router.patch('/:id/publicar', publicarNovedad);
router.delete('/:id', eliminarNovedad);

export default router;
