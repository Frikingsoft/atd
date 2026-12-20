
import Material from '../models/Material.js';
import fs from 'fs/promises';
import path from 'path';
import mongoose from 'mongoose';

const obtenerTipoArchivo = (mimetype) => {
    const tipos = {
        'application/pdf': 'PDF',
        'application/msword': 'Word',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word',
        'application/vnd.ms-excel': 'Excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Excel',
        'image/jpeg': 'Imagen',
        'image/png': 'Imagen',
        'image/webp': 'Imagen'
    };

    return tipos[mimetype];
};

// CREAR MATERIAL
export const crearMaterial = async (req, res) => {
    try {
        const { titulo, descripcion, categoria } = req.body;

        if (!titulo || !categoria || !req.file) {
            return res.status(400).json({
                mensaje: 'Título, categoría y archivo son obligatorios'
            });
        }

        const material = await Material.create({
            titulo,
            descripcion,
            categoria,
            archivoUrl: `/api/materiales/ARCHIVO`,
            ubicacionArchivo: req.file.filename,
            tipoArchivo: obtenerTipoArchivo(req.file.mimetype),
            subidoPor: req.user.id
        });

        // URL de descarga asociada al material
        material.archivoUrl = `/api/materiales/${material._id}/descargar`;

        await material.save();

        res.status(201).json({
            mensaje: 'Material creado correctamente',
            material
        });

    } catch (error) {
        if (req.file) {
            await fs.unlink(req.file.path).catch(() => { });
        }

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al crear material'
        });
    }
};


// LISTAR MATERIALES

export const listarMateriales = async (req, res) => {
    try {
        const {
            busqueda,
            categoria,
            tipoArchivo,
            pagina = 1,
            limite = 12,
            incluirInactivos,
            estado = 'todos',
            orden = 'recientes'
        } = req.query;

        // Determinar si el usuario puede consultar materiales desactivados.
        const esAdmin = req.user?.rol === 'admin';

        const puedeVerInactivos =
            esAdmin && incluirInactivos === 'true';

        const filtro = puedeVerInactivos
            ? {}
            : { activo: true };

        // Filtro por estado: solamente disponible para administradores.
        if (esAdmin) {
            if (estado === 'activo') {
                filtro.activo = true;
            } else if (estado === 'inactivo') {
                filtro.activo = false;
            }
        }

        // Filtro por categoría.
        if (categoria) {
            filtro.categoria = categoria;
        }

        // Filtro por tipo de archivo.
        if (tipoArchivo) {
            filtro.tipoArchivo = tipoArchivo;
        }

        // Búsqueda por título o descripción.
        if (busqueda) {
            const regex = new RegExp(
                busqueda.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
                'i'
            );

            filtro.$or = [
                { titulo: regex },
                { descripcion: regex }
            ];
        }

        // Validar paginación.
        const page = Math.max(1, Number(pagina) || 1);
        const limit = Math.min(
            100,
            Math.max(1, Number(limite) || 12)
        );

        // Ordenamientos permitidos.
        const ordenamientos = {
            recientes: { fechaSubida: -1, _id: -1 },
            antiguos: { fechaSubida: 1, _id: 1 },
            az: { titulo: 1, _id: 1 },
            za: { titulo: -1, _id: -1 }
        };

        const sort = ordenamientos[orden] || ordenamientos.recientes;

        // Consultar materiales y cantidad total.
        // Las categorías deben incluir todos los materiales que el usuario
        // tiene permitido consultar, independientemente de la página actual.
        const filtroCategorias = puedeVerInactivos
            ? {}
            : { activo: true };

        const [materiales, total, categorias] = await Promise.all([
            Material.find(filtro)
                .populate('subidoPor', 'nombre apellido')
                .sort(sort)
                .skip((page - 1) * limit)
                .limit(limit),

            Material.countDocuments(filtro),

            Material.distinct('categoria', filtroCategorias)
        ]);

        const totalPaginas = Math.ceil(total / limit);

        res.status(200).json({
            total,
            pagina: page,
            limite: limit,
            totalPaginas,
            categorias,
            materiales
        });

    } catch (error) {
        console.error('Error al listar materiales:', error);

        res.status(500).json({
            mensaje: 'Error al listar materiales'
        });
    }
};



// OBTENER MATERIAL POR ID
export const obtenerMaterial = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: 'ID inválido'
            });
        }

        const material = await Material.findOne({
            _id: id,
            activo: true
        }).populate('subidoPor', 'nombre apellido');

        if (!material) {
            return res.status(404).json({
                mensaje: 'Material no encontrado'
            });
        }

        res.status(200).json(material);

    } catch (error) {
        res.status(500).json({
            mensaje: 'Error al obtener material'
        });
    }
};


// DESCARGAR ARCHIVO
export const descargarMaterial = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: 'ID inválido'
            });
        }

        const material = await Material.findOne({
            _id: id,
            activo: true
        });

        if (!material) {
            return res.status(404).json({
                mensaje: 'Material no encontrado'
            });
        }

        const ruta = path.resolve(
            process.cwd(),
            'uploads',
            'materiales',
            path.basename(material.ubicacionArchivo)
        );

        return res.download(ruta, (error) => {
            if (error && !res.headersSent) {
                res.status(404).json({
                    mensaje: 'El archivo no está disponible'
                });
            }
        });

    } catch (error) {
        res.status(500).json({
            mensaje: 'Error al descargar material'
        });
    }
};


export const editarMaterial = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: 'ID inválido'
            });
        }

        const material = await Material.findById(id);

        if (!material) {
            return res.status(404).json({
                mensaje: 'Material no encontrado'
            });
        }

        const camposPermitidos = [
            'titulo',
            'descripcion',
            'categoria'
        ];

        for (const campo of camposPermitidos) {
            if (req.body[campo] !== undefined) {
                material[campo] = req.body[campo];
            }
        }

        let archivoAnterior;

        if (req.file) {
            archivoAnterior = material.ubicacionArchivo;

            material.ubicacionArchivo = req.file.filename;
            material.tipoArchivo = obtenerTipoArchivo(req.file.mimetype);
            material.archivoUrl = `/api/materiales/${material._id}/descargar`;
        }

        await material.save();

        if (archivoAnterior) {
            await fs.unlink(
                path.join(
                    process.cwd(),
                    'uploads',
                    'materiales',
                    path.basename(archivoAnterior)
                )
            ).catch(() => { });
        }

        res.status(200).json({
            mensaje: 'Material actualizado correctamente',
            material
        });

    } catch (error) {
        if (req.file) {
            await fs.unlink(req.file.path).catch(() => { });
        }

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al editar material'
        });
    }
};


export const cambiarEstadoMaterial = async (req, res) => {
    try {
        const { id } = req.params;
        const { activo } = req.body;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: 'ID inválido'
            });
        }

        if (typeof activo !== 'boolean') {
            return res.status(400).json({
                mensaje: 'El campo activo debe ser true o false'
            });
        }

        const material = await Material.findByIdAndUpdate(
            id,
            { activo },
            {
                new: true,
                runValidators: true
            }
        );

        if (!material) {
            return res.status(404).json({
                mensaje: 'Material no encontrado'
            });
        }
        console.log(activo)

        res.status(200).json({


            mensaje: activo
                ? 'Material activado correctamente'
                : 'Material desactivado correctamente',
            material
        });

    } catch (error) {
        res.status(500).json({
            mensaje: 'Error al cambiar estado'
        });
    }
};


export const eliminarMaterial = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                mensaje: 'ID inválido'
            });
        }

        const material = await Material.findById(id);

        if (!material) {
            return res.status(404).json({
                mensaje: 'Material no encontrado'
            });
        }

        await fs.unlink(
            path.join(
                process.cwd(),
                'uploads',
                'materiales',
                path.basename(material.ubicacionArchivo)
            )
        ).catch(() => { });

        await Material.findByIdAndDelete(id);

        res.status(200).json({
            mensaje: 'Material eliminado correctamente'
        });

    } catch (error) {
        res.status(500).json({
            mensaje: 'Error al eliminar material'
        });
    }
};
