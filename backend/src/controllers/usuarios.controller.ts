import { type Request, type Response } from 'express';
import { UsuarioModel } from '../models/usuario.model.ts';
import { ResenaModel } from '../models/resena.model.ts';

// GET /api/usuarios
// Query param opcional: /api/usuarios?rol=cliente
export const getUsuarios = async (req: Request, res: Response) => {

    const { rol } = req.query;

    let query = {};

    if (typeof rol === 'string' && rol.trim() !== '') {
        query = { rol };
    }

    try {
        const usuarios = await UsuarioModel.find(query).sort({ fechaRegistro: -1 });
        res.status(200).json(usuarios);
    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al obtener los usuarios'
        });
    }
};

// GET /api/usuarios/:id
export const getUsuarioById = async (req: Request, res: Response) => {

    const { id } = req.params;

    try {
        const usuario = await UsuarioModel.findById(id);

        if (!usuario) {
            return res.status(404).json({
                ok: false,
                msg: 'Usuario no encontrado'
            });
        }

        res.status(200).json(usuario);

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al obtener el usuario'
        });
    }
};

// POST /api/usuarios   (registro desde el sitio: siempre se crea como cliente)
// Request body: { "nombre", "apellidos", "correo", "contrasena" }
export const createUsuario = async (req: Request, res: Response) => {

    const { nombre, apellidos, correo, contrasena } = req.body ?? {};

    if (!nombre || !apellidos || !correo || !contrasena) {
        return res.status(400).json({
            ok: false,
            msg: 'Datos invalidos'
        });
    }

    if (String(contrasena).length < 8) {
        return res.status(400).json({
            ok: false,
            msg: 'La contraseña debe tener 8 caracteres o más'
        });
    }

    try {
        const existe = await UsuarioModel.findOne({ correo: String(correo).trim().toLowerCase() });

        if (existe) {
            // 409 Conflict: el recurso ya existe
            return res.status(409).json({
                ok: false,
                msg: 'El correo ya está registrado'
            });
        }

        const nuevoUsuario = new UsuarioModel({
            nombre: String(nombre).trim(),
            apellidos: String(apellidos).trim(),
            correo,
            contrasena,
            rol: 'cliente'
        });

        await nuevoUsuario.save();

        res.status(201).json({
            ok: true,
            msg: 'Usuario creado con exito',
            data: nuevoUsuario
        });

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al crear el usuario'
        });
    }
};

// POST /api/usuarios/login
// Request body: { "correo", "contrasena" }
// Por ahora solo valida las credenciales y regresa el usuario; en la entrega 3 regresará un JWT
export const login = async (req: Request, res: Response) => {

    const { correo, contrasena } = req.body ?? {};

    if (!correo || !contrasena) {
        return res.status(400).json({
            ok: false,
            msg: 'Datos invalidos'
        });
    }

    try {
        const usuario = await UsuarioModel.findOne({ correo: String(correo).trim().toLowerCase() });

        if (!usuario || usuario.contrasena !== contrasena) {
            // 401: credenciales incorrectas (no se dice cuál de los dos falló)
            return res.status(401).json({
                ok: false,
                msg: 'Correo o contraseña incorrectos'
            });
        }

        res.status(200).json({
            ok: true,
            msg: 'Sesión iniciada',
            data: usuario
        });

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al iniciar sesión'
        });
    }
};

// PUT /api/usuarios/:id   (configuración de cuenta)
// Request body: { "nombre", "apellidos", "correo", "direccion": {...}, "contrasena"? }
// La contraseña es opcional: solo se cambia si viene en el body
export const updateUsuario = async (req: Request, res: Response) => {

    const { id } = req.params;

    const { nombre, apellidos, correo, direccion, contrasena } = req.body ?? {};

    if (!nombre || !apellidos || !correo) {
        return res.status(400).json({
            ok: false,
            msg: 'Datos invalidos'
        });
    }

    if (contrasena && String(contrasena).length < 8) {
        return res.status(400).json({
            ok: false,
            msg: 'La contraseña debe tener 8 caracteres o más'
        });
    }

    try {
        const correoNormalizado = String(correo).trim().toLowerCase();
        const existe = await UsuarioModel.findOne({ correo: correoNormalizado, _id: { $ne: id } });

        if (existe) {
            return res.status(409).json({
                ok: false,
                msg: 'El correo ya está registrado'
            });
        }

        const cambios = {
            nombre: String(nombre).trim(),
            apellidos: String(apellidos).trim(),
            correo: correoNormalizado,
            ...(direccion ? { direccion } : {}),
            ...(contrasena ? { contrasena } : {})
        };

        const usuarioActualizado = await UsuarioModel.findByIdAndUpdate(id, cambios, { returnDocument: 'after' });

        if (!usuarioActualizado) {
            return res.status(404).json({
                ok: false,
                msg: 'Usuario no encontrado'
            });
        }

        res.status(200).json({
            ok: true,
            msg: 'Usuario actualizado con exito',
            data: usuarioActualizado
        });

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al actualizar el usuario'
        });
    }
};

// DELETE /api/usuarios/:id
// También se eliminan sus reseñas; sus pedidos se conservan como historial de ventas
export const deleteUsuario = async (req: Request, res: Response) => {

    const { id } = req.params;

    try {
        const resultado = await UsuarioModel.deleteOne({ _id: id });

        if (resultado.deletedCount > 0) {
            await ResenaModel.deleteMany({ usuario: id });
            return res.status(200).json({
                ok: true,
                msg: 'Usuario eliminado con exito',
                data: id
            });
        }

        res.status(404).json({
            ok: false,
            msg: 'Usuario no encontrado'
        });

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al eliminar el usuario'
        });
    }
};
