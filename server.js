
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

dotenv.config();

const app = express();

// Middlewares globales
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(helmet())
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

        const PORT = process.env.PORT || 3000;

        app.listen(PORT, () => {
            console.log(`Servidor ATD ejecutándose en puerto ${PORT}`);
        });

    } catch (error) {
        console.error('Error al iniciar servidor:', error);
        process.exit(1);
    }
};

startServer();
