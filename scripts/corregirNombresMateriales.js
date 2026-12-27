
import 'dotenv/config';
import mongoose from 'mongoose';
import Votacion from '../models/Votacion.js';

// Dejar en true para revisar los cambios antes de guardarlos.
// Cambiar a false cuando hayas comprobado que son correctos.
const SOLO_PREVISUALIZAR = false;

function corregirNombreArchivo(nombre) {
    if (!nombre) return nombre;

    // Detectar secuencias habituales de texto mal codificado.
    const pareceIncorrecto =
        /Ã[\u0080-\u00BF]|Â[\u0080-\u00BF]|[\u0080-\u009F]/.test(nombre);

    if (!pareceIncorrecto) return nombre;

    const corregido = Buffer.from(nombre, 'latin1').toString('utf8');

    // Evitar guardar una conversión que haya generado caracteres inválidos.
    if (corregido.includes('\uFFFD')) return nombre;

    return corregido;
}

async function migrar() {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error('No se encontró MONGODB_URI en el archivo .env');
        }

        await mongoose.connect(process.env.MONGODB_URI);

        console.log('Conectado a MongoDB.');

        const cursor = Votacion.find({
            'materiales.0': { $exists: true }
        }).cursor();

        let votacionesRevisadas = 0;
        let nombresCorregidos = 0;

        for await (const votacion of cursor) {
            let huboCambios = false;

            for (const material of votacion.materiales) {
                const nombreAnterior = material.nombreOriginal;
                const nombreNuevo = corregirNombreArchivo(nombreAnterior);

                if (nombreNuevo !== nombreAnterior) {
                    console.log('\nVotación:', votacion.titulo);
                    console.log('Antes:  ', nombreAnterior);
                    console.log('Después:', nombreNuevo);

                    if (!SOLO_PREVISUALIZAR) {
                        material.nombreOriginal = nombreNuevo;
                    }

                    nombresCorregidos++;
                    huboCambios = true;
                }
            }

            if (huboCambios && !SOLO_PREVISUALIZAR) {
                await votacion.save();
            }

            votacionesRevisadas++;
        }

        console.log('\n========== RESUMEN ==========');
        console.log('Votaciones revisadas:', votacionesRevisadas);
        console.log('Nombres detectados:', nombresCorregidos);

        if (SOLO_PREVISUALIZAR) {
            console.log('\nMODO DE PRUEBA: no se modificó MongoDB.');
            console.log('Si los nombres son correctos, cambiá SOLO_PREVISUALIZAR a false y ejecutá nuevamente.');
        } else {
            console.log('\nMigración completada correctamente.');
        }

    } catch (error) {
        console.error('Error durante la migración:', error);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

migrar();
