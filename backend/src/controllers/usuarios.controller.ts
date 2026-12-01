import { type Response } from 'express';
import bcrypt from 'bcryptjs';
import { UsuarioModel } from '../models/usuario.model.ts';
import { ResenaModel } from '../models/resena.model.ts';
import { type CustomRequest } from '../middlewares/validate-jwt.middleware.ts';

// El registro (crear usuario) y el login están en auth.controller.ts (rutas /api/auth)

// GET /api/usuarios   (solo administrador)
// Query param opcional: /api/usuarios?rol=cliente
export const getUsuarios = async (req: CustomRequest, res: Response) => {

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

// GET /api/usuarios/:id   (requiere token: el administrador o el propio usuario)
export const getUsuarioById = async (req: CustomRequest, res: Response) => {

    const { id } = req.params;

    // Un cliente solo puede consultar su propia cuenta (su uid viene en el token)
    if (req.role != 'administrador' && req.uid != id) {
        return res.status(403).json({
            ok: false,
            msg: 'Permisos invalidos'
        });
    }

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

// PUT /api/usuarios/:id   (requiere token: configuración de cuenta del propio usuario o el administrador)
// Request body: { "nombre", "apellidos", "correo", "direccion": {...}, "contrasena"? }
// La contraseña es opcional: solo se cambia si viene en el body
export const updateUsuario = async (req: CustomRequest, res: Response) => {

    const { id } = req.params;

    if (req.role != 'administrador' && req.uid != id) {
        return res.status(403).json({
            ok: false,
            msg: 'Permisos invalidos'
        });
    }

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
                msg: 'El correo ya está en uso'
            });
        }

        const cambios: Record<string, unknown> = {
            nombre: String(nombre).trim(),
            apellidos: String(apellidos).trim(),
            correo: correoNormalizado
        };

        if (direccion) cambios.direccion = direccion;

        // Si cambia la contraseña también se guarda cifrada
        if (contrasena) {
            const salt = await bcrypt.genSalt(10);
            cambios.contrasena = await bcrypt.hash(contrasena, salt);
        }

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

// DELETE /api/usuarios/:id   (solo administrador)
// También se eliminan sus reseñas; sus pedidos se conservan como historial de ventas
export const deleteUsuario = async (req: CustomRequest, res: Response) => {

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
