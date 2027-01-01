import Evento from '../../models/Evento.js';
import Novedad from '../../models/Novedad.js';

let limpiezaEnCurso = false;

export const limpiarEventosVencidos = async () => {
    if (limpiezaEnCurso) return;

    limpiezaEnCurso = true;

    try {
        const ahora = new Date();

        const eventosVencidos = await Evento.find({
            tipo: 'votacion',
            votacionFK: { $ne: null },
            fecha: { $lt: ahora }
        }).select('_id votacionFK');

        if (!eventosVencidos.length) {
            return;
        }

        let eventosEliminados = 0;
        let novedadesEliminadas = 0;

        for (const evento of eventosVencidos) {
            // Comprobar nuevamente que el evento siga vencido.
            const resultado = await Evento.deleteOne({
                _id: evento._id,
                tipo: 'votacion',
                fecha: { $lt: ahora }
            });

            if (resultado.deletedCount === 0) {
                continue;
            }

            eventosEliminados++;

            // Eliminar solamente las novedades de esta votación.
            const resultadoNovedades = await Novedad.deleteMany({
                votacionFK: evento.votacionFK
            });

            novedadesEliminadas += resultadoNovedades.deletedCount;
        }

        if (eventosEliminados > 0) {
            console.log(
                `Limpieza automática: ${eventosEliminados} eventos y ${novedadesEliminadas} novedades eliminados.`
            );
        }

    } catch (error) {
        console.error(
            'Error en la limpieza automática de eventos:',
            error.message
        );

    } finally {
        limpiezaEnCurso = false;
    }
};

export const iniciarLimpiezaAutomaticaEventos = () => {
    // Primera ejecución al iniciar el backend.
    limpiarEventosVencidos();

    // Comprobación periódica cada hora.
    const intervalo = setInterval(() => {
        limpiarEventosVencidos();
    }, 60 * 60 * 1000);

    intervalo.unref?.();

    console.log('Limpieza automática de eventos iniciada.');
};