
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const uploadPath = path.join(
    process.cwd(),
    'uploads',
    'materiales'
);

// Crear carpeta si no existe
fs.mkdirSync(uploadPath, { recursive: true });

const tiposPermitidos = {
    'application/pdf': 'PDF',
    'application/msword': 'Word',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word',
    'application/vnd.ms-excel': 'Excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Excel',
    'image/jpeg': 'Imagen',
    'image/png': 'Imagen',
    'image/webp': 'Imagen'
};

function corregirNombreArchivo(nombre) {
    if (!nombre) return nombre;

    return Buffer.from(nombre, 'latin1').toString('utf8');
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadPath);
    },

    filename: (req, file, cb) => {
        const nombreOriginal = corregirNombreArchivo(file.originalname);
        const extension = path.extname(nombreOriginal).toLowerCase();

        const nombre = `${Date.now()}-${crypto.randomUUID()}${extension}`;

        // Guardamos el nombre corregido para utilizarlo posteriormente.
        file.nombreOriginalCorregido = nombreOriginal;

        cb(null, nombre);
    }
});

const fileFilter = (req, file, cb) => {
    if (!tiposPermitidos[file.mimetype]) {
        return cb(
            new Error('Tipo de archivo no permitido')
        );
    }

    cb(null, true);
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1
    }
});

export default upload;
