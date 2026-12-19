
import mongoose from 'mongoose';

const eventoSchema = new mongoose.Schema({
    titulo: {
        type: String,
        required: true,
        trim: true
    },
    descripcion: {
        type: String
    },
    fecha: {
        type: Date,
        required: true
    },
    lugar: {
        type: String
    },
    modalidad: {
        type: String,
        enum: ['presencial', 'virtual', 'hibrida'],
        default: 'presencial'
    },
    tipo: {
        type: String,
        enum: ['asamblea', 'pleno', 'reunion', 'conferencia', 'otro']
    },
    categoria: {
        type: String
    },
    creador: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true
    }
});

const Evento = mongoose.model('Evento', eventoSchema);

export default Evento;
