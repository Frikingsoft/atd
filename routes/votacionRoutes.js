import express from 'express';
import multer from 'multer';
import path from 'node:path';
import { validarArchivoSubido } from '../utils/validarArchivo.js';


import {
    crearVotacion,
    listarVotaciones,
    obtenerVotacion,
    editarVotacion,
    iniciarTrabajoMesas,
    iniciarVotacion,
    finalizarVotacion,
    obtenerResultados,
    revertirPreparacion,
    eliminarVotacion,
    descargarMaterialVotacion,
    visualizarMaterialVotacion
} from '../controllers/votacionController.js';

import {
    protegerRuta
} from '../middleware/authMiddleware.js';

const router = express.Router();

// Extensiones y tipos MIME permitidos.
const tiposPermitidos = {
    '.pdf': ['application/pdf'],

    '.doc': ['application/msword'],

    '.docx': [
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ],

    '.xls': [
        'application/vnd.ms-excel',
        'application/x-msexcel'
    ],

    '.xlsx': [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ],

    '.jpg': ['image/jpeg'],
    '.jpeg': ['image/jpeg'],
    '.png': ['image/png'],
    '.gif': ['image/gif'],
    '.webp': ['image/webp']
};

// Validar extensión y tipo MIME.
const filtroArchivos = (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const tiposMIME = tiposPermitidos[extension];

    if (!tiposMIME || !tiposMIME.includes(file.mimetype)) {
        return cb(
            new Error('El formato del archivo no está permitido')
        );
    }

    cb(null, true);
};

// Los archivos se mantienen temporalmente en memoria.
// El almacenamiento definitivo se realiza mediante GridFS.
const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 10
    },

    fileFilter: filtroArchivos
});

const validarContenidoArchivos = async (req, res, next) => {
    try {
        const archivos = req.files || [];

        for (const archivo of archivos) {
            await validarArchivoSubido(archivo);
        }

        next();

    } catch (error) {
        return res.status(400).json({
            mensaje: error.message || 'El contenido de uno de los archivos no es válido.'
        });
    }
};

// Todas las rutas requieren autenticación.
router.use(protegerRuta);

// Consultar votaciones.
router.get('/', listarVotaciones);

// Crear votación.
router.post(
    '/',
    upload.array('archivos', 10),
    validarContenidoArchivos,
    crearVotacion
);

// Consultar resultados.
router.get('/:id/resultados', obtenerResultados);

// Editar votación.
router.put(
    '/:id',
    upload.array('archivos', 10),
    validarContenidoArchivos,
    editarVotacion
);

// Cambiar etapas.
router.patch('/:id/iniciar-mesas', iniciarTrabajoMesas);

router.patch('/:id/iniciar-votacion', iniciarVotacion);

router.patch('/:id/finalizar', finalizarVotacion);

router.patch('/:id/revertir-preparacion', revertirPreparacion);

// Eliminar votación.
router.delete('/:id', eliminarVotacion);

// Descargar material.
router.get(
    '/:id/materiales/:materialId/descargar',
    descargarMaterialVotacion
);

// Visualizar material.
router.get(
    '/:id/materiales/:materialId/visualizar',
    visualizarMaterialVotacion
);

// Consultar una votación específica.
router.get('/:id', obtenerVotacion);

// Manejo de errores de Multer.
router.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        let mensaje = 'Error al cargar los archivos';

        if (error.code === 'LIMIT_FILE_SIZE') {
            mensaje = 'Cada archivo puede pesar como máximo 10 MB';
        } else if (error.code === 'LIMIT_FILE_COUNT') {
            mensaje = 'Se permite cargar un máximo de 10 archivos';
        }

        return res.status(400).json({ mensaje });
    }

    if (error) {
        return res.status(400).json({
            mensaje: error.message || 'Error al procesar los archivos'
        });
    }

    next();
});

export default router;