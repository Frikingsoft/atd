
import Usuario from '../models/Usuario.js';
import mongoose from 'mongoose';

// LISTAR TODOS LOS USUARIOS
export const listarUsuarios = async (req, res) => {
    try {
        const {
            estado,
            rol,
            busqueda,
            pagina = 1,
            limite = 10
        } = req.query;

        const filtro = {};

        if (estado) filtro.estado = estado;
        if (rol) filtro.rol = rol;

        if (busqueda) {
            const regex = new RegExp(
                busqueda.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
                'i'
            );

            filtro.$or = [
                { nombre: regex },
                { apellido: regex },
                { email: regex },
                { cedula: regex }
            ];
        }

        const page = Math.max(1, Number(pagina));
        const limit = Math.min(100, Math.max(1, Number(limite)));

        const [usuarios, total] = await Promise.all([
            Usuario.find(filtro)
                .select('-password')
                .sort({ fechaRegistro: -1 })
                .skip((page - 1) * limit)
                .limit(limit),

            Usuario.countDocuments(filtro)
        ]);

        res.status(200).json({
            total,
            pagina: page,
            limite: limit,
            totalPaginas: Math.ceil(total / limit),
            usuarios
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al listar usuarios'
        });
    }
};


// BUSCAR USUARIO POR ID
export const obtenerUsuario = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: 'ID de usuario inválido'
            });
        }

        const usuario = await Usuario.findById(id)
            .select('-password');

        if (!usuario) {
            return res.status(404).json({
                mensaje: 'Usuario no encontrado'
            });
        }

        res.status(200).json(usuario);

    } catch (error) {
        res.status(500).json({
            mensaje: 'Error al obtener usuario'
        });
    }
};


// EDITAR INFORMACIÓN DEL USUARIO
export const editarUsuario = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: 'ID de usuario inválido'
            });
        }

        const camposPermitidos = [
            'nombre',
            'apellido',
            'email',
            'cedula',
            'institucion',
            'departamento'
        ];

        const datosActualizar = {};

        for (const campo of camposPermitidos) {
            if (req.body[campo] !== undefined) {
                datosActualizar[campo] = req.body[campo];
            }
        }

        if (Object.keys(datosActualizar).length === 0) {
            return res.status(400).json({
                mensaje: 'No se proporcionaron campos para actualizar'
            });
        }

        if (datosActualizar.email !== undefined) {
            datosActualizar.email = datosActualizar.email
                .toLowerCase()
                .trim();
        }

        if (datosActualizar.cedula !== undefined) {
            datosActualizar.cedula = datosActualizar.cedula.trim();
        }

        const usuario = await Usuario.findByIdAndUpdate(
            id,
            datosActualizar,
            {
                new: true,
                runValidators: true
            }
        ).select('-password');

        if (!usuario) {
            return res.status(404).json({
                mensaje: 'Usuario no encontrado'
            });
        }

        res.status(200).json({
            mensaje: 'Usuario actualizado correctamente',
            usuario
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                mensaje: 'El email o la cédula ya están registrados'
            });
        }

        res.status(500).json({
            mensaje: 'Error al actualizar usuario'
        });
    }
};


// CAMBIAR ROL
export const cambiarRol = async (req, res) => {
    try {
        const { id } = req.params;
        const { rol } = req.body;

        const rolesPermitidos = [
            'admin',
            'docente',
            'estudiante'
        ];

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: 'ID de usuario inválido'
            });
        }

        if (!rolesPermitidos.includes(rol)) {
            return res.status(400).json({
                mensaje: 'Rol no válido'
            });
        }

        const usuario = await Usuario.findByIdAndUpdate(
            id,
            { rol },
            {
                new: true,
                runValidators: true
            }
        ).select('-password');

        if (!usuario) {
            return res.status(404).json({
                mensaje: 'Usuario no encontrado'
            });
        }

        res.status(200).json({
            mensaje: 'Rol actualizado correctamente',
            usuario
        });

    } catch (error) {
        res.status(500).json({
            mensaje: 'Error al cambiar el rol'
        });
    }
};


// CAMBIAR ESTADO
export const cambiarEstado = async (req, res) => {
    try {
        const { id } = req.params;
        const { estado } = req.body;

        const estadosPermitidos = [
            'pendiente',
            'activo',
            'suspendido'
        ];

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: 'ID de usuario inválido'
            });
        }

        if (!estadosPermitidos.includes(estado)) {
            return res.status(400).json({
                mensaje: 'Estado no válido'
            });
        }

        const usuario = await Usuario.findByIdAndUpdate(
            id,
            { estado },
            {
                new: true,
                runValidators: true
            }
        ).select('-password');

        if (!usuario) {
            return res.status(404).json({
                mensaje: 'Usuario no encontrado'
            });
        }

        res.status(200).json({
            mensaje: 'Estado actualizado correctamente',
            usuario
        });

    } catch (error) {
        res.status(500).json({
            mensaje: 'Error al cambiar el estado'
        });
    }
};
