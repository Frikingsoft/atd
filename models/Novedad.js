
import mongoose from 'mongoose';

const novedadSchema = new mongoose.Schema({
    titulo: {
        type: String,
        required: true,
        trim: true
    },
    contenido: {
        type: String,
        required: true
    },
    fechaEvento: {
        type: Date
    },
    ubicacion: {
        type: String
    },
    fuenteEnlace: {
        type: String
    },
    creador: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true
    },
    publicada: {
        type: Boolean,
        default: false
    }
});

const Novedad = mongoose.model('Novedad', novedadSchema);

export default Novedad;
