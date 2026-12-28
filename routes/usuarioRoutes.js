
import express from 'express';

import {
    listarInstituciones,
    listarUsuarios,
    obtenerUsuario,
    editarUsuario,
    cambiarRol,
    cambiarEstado,
    buscarDocentesActivos
} from '../controllers/usuarioController.js';

import {
    protegerRuta,
    autorizarRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protegerRuta);

// Exclusivo para administradores globales.
router.get(
    '/instituciones',
    autorizarRoles('admin'),
    listarInstituciones
);

// Administradores globales y docentes de Mesas Permanentes.
// El controlador debe validar y limitar los resultados por institución.
router.get('/', listarUsuarios);

// Exclusivo para administradores globales.
router.get(
    '/docentes-activos',
    autorizarRoles('admin'),
    buscarDocentesActivos
);

router.get('/:id', autorizarRoles('admin'), obtenerUsuario);

router.put('/:id', autorizarRoles('admin'), editarUsuario);

router.patch('/:id/rol', autorizarRoles('admin'), cambiarRol);

router.patch('/:id/estado', autorizarRoles('admin'), cambiarEstado);

export default router;
