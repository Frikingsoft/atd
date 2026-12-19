
import mongoose from 'mongoose';

const votoSchema = new mongoose.Schema({
    votacionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Votacion',
        required: true
    },
    usuarioId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true
    },
    opcionId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    fechaVoto: {
        type: Date,
        default: Date.now
    },
    ipOrigen: {
        type: String
    }
});

// Evita que un usuario vote más de una vez
// en una misma votación.
votoSchema.index(
    { votacionId: 1, usuarioId: 1 },
    { unique: true }
);

const Voto = mongoose.model('Voto', votoSchema);

export default Voto;
