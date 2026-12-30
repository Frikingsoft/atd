import path from 'node:path';
import { fileTypeFromBuffer } from 'file-type';
import CFB from 'cfb';
import yauzl from 'yauzl';

const TIPOS_PERMITIDOS = {
    '.pdf': {
        tipo: 'PDF',
        mime: ['application/pdf']
    },
    '.doc': {
        tipo: 'Word',
        mime: ['application/msword']
    },
    '.docx': {
        tipo: 'Word',
        mime: [
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ]
    },
    '.xls': {
        tipo: 'Excel',
        mime: [
            'application/vnd.ms-excel',
            'application/x-msexcel'
        ]
    },
    '.xlsx': {
        tipo: 'Excel',
        mime: [
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        ]
    },
    '.jpg': {
        tipo: 'Imagen',
        mime: ['image/jpeg']
    },
    '.jpeg': {
        tipo: 'Imagen',
        mime: ['image/jpeg']
    },
    '.png': {
        tipo: 'Imagen',
        mime: ['image/png']
    },
    '.gif': {
        tipo: 'Imagen',
        mime: ['image/gif']
    },
    '.webp': {
        tipo: 'Imagen',
        mime: ['image/webp']
    }
};

const EXTENSIONES_EQUIVALENTES = {
    jpg: ['jpg', 'jpeg'],
    jpeg: ['jpg', 'jpeg']
};

// Inspecciona un paquete ZIP sin extraer su contenido.
function validarPaqueteOffice(buffer, extension) {
    return new Promise((resolve, reject) => {
        yauzl.fromBuffer(
            buffer,
            {
                lazyEntries: true,
                autoClose: true,
                decodeStrings: true
            },
            (error, zipfile) => {
                if (error || !zipfile) {
                    return reject(
                        new Error('El documento Office no es un paquete válido.')
                    );
                }

                let cantidadEntradas = 0;
                let tamanoDescomprimido = 0;

                const archivosEncontrados = new Set();

                const finalizarConError = (mensaje) => {
                    zipfile.close();
                    reject(new Error(mensaje));
                };

                zipfile.on('error', () => {
                    reject(
                        new Error('No se pudo inspeccionar el documento Office.')
                    );
                });

                zipfile.on('entry', (entry) => {
                    cantidadEntradas++;

                    // Evitar paquetes con una cantidad excesiva de entradas.
                    if (cantidadEntradas > 5000) {
                        return finalizarConError(
                            'El documento contiene demasiados elementos.'
                        );
                    }

                    // No aceptar entradas ZIP cifradas.
                    if ((entry.generalPurposeBitFlag & 0x0001) !== 0) {
                        return finalizarConError(
                            'No se permiten documentos Office cifrados.'
                        );
                    }

                    const nombre = entry.fileName.replace(/\\/g, '/');

                    // No aceptar rutas internas sospechosas.
                    if (
                        nombre.startsWith('/') ||
                        nombre.split('/').includes('..')
                    ) {
                        return finalizarConError(
                            'El documento contiene rutas internas no permitidas.'
                        );
                    }

                    tamanoDescomprimido += entry.uncompressedSize || 0;

                    // Límite preventivo para el tamaño descomprimido.
                    if (tamanoDescomprimido > 100 * 1024 * 1024) {
                        return finalizarConError(
                            'El contenido descomprimido del documento es demasiado grande.'
                        );
                    }

                    archivosEncontrados.add(nombre);

                    zipfile.readEntry();
                });

                zipfile.on('end', () => {
                    const tieneContenidoOffice =
                        archivosEncontrados.has('[Content_Types].xml') &&
                        archivosEncontrados.has('_rels/.rels');

                    const tieneDocumentoWord =
                        archivosEncontrados.has('word/document.xml');

                    const tieneLibroExcel =
                        archivosEncontrados.has('xl/workbook.xml');

                    if (!tieneContenidoOffice) {
                        return reject(
                            new Error('El documento no tiene una estructura Office válida.')
                        );
                    }

                    if (
                        extension === '.docx' &&
                        !tieneDocumentoWord
                    ) {
                        return reject(
                            new Error('El archivo no contiene un documento Word válido.')
                        );
                    }

                    if (
                        extension === '.xlsx' &&
                        !tieneLibroExcel
                    ) {
                        return reject(
                            new Error('El archivo no contiene un libro Excel válido.')
                        );
                    }

                    resolve(true);
                });

                zipfile.readEntry();
            }
        );
    });
}

// Inspecciona documentos antiguos DOC y XLS.
function validarDocumentoOfficeAntiguo(buffer, extension) {
    try {
        const documento = CFB.read(buffer, {
            type: 'buffer'
        });

        const tieneWord =
            Boolean(CFB.find(documento, 'WordDocument'));

        const tieneExcel =
            Boolean(CFB.find(documento, 'Workbook')) ||
            Boolean(CFB.find(documento, 'Book'));

        if (extension === '.doc' && !tieneWord) {
            throw new Error(
                'El archivo no contiene la estructura de un documento Word.'
            );
        }

        if (extension === '.xls' && !tieneExcel) {
            throw new Error(
                'El archivo no contiene la estructura de un libro Excel.'
            );
        }

        return true;

    } catch (error) {
        if (error.message?.includes('estructura')) {
            throw error;
        }

        throw new Error(
            'El documento Office antiguo está dañado o no tiene un formato válido.'
        );
    }
}

// Validación principal compartida por rutas y GridFS.
export async function validarArchivoSubido(archivo) {
    if (!archivo || !Buffer.isBuffer(archivo.buffer)) {
        throw new Error('No se recibió un archivo válido.');
    }

    if (archivo.buffer.length === 0) {
        throw new Error('No se permiten archivos vacíos.');
    }

    if (archivo.buffer.length > 10 * 1024 * 1024) {
        throw new Error('Cada archivo puede pesar como máximo 10 MB.');
    }

    const extension = path.extname(
        archivo.originalname || ''
    ).toLowerCase();

    const configuracion = TIPOS_PERMITIDOS[extension];

    if (!configuracion) {
        throw new Error('La extensión del archivo no está permitida.');
    }

    if (!configuracion.mime.includes(archivo.mimetype)) {
        throw new Error(
            'El tipo MIME declarado no coincide con el formato permitido.'
        );
    }

    let mimeDetectado;

    // PDF e imágenes: comprobar firma binaria.
    if (
        extension === '.pdf' ||
        ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(extension)
    ) {
        const detectado = await fileTypeFromBuffer(archivo.buffer);

        if (!detectado) {
            throw new Error(
                'No se pudo identificar el contenido real del archivo.'
            );
        }

        const extensionesAceptadas =
            EXTENSIONES_EQUIVALENTES[extension.slice(1)] ||
            [extension.slice(1)];

        if (!extensionesAceptadas.includes(detectado.ext)) {
            throw new Error(
                'La extensión no coincide con el contenido real del archivo.'
            );
        }

        if (!configuracion.mime.includes(detectado.mime)) {
            throw new Error(
                'El contenido real del archivo no coincide con el MIME permitido.'
            );
        }

        mimeDetectado = detectado.mime;
    }

    // DOCX y XLSX: comprobar estructura interna del paquete Office.
    else if (extension === '.docx' || extension === '.xlsx') {
        await validarPaqueteOffice(archivo.buffer, extension);

        mimeDetectado = configuracion.mime[0];
    }

    // DOC y XLS antiguos: comprobar sus estructuras internas.
    else if (extension === '.doc' || extension === '.xls') {
        validarDocumentoOfficeAntiguo(
            archivo.buffer,
            extension
        );

        mimeDetectado = configuracion.mime[0];
    }

    return {
        extension,
        tipoArchivo: configuracion.tipo,
        mimeType: mimeDetectado
    };
}