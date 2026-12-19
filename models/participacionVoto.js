import mongoose from 'mongoose';

const participacionVotoSchema = new mongoose.Schema({
    votacionIdFK: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Votacion',
        required: true,
        immutable: true
    },
    usuarioIdFK: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true,
        immutable: true
    },
    fechaVoto: {
        type: Date,
        default: Date.now,
        immutable: true
    }
}, { timestamps: false });

participacionVotoSchema.index(
    { votacionIdFK: 1, usuarioIdFK: 1 },
    { unique: true }
);

const ParticipacionVoto = mongoose.model(
    'ParticipacionVoto',
    participacionVotoSchema
);

export default ParticipacionVoto;