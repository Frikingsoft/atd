
import mongoose from 'mongoose';

import MesaPermanente from '../models/MesaPermanente.js';
import Usuario from '../models/Usuario.js';

const TITULOS_MESAS = [
    'UTU',
    'Secundaria',
    'Primaria'
];

// Crear automáticamente las mesas iniciales si todavía no existen.
export const inicializarMesasPermanentes = async () => {
    for (const titulo of TITULOS_MESAS) {
        await MesaPermanente.updateOne(
            { titulo },
            {
                $setOnInsert: {
                    titulo,
                    integrantes: []
                }
            },
            { upsert: true }
        );
    }
};

// Listar todas las mesas permanentes.
export const listarMesasPermanentes = async (req, res) => {
    try {
        const mesas = await MesaPermanente.find()
            .populate({
                path: 'integrantes',
                select: 'nombre apellido email institucion rol estado'
            })
            .sort({ titulo: 1 });

        res.json({ mesas });

    } catch (error) {
        console.error('Error al listar mesas permanentes:', error);

        res.status(500).json({
            mensaje: 'Error al obtener las mesas permanentes.'
        });
    }
};

// Obtener las instituciones para las que el usuario puede crear votaciones.
export const obtenerMisInstituciones = async (req, res) => {
    try {
        const mesas = await MesaPermanente.find({
            integrantes: req.user.id
        })
            .select('titulo')
            .sort({ titulo: 1 })
            .lean();

        const instituciones = mesas.map(mesa => mesa.titulo);

        return res.json({ instituciones });

    } catch (error) {
        console.error('Error al obtener las instituciones habilitadas:', error);

        return res.status(500).json({
            mensaje: 'No se pudieron obtener las instituciones habilitadas.'
        });
    }
};

// Añadir un docente a una mesa.
export const agregarIntegrante = async (req, res) => {
    try {
        const { mesaId } = req.params;
        const { docenteId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(mesaId)) {
            return res.status(400).json({
                mensaje: 'El identificador de la mesa no es válido.'
            });
        }

        if (!mongoose.Types.ObjectId.isValid(docenteId)) {
            return res.status(400).json({
                mensaje: 'El identificador del docente no es válido.'
            });
        }

        const mesa = await MesaPermanente.findById(mesaId);

        if (!mesa) {
            return res.status(404).json({
                mensaje: 'No se encontró la mesa permanente.'
            });
        }

        const docente = await Usuario.findOne({
            _id: docenteId,
            rol: 'docente',
            estado: 'activo'
        });

        if (!docente) {
            return res.status(404).json({
                mensaje: 'No se encontró un docente activo con ese identificador.'
            });
        }

        const yaExiste = mesa.integrantes.some(
            integrante => integrante.toString() === docenteId
        );

        if (yaExiste) {
            return res.status(400).json({
                mensaje: 'Este docente ya pertenece a la mesa.'
            });
        }

        mesa.integrantes.push(docente._id);

        await mesa.save();

        await mesa.populate({
            path: 'integrantes',
            select: 'nombre apellido email institucion rol estado'
        });

        res.json({
            mensaje: 'Docente añadido correctamente.',
            mesa
        });

    } catch (error) {
        console.error('Error al añadir integrante:', error);

        res.status(500).json({
            mensaje: 'Error al añadir el docente a la mesa.'
        });
    }
};

// Quitar un docente de una mesa.
export const quitarIntegrante = async (req, res) => {
    try {
        const { mesaId, docenteId } = req.params;

        if (
            !mongoose.Types.ObjectId.isValid(mesaId) ||
            !mongoose.Types.ObjectId.isValid(docenteId)
        ) {
            return res.status(400).json({
                mensaje: 'Los identificadores proporcionados no son válidos.'
            });
        }

        const mesa = await MesaPermanente.findById(mesaId);

        if (!mesa) {
            return res.status(404).json({
                mensaje: 'No se encontró la mesa permanente.'
            });
        }

        const cantidadAnterior = mesa.integrantes.length;

        mesa.integrantes = mesa.integrantes.filter(
            integrante => integrante.toString() !== docenteId
        );

        if (mesa.integrantes.length === cantidadAnterior) {
            return res.status(404).json({
                mensaje: 'El docente no pertenece a esta mesa.'
            });
        }

        await mesa.save();

        await mesa.populate({
            path: 'integrantes',
            select: 'nombre apellido email institucion rol estado'
        });

        res.json({
            mensaje: 'Docente retirado correctamente.',
            mesa
        });

    } catch (error) {
        console.error('Error al quitar integrante:', error);

        res.status(500).json({
            mensaje: 'Error al quitar el docente de la mesa.'
        });
    }
};
