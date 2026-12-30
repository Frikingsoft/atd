import mongoose from 'mongoose';
import path from 'node:path';
import crypto from 'node:crypto';
import { validarArchivoSubido } from './validarArchivo.js';

const { GridFSBucket, ObjectId } = mongoose.mongo;

const NOMBRE_BUCKET = 'archivosVotaciones';

export function obtenerBucketVotaciones() {
    const db = mongoose.connection.db;

    if (!db) {
        throw new Error(
            'MongoDB todavía no está conectado. No se puede acceder a GridFS.'
        );
    }

    return new GridFSBucket(db, {
        bucketName: NOMBRE_BUCKET
    });
}

export async function guardarArchivoGridFS(archivo, metadata = {}) {
    // Segunda validación: no confiar solamente en el middleware de las rutas.
    const validacion = await validarArchivoSubido(archivo);

    const bucket = obtenerBucketVotaciones();

    let nombreOriginal = archivo.originalname || 'archivo';

    // Corregir nombres recibidos con codificación Latin-1.
    if (/[ÃÂâ€]/.test(nombreOriginal)) {
        const nombreCorregido = Buffer
            .from(nombreOriginal, 'latin1')
            .toString('utf8');

        if (!nombreCorregido.includes('\uFFFD')) {
            nombreOriginal = nombreCorregido;
        }
    }

    // Eliminar rutas y separadores del nombre original.
    nombreOriginal = path.basename(
        nombreOriginal.replace(/\\/g, '/')
    );

    // Eliminar caracteres de control.
    nombreOriginal = nombreOriginal.replace(
        /[\u0000-\u001F\u007F]/g,
        ''
    ).trim();

    if (!nombreOriginal) {
        nombreOriginal = 'archivo';
    }

    // La extensión proviene de la validación, no de una extensión agregada.
    const extension = validacion.extension;

    // El nombre físico es aleatorio y no depende del usuario.
    const nombreAlmacenado = `${crypto.randomUUID()}${extension}`;

    return new Promise((resolve, reject) => {
        const stream = bucket.openUploadStream(nombreAlmacenado, {
            contentType: validacion.mimeType,
            metadata: {
                ...metadata,
                nombreOriginal,
                extension,
                tipoArchivo: validacion.tipoArchivo
            }
        });

        stream.once('error', reject);

        stream.once('finish', () => {
            resolve({
                gridFsId: stream.id,
                nombreOriginal,
                nombreAlmacenado,
                extension,
                tipoArchivo: validacion.tipoArchivo,
                mimeType: validacion.mimeType,
                tamano: archivo.buffer.length
            });
        });

        stream.end(archivo.buffer);
    });
}

export function obtenerArchivoGridFS(id) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return Promise.resolve(null);
    }

    return obtenerBucketVotaciones()
        .find({ _id: new ObjectId(id) })
        .limit(1)
        .next();
}

export function crearStreamDescargaGridFS(id) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new Error('Identificador de archivo inválido.');
    }

    return obtenerBucketVotaciones().openDownloadStream(
        new ObjectId(id)
    );
}

export async function eliminarArchivoGridFS(id) {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        return;
    }

    const bucket = obtenerBucketVotaciones();

    try {
        await bucket.delete(new ObjectId(id));
    } catch (error) {
        // GridFS devuelve error si el archivo ya no existe.
        if (error.code !== 'ENOENT') {
            throw error;
        }
    }
}