import mongoose from 'mongoose';

const mesaPermanenteSchema = new mongoose.Schema({
    titulo: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    integrantes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario'
    }]
}, {
    timestamps: true
});

const MesaPermanente = mongoose.model(
    'MesaPermanente',
    mesaPermanenteSchema
);

export default MesaPermanente;