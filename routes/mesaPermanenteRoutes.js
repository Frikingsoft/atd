
import express from 'express';

import {
    listarMesasPermanentes,
    agregarIntegrante,
    quitarIntegrante
} from '../controllers/mesaPermanenteController.js';

import {
    protegerRuta,
    autorizarRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protegerRuta);
router.use(autorizarRoles('admin'));

router.get('/', listarMesasPermanentes);

router.post('/:mesaId/integrantes', agregarIntegrante);

router.delete(
    '/:mesaId/integrantes/:docenteId',
    quitarIntegrante
);

export default router;
