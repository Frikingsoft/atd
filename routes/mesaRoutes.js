import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';

import {
    crearMesa,
    listarMesas,
    obtenerMesa,
    editarMesa,
    subirDocumento,
    descargarDocumento,
    habilitarCorreccion,
    eliminarMesa
} from '../controllers/mesaController.js';

import {
    protegerRuta
} from '../middleware/authMiddleware.js';

const router = express.Router();

const carpetaMesas = path.join(
    process.cwd(),
    'uploads',
    'mesas'
);

// Crear carpeta de almacenamiento si no existe.
await fs.mkdir(carpetaMesas, { recursive: true });

// Configuración de almacenamiento.
const almacenamiento = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, carpetaMesas);
    },

    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();

        const nombreArchivo = `${Date.now()}-${crypto.randomUUID()}${extension}`;

        cb(null, nombreArchivo);
    }
});

// Validar que el archivo sea PDF.
const filtroPDF = (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (
        file.mimetype !== 'application/pdf' ||
        extension !== '.pdf'
    ) {
        return cb(new Error('Solo se permiten archivos PDF'));
    }

    cb(null, true);
};

const upload = multer({
    storage: almacenamiento,
    fileFilter: filtroPDF,
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1
    }
});

// Todas las rutas requieren autenticación.
router.use(protegerRuta);

// Crear mesa.
// La autorización institucional se comprueba en el controlador.
router.post(
    '/votacion/:votacionId',
    crearMesa
);

// Listar mesas de una votación.
router.get(
    '/votacion/:votacionId',
    listarMesas
);

// Consultar una mesa.
router.get(
    '/:id',
    obtenerMesa
);

// Editar datos, integrantes y puntos de una mesa.
router.put(
    '/:id',
    editarMesa
);

// Subir o reemplazar el PDF.
// Solo los docentes integrantes de la mesa pueden hacerlo.
router.post(
    '/:id/documento',
    upload.single('archivo'),
    subirDocumento
);

// Descargar el PDF.
router.get(
    '/:id/documento',
    descargarDocumento
);

// Habilitar corrección del PDF.
// La autorización institucional se comprueba en el controlador.
router.patch(
    '/:id/habilitar-correccion',
    habilitarCorreccion
);

// Eliminar mesa.
router.delete(
    '/:id',
    eliminarMesa
);

// Manejo de errores de Multer y validación de archivos.
router.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        return res.status(400).json({
            mensaje: error.code === 'LIMIT_FILE_SIZE'
                ? 'El archivo no puede superar los 10 MB'
                : 'Error al cargar el archivo'
        });
    }

    if (error) {
        return res.status(400).json({
            mensaje: error.message || 'Error al procesar el archivo'
        });
    }

    next();
});

export default router;