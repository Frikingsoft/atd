
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import usuarioRoutes from './routes/usuarioRoutes.js';
import materialRoutes from './routes/materialRoutes.js';
import debateRoutes from './routes/debateRoutes.js';
import helmet from "helmet"
import connectDB from './config/database.js';
import authRoutes from './routes/authRoutes.js';
import votacionRoutes from './routes/votacionRoutes.js';
import eventoRoutes from './routes/eventoRoutes.js';
import novedadRoutes from './routes/novedadRoutes.js';
import votoRoutes from './routes/votoRoutes.js';
import mesaRoutes from './routes/mesaRoutes.js';
import mesaPermanenteRoutes from './routes/mesaPermanenteRoutes.js';
import {
    inicializarMesasPermanentes
} from './controllers/mesaPermanenteController.js';
import {
    iniciarLimpiezaAutomaticaEventos
} from './src/services/limpiezaEventos.js';

dotenv.config();

const app = express();

// -----------------------------------------
// CONFIGURACIÓN DE SEGURIDAD
// -----------------------------------------

app.disable('x-powered-by');

app.use(helmet());

// CORS: temporalmente configurable mediante variables de entorno.
const origenesPermitidos = (
    process.env.FRONTEND_URL || ''
)
    .split(',')
    .map(origen => origen.trim())
    .filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        // Permite herramientas sin Origin, como algunos clientes de API.
        if (!origin) {
            return callback(null, true);
        }

        if (origenesPermitidos.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error('Origen no permitido por CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false
}));

// Límites para cuerpos JSON y formularios.
app.use(express.json({
    limit: '32kb'
}));

app.use(express.urlencoded({
    extended: false,
    limit: '16kb'
}));

// Ruta principal
app.get('/', (req, res) => {
    res.json({
        mensaje: 'API ATD funcionando correctamente'
    });
});

// Rutas
app.use('/api/auth', authRoutes);
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/materiales', materialRoutes);
app.use('/api/debates', debateRoutes);
app.use('/api/votaciones', votacionRoutes);
app.use('/api/eventos', eventoRoutes);
app.use('/api/novedades', novedadRoutes);
app.use('/api/votos', votoRoutes);
app.use('/api/mesas', mesaRoutes);
app.use('/api/mesas-permanentes', mesaPermanenteRoutes);

// Iniciar servidor
const startServer = async () => {
    try {
        await connectDB();

        await inicializarMesasPermanentes();
        iniciarLimpiezaAutomaticaEventos();

        const PORT = process.env.PORT || 3000;

        app.listen(PORT, () => {
            console.log(`Servidor ATD ejecutándose en puerto ${PORT}`);
        });

    } catch (error) {
        console.error(
            'Error al iniciar servidor:',
            error?.name || 'Error desconocido'
        );

        process.exit(1);
    }
};

startServer();
