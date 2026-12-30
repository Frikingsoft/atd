
import express from 'express';
import multer from 'multer';
import path from 'path';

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

// Almacenamiento temporal en memoria.
// El archivo se enviará directamente a MongoDB GridFS.
const upload = multer({
    storage: multer.memoryStorage(),
    fileFilter: filtroPDF,
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1
    }
});

// Todas las rutas requieren autenticación.
router.use(protegerRuta);

router.post('/votacion/:votacionId', crearMesa);

router.get('/votacion/:votacionId', listarMesas);

router.get('/:id', obtenerMesa);

router.put('/:id', editarMesa);

// Subir o reemplazar PDF.
router.post(
    '/:id/documento',
    upload.single('archivo'),
    subirDocumento
);

// Descargar PDF desde GridFS.
router.get('/:id/documento', descargarDocumento);

// Habilitar corrección.
router.patch(
    '/:id/habilitar-correccion',
    habilitarCorreccion
);

// Eliminar mesa y su documento.
router.delete('/:id', eliminarMesa);

// Manejo de errores de Multer.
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
