
import express from 'express';

import {
    crearMaterial,
    listarMateriales,
    obtenerMaterial,
    descargarMaterial,
    editarMaterial,
    cambiarEstadoMaterial,
    eliminarMaterial
} from '../controllers/materialController.js';

import upload from '../middleware/uploadMiddleware.js';

import {
    protegerRuta,
    autorizarRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

// Todas las rutas requieren autenticación
router.use(protegerRuta);

// Materiales disponibles para usuarios activos
router.get('/', listarMateriales);
router.get('/:id/descargar', descargarMaterial);
router.get('/:id', obtenerMaterial);

// Administradores y docentes
router.post(
    '/',
    autorizarRoles('admin', 'docente'),
    upload.single('archivo'),
    crearMaterial
);

router.put(
    '/:id',
    autorizarRoles('admin', 'docente'),
    upload.single('archivo'),
    editarMaterial
);

// Solo administradores
router.patch(
    '/:id/estado',
    autorizarRoles('admin'),
    cambiarEstadoMaterial
);

router.delete(
    '/:id',
    autorizarRoles('admin'),
    eliminarMaterial
);

export default router;
