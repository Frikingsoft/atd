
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
    autorizarRoles('admin'),
    upload.array('archivos', 10),
    crearVotacion
);

// Consultar resultados.
router.get('/:id/resultados', obtenerResultados);

// Editar votación y sus archivos adjuntos.
router.put(
    '/:id',
    autorizarRoles('admin'),
    upload.array('archivos', 10),
    editarVotacion
);

// Iniciar trabajo de mesas.
router.patch(
    '/:id/iniciar-mesas',
    autorizarRoles('admin'),
    iniciarTrabajoMesas
);

// Habilitar voto general.
router.patch(
    '/:id/iniciar-votacion',
    autorizarRoles('admin'),
    iniciarVotacion
);

// Finalizar votación.
router.patch(
    '/:id/finalizar',
    autorizarRoles('admin'),
    finalizarVotacion
);

// Volver de trabajo de mesas a preparación.
router.patch(
    '/:id/revertir-preparacion',
    autorizarRoles('admin'),
    revertirPreparacion
);

// Eliminar votación.
router.delete(
    '/:id',
    autorizarRoles('admin'),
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
