
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Material from './models/Material.js';

dotenv.config();

async function ejecutarDiagnostico() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log('\n======================================');
        console.log(' DIAGNÓSTICO DE CONSULTAS DE MATERIALES');
        console.log('======================================\n');

        // Obtener valores reales para probar los filtros.
        const categoria = await Material.distinct('categoria', {
            activo: true
        });

        const tipos = await Material.distinct('tipoArchivo', {
            activo: true
        });

        const pruebas = [
            {
                nombre: '1. Materiales activos - más recientes',
                consulta: Material.find({ activo: true })
                    .sort({ fechaSubida: -1, _id: -1 })
                    .limit(12)
            },
            {
                nombre: '2. Materiales - más antiguos',
                consulta: Material.find({ activo: true })
                    .sort({ fechaSubida: 1, _id: 1 })
                    .limit(12)
            },
            {
                nombre: '3. Materiales - título A-Z',
                consulta: Material.find({ activo: true })
                    .sort({ titulo: 1, _id: 1 })
                    .limit(12)
            },
            {
                nombre: '4. Materiales - título Z-A',
                consulta: Material.find({ activo: true })
                    .sort({ titulo: -1, _id: -1 })
                    .limit(12)
            },
            {
                nombre: '5. Filtro por categoría y fecha',
                consulta: Material.find({
                    activo: true,
                    ...(categoria.length
                        ? { categoria: categoria[0] }
                        : {})
                })
                    .sort({ fechaSubida: -1, _id: -1 })
                    .limit(12)
            },
            {
                nombre: '6. Filtro por tipo y fecha',
                consulta: Material.find({
                    activo: true,
                    ...(tipos.length
                        ? { tipoArchivo: tipos[0] }
                        : {})
                })
                    .sort({ fechaSubida: -1, _id: -1 })
                    .limit(12)
            },
            {
                nombre: '7. Búsqueda por título o descripción',
                consulta: Material.find({
                    activo: true,
                    $or: [
                        { titulo: /a/i },
                        { descripcion: /a/i }
                    ]
                })
                    .sort({ fechaSubida: -1, _id: -1 })
                    .limit(12)
            }
        ];

        for (const prueba of pruebas) {
            console.log('\n--------------------------------------');
            console.log(prueba.nombre);
            console.log('--------------------------------------');

            const resultado = await prueba.consulta
                .explain('executionStats');

            const estadisticas = resultado.executionStats;

            console.log('Tiempo de ejecución:',
                estadisticas.executionTimeMillis, 'ms');

            console.log('Documentos examinados:',
                estadisticas.totalDocsExamined);

            console.log('Índices examinados:',
                estadisticas.totalKeysExamined);

            console.log('Documentos devueltos:',
                estadisticas.nReturned);

            console.log('\nPlan seleccionado:');

            console.dir(
                resultado.queryPlanner.winningPlan,
                { depth: 8, colors: true }
            );
        }

        await compararIndices();

        console.log('\n======================================');
        console.log(' DIAGNÓSTICO FINALIZADO');
        console.log('======================================\n');

    } catch (error) {
        console.error('Error durante el diagnóstico:', error);
    } finally {
        await mongoose.disconnect();
    }
}

async function compararIndices() {
    console.log('\n======================================');
    console.log(' COMPARACIÓN DE ÍNDICES');
    console.log('======================================\n');

    const categoria = 'Reglamentos';
    const tipoArchivo = 'PDF';

    const pruebas = [
        {
            nombre: 'Categoría - índice automático',
            consulta: Material.find({
                activo: true,
                categoria
            })
                .sort({ fechaSubida: -1, _id: -1 })
                .limit(12)
        },
        {
            nombre: 'Categoría - índice específico',
            consulta: Material.find({
                activo: true,
                categoria
            })
                .hint('categoria_1_fechaSubida_-1__id_-1')
                .sort({ fechaSubida: -1, _id: -1 })
                .limit(12)
        },
        {
            nombre: 'Tipo - índice automático',
            consulta: Material.find({
                activo: true,
                tipoArchivo
            })
                .sort({ fechaSubida: -1, _id: -1 })
                .limit(12)
        },
        {
            nombre: 'Tipo - índice específico',
            consulta: Material.find({
                activo: true,
                tipoArchivo
            })
                .hint('tipoArchivo_1_fechaSubida_-1__id_-1')
                .sort({ fechaSubida: -1, _id: -1 })
                .limit(12)
        }
    ];

    for (const prueba of pruebas) {
        console.log('\n--------------------------------------');
        console.log(prueba.nombre);
        console.log('--------------------------------------');

        const resultado = await prueba.consulta
            .explain('executionStats');

        const stats = resultado.executionStats;

        console.log('Tiempo:', stats.executionTimeMillis, 'ms');
        console.log('Documentos examinados:', stats.totalDocsExamined);
        console.log('Índices examinados:', stats.totalKeysExamined);
        console.log('Documentos devueltos:', stats.nReturned);

        console.dir(
            resultado.queryPlanner.winningPlan,
            { depth: 8, colors: true }
        );
    }
}

ejecutarDiagnostico();
