import express from 'express';

import {
    listarMesasPermanentes,
    agregarIntegrante,
    quitarIntegrante,
    obtenerMisInstituciones
} from '../controllers/mesaPermanenteController.js';

import {
    protegerRuta,
    autorizarRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protegerRuta);

// Esta ruta está disponible para cualquier usuario autenticado.
router.get('/mis-instituciones', obtenerMisInstituciones);

// El resto de las rutas continúa siendo exclusivo de administradores.
router.use(autorizarRoles('admin'));

router.get('/', listarMesasPermanentes);

router.post('/:mesaId/integrantes', agregarIntegrante);

router.delete(
    '/:mesaId/integrantes/:docenteId',
    quitarIntegrante
);

export default router;