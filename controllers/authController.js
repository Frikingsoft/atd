
import Usuario from '../models/Usuario.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Generar token JWT
const generarToken = (usuario) => {
    return jwt.sign(
        {
            id: usuario._id,
            rol: usuario.rol
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || '1d'
        }
    );
};

// REGISTRO
export const register = async (req, res) => {
    try {
        const {
            nombre,
            apellido,
            email,
            password,
            cedula,
            institucion,
            departamento
        } = req.body;

        if (!nombre || !apellido || !email || !password || !cedula) {
            return res.status(400).json({
                mensaje: 'Todos los campos obligatorios deben completarse'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                mensaje: 'La contraseña debe tener al menos 8 caracteres'
            });
        }

        const existeUsuario = await Usuario.findOne({
            $or: [
                { email: email.toLowerCase().trim() },
                { cedula: cedula.trim() }
            ]
        });

        if (existeUsuario) {
            return res.status(409).json({
                mensaje: 'El email o la cédula ya están registrados'
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const usuario = await Usuario.create({
            nombre,
            apellido,
            email: email.toLowerCase().trim(),
            password: passwordHash,
            cedula: cedula.trim(),
            institucion,
            departamento,
            rol: 'estudiante',
            estado: 'pendiente'
        });

        res.status(201).json({
            mensaje: 'Usuario registrado correctamente',
            usuario: {
                id: usuario._id,
                nombre: usuario.nombre,
                apellido: usuario.apellido,
                email: usuario.email,
                rol: usuario.rol,
                estado: usuario.estado
            }
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al registrar usuario'
        });
    }
};

// LOGIN
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                mensaje: 'Email y contraseña son obligatorios'
            });
        }

        const usuario = await Usuario.findOne({
            email: email.toLowerCase().trim()
        }).select('+password');

        if (!usuario) {
            return res.status(401).json({
                mensaje: 'Credenciales incorrectas'
            });
        }

        const passwordValida = await bcrypt.compare(
            password,
            usuario.password
        );

        if (!passwordValida) {
            return res.status(401).json({
                mensaje: 'Credenciales incorrectas'
            });
        }

        if (usuario.estado !== 'activo') {
            return res.status(403).json({
                mensaje: 'Tu cuenta todavía no está habilitada'
            });
        }

        const token = generarToken(usuario);

        res.status(200).json({
            mensaje: 'Inicio de sesión exitoso',
            token,
            usuario: {
                id: usuario._id,
                nombre: usuario.nombre,
                apellido: usuario.apellido,
                email: usuario.email,
                rol: usuario.rol
            }
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al iniciar sesión'
        });
    }
};

// PERFIL DEL USUARIO AUTENTICADO
export const profile = async (req, res) => {
    try {
        res.status(200).json({
            usuario: req.user
        });
    } catch (error) {
        res.status(500).json({
            mensaje: 'Error al obtener el perfil'
        });
    }
};
