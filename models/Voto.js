import mongoose from 'mongoose';

const votoSchema = new mongoose.Schema({

    votacionIdFK: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Votacion',
        required: true,
        immutable: true
    },

    puntoIdFK: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        immutable: true
    },

    usuarioIdFK: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true,
        immutable: true
    },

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

// Un usuario solamente puede votar una vez cada punto
// dentro de una misma votación.
votoSchema.index(
    {
        votacionIdFK: 1,
        puntoIdFK: 1,
        usuarioIdFK: 1
    },
    {
        unique: true
    }
);

const Voto = mongoose.model('Voto', votoSchema);

export default Voto;