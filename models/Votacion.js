import mongoose from 'mongoose';

const puntoSchema = new mongoose.Schema({
    texto: {
        type: String,
        required: [true, 'El texto del punto es obligatorio'],
        trim: true,
        maxlength: 500
    },

    descripcion: {
        type: String,
        trim: true,
        default: '',
        maxlength: 2000
    }
});

const votacionSchema = new mongoose.Schema({
    titulo: {
        type: String,
        required: [true, 'El título es obligatorio'],
        trim: true,
        maxlength: 200
    },

    descripcion: {
        type: String,
        trim: true,
        default: '',
        maxlength: 3000
    },

    institucion: {
        type: String,
        required: [true, 'La institución es obligatoria'],
        trim: true
    },

    // Referencias a documentos de la colección Material.
    materiales: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Material'
    }],

    puntos: {
        type: [puntoSchema],
        required: true,
        validate: {
            validator: puntos => puntos.length >= 1,
            message: 'La votación debe tener al menos un punto a tratar'
        }
    },

    estado: {
        type: String,
        enum: [
            'preparacion',
            'trabajo_mesas',
            'votacion',
            'finalizada'
        ],
        default: 'preparacion',
        required: true
    },

    fechaInicio: {
        type: Date,
        required: true
    },

    creador: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true
    }

}, { timestamps: true });

votacionSchema.index({
    institucion: 1,
    estado: 1,
    fechaInicio: 1
});

votacionSchema.index({
    creador: 1
});

const Votacion = mongoose.model('Votacion', votacionSchema);

export default Votacion;