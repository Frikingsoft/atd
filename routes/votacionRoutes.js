
import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';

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
    protegerRuta,
    autorizarRoles
} from '../middleware/authMiddleware.js';

const router = express.Router();

const carpetaVotaciones = path.join(
    process.cwd(),
    'uploads',
    'votaciones'
);

// Crear carpeta de almacenamiento si no existe.
await fs.mkdir(carpetaVotaciones, { recursive: true });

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

// Configuración de almacenamiento.
const almacenamiento = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, carpetaVotaciones);
    },

    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const nombreArchivo = `${Date.now()}-${crypto.randomUUID()}${extension}`;

        cb(null, nombreArchivo);
    }
});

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

const upload = multer({
    storage: almacenamiento,
    fileFilter: filtroArchivos,
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 10
    }
});

// Todas las rutas requieren autenticación.
router.use(protegerRuta);

// Consultar votaciones.
router.get('/', listarVotaciones);

// Crear votación con archivos adjuntos.
router.post(
    '/',
    upload.array('archivos', 10),
    crearVotacion
);

// Consultar resultados.
router.get('/:id/resultados', obtenerResultados);

// Editar votación y sus archivos adjuntos.
router.put(
    '/:id',
    upload.array('archivos', 10),
    editarVotacion
);

router.patch(
    '/:id/iniciar-mesas',
    iniciarTrabajoMesas
);

router.patch(
    '/:id/iniciar-votacion',
    iniciarVotacion
);

router.patch(
    '/:id/finalizar',
    finalizarVotacion
);

router.patch(
    '/:id/revertir-preparacion',
    revertirPreparacion
);

router.delete(
    '/:id',
    eliminarVotacion
);

router.get(
    '/:id/materiales/:materialId/descargar',
    descargarMaterialVotacion
);

router.get(
    '/:id/materiales/:materialId/visualizar',
    visualizarMaterialVotacion
);

// Consultar una votación específica.
router.get('/:id', obtenerVotacion);

// Manejo de errores de Multer y validación de archivos.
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
