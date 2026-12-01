import { type Response } from 'express';
import { type CustomRequest } from '../middlewares/validate-jwt.middleware.ts';
import mongoose from 'mongoose';
import { ResenaModel } from '../models/resena.model.ts';
import { PedidoModel } from '../models/pedido.model.ts';

type UsuarioPoblado = { _id: mongoose.Types.ObjectId; nombre: string; apellidos: string } | null;

// Igual que en pedidos: se regresa el _id del usuario y se agrega "nombreUsuario" para mostrar el autor
const conNombreUsuario = (resena: any) => {
    const usuario = resena.usuario as UsuarioPoblado;
    return {
        ...resena,
        usuario: usuario?._id ?? null,
        nombreUsuario: usuario ? `${usuario.nombre} ${usuario.apellidos}` : 'Usuario eliminado'
    };
};

const calificacionValida = (calificacion: unknown) => {
    const n = Number(calificacion);
    return Number.isInteger(n) && n >= 1 && n <= 5;
};

// GET /api/resenas
// Query params opcionales: ?producto=<_id>  y  ?usuario=<_id>
export const getResenas = async (req: CustomRequest, res: Response) => {

    const { producto, usuario } = req.query;

    const query: Record<string, unknown> = {};

    if (typeof producto === 'string' && mongoose.isValidObjectId(producto)) query.producto = producto;
    if (typeof usuario === 'string' && mongoose.isValidObjectId(usuario)) query.usuario = usuario;

    try {
        const resenas = await ResenaModel.find(query)
            .populate('usuario', 'nombre apellidos')
            .sort({ fecha: -1 })
            .lean();
        res.status(200).json(resenas.map(conNombreUsuario));
    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al obtener las reseñas'
        });
    }
};

// GET /api/resenas/:id
export const getResenaById = async (req: CustomRequest, res: Response) => {

    const { id } = req.params;

    try {
        const resena = await ResenaModel.findById(id).populate('usuario', 'nombre apellidos').lean();

        if (!resena) {
            return res.status(404).json({
                ok: false,
                msg: 'Reseña no encontrada'
            });
        }

        res.status(200).json(conNombreUsuario(resena));

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al obtener la reseña'
        });
    }
};

// POST /api/resenas   (requiere token de cliente)
// Request body: { "producto": "<_id>", "calificacion": 1-5, "comentario" }
// El autor se toma del token. Solo se puede reseñar un producto que se compró, y una sola vez
export const createResena = async (req: CustomRequest, res: Response) => {

    const usuario = req.uid;
    const { producto, calificacion, comentario } = req.body ?? {};

    if (!mongoose.isValidObjectId(producto)
        || !calificacionValida(calificacion) || !comentario || String(comentario).trim() === '') {
        return res.status(400).json({
            ok: false,
            msg: 'Datos invalidos'
        });
    }

    try {
        const loCompro = await PedidoModel.exists({ usuario, 'productos.producto': producto });

        if (!loCompro) {
            return res.status(400).json({
                ok: false,
                msg: 'Solo puedes reseñar productos que hayas comprado'
            });
        }

        if (await ResenaModel.exists({ usuario, producto })) {
            return res.status(409).json({
                ok: false,
                msg: 'Ya escribiste una reseña de este producto'
            });
        }

        const nuevaResena = new ResenaModel({
            producto,
            usuario,
            calificacion: Number(calificacion),
            comentario: String(comentario).trim()
        });

        await nuevaResena.save();
        await nuevaResena.populate('usuario', 'nombre apellidos');

        res.status(201).json({
            ok: true,
            msg: 'Reseña creada con exito',
            data: conNombreUsuario(nuevaResena.toObject())
        });

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al crear la reseña'
        });
    }
};

// PUT /api/resenas/:id   (requiere token: solo el autor puede editar su reseña)
// Request body: { "calificacion": 1-5, "comentario" }
export const updateResena = async (req: CustomRequest, res: Response) => {

    const { id } = req.params;

    const { calificacion, comentario } = req.body ?? {};

    if (!calificacionValida(calificacion) || !comentario || String(comentario).trim() === '') {
        return res.status(400).json({
            ok: false,
            msg: 'Datos invalidos'
        });
    }

    try {
        const resena = await ResenaModel.findById(id);

        if (!resena) {
            return res.status(404).json({
                ok: false,
                msg: 'Reseña no encontrada'
            });
        }

        if (String(resena.usuario) != req.uid) {
            return res.status(403).json({
                ok: false,
                msg: 'Solo puedes editar tus propias reseñas'
            });
        }

        const resenaActualizada = await ResenaModel.findByIdAndUpdate(id, {
            calificacion: Number(calificacion),
            comentario: String(comentario).trim(),
            fecha: new Date()
        }, { returnDocument: 'after' }).populate('usuario', 'nombre apellidos').lean();

        if (!resenaActualizada) {
            return res.status(404).json({
                ok: false,
                msg: 'Reseña no encontrada'
            });
        }

        res.status(200).json({
            ok: true,
            msg: 'Reseña actualizada con exito',
            data: conNombreUsuario(resenaActualizada)
        });

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al actualizar la reseña'
        });
    }
};

// DELETE /api/resenas/:id   (requiere token: el autor la borra o el administrador la modera)
export const deleteResena = async (req: CustomRequest, res: Response) => {

    const { id } = req.params;

    try {
        const resena = await ResenaModel.findById(id);

        if (resena && req.role != 'administrador' && String(resena.usuario) != req.uid) {
            return res.status(403).json({
                ok: false,
                msg: 'Solo puedes eliminar tus propias reseñas'
            });
        }

        const resultado = await ResenaModel.deleteOne({ _id: id });

        if (resultado.deletedCount > 0) {
            return res.status(200).json({
                ok: true,
                msg: 'Reseña eliminada con exito',
                data: id
            });
        }

        res.status(404).json({
            ok: false,
            msg: 'Reseña no encontrada'
        });

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al eliminar la reseña'
        });
    }
};
