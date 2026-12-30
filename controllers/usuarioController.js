import Usuario from '../models/Usuario.js';
import MesaPermanente from '../models/MesaPermanente.js';
import mongoose from 'mongoose';

// LISTAR INSTITUCIONES
export const listarInstituciones = async (req, res) => {
    try {
        const administrador = await Usuario.findById(req.user.id)
            .select('rol estado');

        if (
            !administrador ||
            administrador.rol !== 'admin' ||
            administrador.estado !== 'activo'
        ) {
            return res.status(403).json({
                mensaje: 'No tenés autorización para consultar las instituciones'
            });
        }

        const instituciones = await Usuario.distinct('institucion', {
            institucion: { $nin: [null, ''] }
        });

        const resultado = [...new Set(
            instituciones
                .filter(Boolean)
                .map(institucion => institucion.trim())
                .filter(Boolean)
        )].sort((a, b) => a.localeCompare(b, 'es'));

        return res.status(200).json({
            instituciones: resultado
        });

    } catch (error) {
        console.error('Error al listar instituciones:', error);

        return res.status(500).json({
            mensaje: 'Error al obtener las instituciones'
        });
    }
};


// LISTAR TODOS LOS USUARIOS

export const listarUsuarios = async (req, res) => {
    try {
        const {
            estado,
            rol,
            busqueda,
            pagina = 1,
            limite = 10,
            institucion
        } = req.query;

        const solicitante = await Usuario.findById(req.user.id)
            .select('rol estado');

        if (!solicitante || solicitante.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'No tenés autorización para consultar usuarios'
            });
        }

        const page = Math.max(1, Number(pagina) || 1);
        const limit = Math.min(100, Math.max(1, Number(limite) || 10));

        let filtro = {};
        let consultaDocentesDeMesa = false;

        // ADMINISTRADOR GLOBAL
        if (solicitante.rol === 'admin') {
            if (estado) filtro.estado = estado;
            if (rol) filtro.rol = rol;

            if (institucion) {
                filtro.institucion = institucion.trim();
            }
        }

        // DOCENTE PERTENECIENTE A UNA MESA PERMANENTE
        else if (solicitante.rol === 'docente') {

            // Los docentes solamente pueden consultar docentes activos
            // de una institución que tengan autorización para administrar.
            if (
                rol !== 'docente' ||
                estado !== 'activo' ||
                typeof institucion !== 'string' ||
                !institucion.trim()
            ) {
                return res.status(403).json({
                    mensaje: 'Solo podés consultar docentes activos de tus instituciones habilitadas'
                });
            }

            const institucionSeleccionada = institucion.trim();

            const perteneceAMesa = await MesaPermanente.exists({
                titulo: institucionSeleccionada,
                integrantes: solicitante._id
            });

            if (!perteneceAMesa) {
                return res.status(403).json({
                    mensaje: 'No tenés permisos para consultar docentes de esta institución'
                });
            }

            filtro = {
                rol: 'docente',
                estado: 'activo',
                institucion: institucionSeleccionada
            };

            consultaDocentesDeMesa = true;
        }

        else {
            return res.status(403).json({
                mensaje: 'No tenés autorización para consultar usuarios'
            });
        }

        // Búsqueda por nombre, apellido, email o cédula.
        if (busqueda) {
            const textoBusqueda = String(busqueda).trim();

            if (textoBusqueda) {
                const regex = new RegExp(
                    textoBusqueda.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
                    'i'
                );

                filtro.$or = [
                    { nombre: regex },
                    { apellido: regex },
                    { email: regex },
                    { cedula: regex }
                ];
            }
        }

        const consulta = Usuario.find(filtro)
            .sort({ fechaRegistro: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        // Los docentes reciben únicamente los datos necesarios
        // para seleccionar integrantes de las mesas.
        if (consultaDocentesDeMesa) {
            consulta.select('nombre apellido cedula institucion');
        } else {
            consulta.select('-password');
        }

        const [usuarios, total] = await Promise.all([
            consulta,
            Usuario.countDocuments(filtro)
        ]);

        return res.status(200).json({
            total,
            pagina: page,
            limite: limit,
            totalPaginas: Math.ceil(total / limit),
            usuarios
        });

    } catch (error) {
        console.error('Error al listar usuarios:', error);

        return res.status(500).json({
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

        return res.status(200).json(usuario);

    } catch (error) {
        console.error('Error al obtener usuario:', error);

        return res.status(500).json({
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
                returnDocument: 'after',
                runValidators: true
            }
        ).select('-password');

        if (!usuario) {
            return res.status(404).json({
                mensaje: 'Usuario no encontrado'
            });
        }

        return res.status(200).json({
            mensaje: 'Usuario actualizado correctamente',
            usuario
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                mensaje: 'El email o la cédula ya están registrados'
            });
        }

        console.error('Error al editar usuario:', error);

        return res.status(500).json({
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
                returnDocument: 'after',
                runValidators: true
            }
        ).select('-password');

        if (!usuario) {
            return res.status(404).json({
                mensaje: 'Usuario no encontrado'
            });
        }

        return res.status(200).json({
            mensaje: 'Rol actualizado correctamente',
            usuario
        });

    } catch (error) {
        console.error('Error al cambiar el rol:', error);

        return res.status(500).json({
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
                returnDocument: 'after',
                runValidators: true
            }
        ).select('-password');

        if (!usuario) {
            return res.status(404).json({
                mensaje: 'Usuario no encontrado'
            });
        }

        return res.status(200).json({
            mensaje: 'Estado actualizado correctamente',
            usuario
        });

    } catch (error) {
        console.error('Error al cambiar el estado:', error);

        return res.status(500).json({
            mensaje: 'Error al cambiar el estado'
        });
    }
};


// BUSCAR DOCENTES ACTIVOS PARA MESAS PERMANENTES
export const buscarDocentesActivos = async (req, res) => {
    try {
        const busqueda = (req.query.busqueda || '').trim();

        const filtro = {
            rol: 'docente',
            estado: 'activo'
        };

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

        const docentes = await Usuario.find(filtro)
            .select('nombre apellido email cedula institucion departamento')
            .sort({
                apellido: 1,
                nombre: 1
            })
            .limit(30);

        return res.status(200).json({
            docentes
        });

    } catch (error) {
        console.error('Error al buscar docentes activos:', error);

        return res.status(500).json({
            mensaje: 'Error al buscar docentes'
        });
    }
};
