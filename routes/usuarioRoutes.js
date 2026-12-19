
import express from 'express';

import {
    listarUsuarios,
    obtenerUsuario,
    editarUsuario,
    cambiarRol,
    cambiarEstado
} from '../controllers/usuarioController.js';

import {
    protegerRuta,
    autorizarRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

// Todas las rutas requieren autenticación
// y permisos de administrador.
router.use(protegerRuta);
router.use(autorizarRoles('admin'));

// Listar usuarios
router.get('/', listarUsuarios);

// Buscar usuario por ID
router.get('/:id', obtenerUsuario);

// Editar información
router.put('/:id', editarUsuario);

// Cambiar rol
router.patch('/:id/rol', cambiarRol);

// Aprobar, suspender o reactivar
router.patch('/:id/estado', cambiarEstado);

export default router;
