
import mongoose from 'mongoose';

const votoSchema = new mongoose.Schema({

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

    // Las únicas opciones permitidas.
    opcionId: {
        type: String,
        required: true,
        enum: ['favor', 'contra', 'abstencion'],
        immutable: true
    },

    fechaVoto: {
        type: Date,
        default: Date.now,
        immutable: true
    },

    ipOrigen: {
        type: String,
        default: null,
        immutable: true
    }

}, {
    timestamps: false
});

// Un usuario solamente puede tener un voto por votación.
votoSchema.index(
    {
        votacionIdFK: 1,
        usuarioIdFK: 1
    },
    {
        unique: true
    }
);

const Voto = mongoose.model('Voto', votoSchema);

export default Voto;
