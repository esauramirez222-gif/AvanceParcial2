import { type Response } from 'express';
import { type CustomRequest } from '../middlewares/validate-jwt.middleware.ts';
import mongoose from 'mongoose';
import { PedidoModel } from '../models/pedido.model.ts';
import { ProductoModel } from '../models/producto.model.ts';
import { UsuarioModel } from '../models/usuario.model.ts';

// Las mismas reglas que muestra el carrito en el front
const ENVIO_GRATIS_DESDE = 999;
const COSTO_ENVIO = 99;
const ESTADOS = ['pendiente', 'enviado', 'entregado'];

type UsuarioPoblado = { _id: mongoose.Types.ObjectId; nombre: string; apellidos: string } | null;

// populate() reemplaza el _id del usuario por sus datos; aquí se regresa el _id
// y se agrega "nombreUsuario" para que el front pueda mostrar quién hizo el pedido
const conNombreUsuario = (pedido: any) => {
    const usuario = pedido.usuario as UsuarioPoblado;
    return {
        ...pedido,
        usuario: usuario?._id ?? null,
        nombreUsuario: usuario ? `${usuario.nombre} ${usuario.apellidos}` : 'Usuario eliminado'
    };
};

// GET /api/pedidos   (requiere token)
// El cliente solo recibe SUS pedidos (se toma su uid del token).
// El administrador recibe todos, o los de un cliente con el query param ?usuario=<_id>
export const getPedidos = async (req: CustomRequest, res: Response) => {

    const { usuario } = req.query;

    let query = {};

    if (req.role != 'administrador') {
        query = { usuario: req.uid };
    } else if (typeof usuario === 'string' && mongoose.isValidObjectId(usuario)) {
        query = { usuario };
    }

    try {
        const pedidos = await PedidoModel.find(query)
            .populate('usuario', 'nombre apellidos')
            .sort({ fecha: -1 })
            .lean();
        res.status(200).json(pedidos.map(conNombreUsuario));
    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al obtener los pedidos'
        });
    }
};

// GET /api/pedidos/:id
export const getPedidoById = async (req: CustomRequest, res: Response) => {

    const { id } = req.params;

    try {
        const pedido = await PedidoModel.findById(id).populate('usuario', 'nombre apellidos').lean();

        if (!pedido) {
            return res.status(404).json({
                ok: false,
                msg: 'Pedido no encontrado'
            });
        }

        const datos = conNombreUsuario(pedido);

        // Un cliente no puede ver pedidos de otros clientes
        if (req.role != 'administrador' && String(datos.usuario) != req.uid) {
            return res.status(403).json({
                ok: false,
                msg: 'No tienes permiso para ver este pedido'
            });
        }

        res.status(200).json(datos);

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al obtener el pedido'
        });
    }
};

// POST /api/pedidos   (requiere token de cliente; finalizar compra, el pago se simula)
// Request body: { "productos": [{ "producto": "<_id>", "cantidad": 2 }] }
// El cliente se toma del token (no del body) y los precios y subtotales se calculan aquí
// con los datos de MongoDB (no se confía en el front)
export const createPedido = async (req: CustomRequest, res: Response) => {

    const usuario = req.uid;
    const { productos } = req.body ?? {};

    if (!Array.isArray(productos) || productos.length === 0) {
        return res.status(400).json({
            ok: false,
            msg: 'Datos invalidos'
        });
    }

    try {
        const cliente = await UsuarioModel.findById(usuario);

        if (!cliente || cliente.rol !== 'cliente') {
            return res.status(400).json({
                ok: false,
                msg: 'Solo un cliente registrado puede hacer pedidos'
            });
        }

        const renglones = [];

        for (const item of productos) {
            const cantidad = Number(item?.cantidad);

            if (!mongoose.isValidObjectId(item?.producto) || !Number.isInteger(cantidad) || cantidad < 1) {
                return res.status(400).json({
                    ok: false,
                    msg: 'Datos invalidos'
                });
            }

            const producto = await ProductoModel.findById(item.producto);

            if (!producto || !producto.disponibilidad) {
                return res.status(400).json({
                    ok: false,
                    msg: 'Uno de los productos ya no está disponible'
                });
            }

            if (producto.stock < cantidad) {
                return res.status(400).json({
                    ok: false,
                    msg: `Solo quedan ${producto.stock} piezas de "${producto.nombre}"`
                });
            }

            renglones.push({ producto: producto._id, cantidad, subtotal: producto.precio * cantidad });
        }

        const subtotal = renglones.reduce((suma, r) => suma + r.subtotal, 0);
        const costoEnvio = subtotal >= ENVIO_GRATIS_DESDE ? 0 : COSTO_ENVIO;

        const nuevoPedido = new PedidoModel({
            usuario,
            productos: renglones,
            subtotal,
            costoEnvio,
            total: subtotal + costoEnvio,
            estado: 'pendiente'
        });

        await nuevoPedido.save();

        // Se descuenta del stock lo que se vendió ($inc con número negativo)
        for (const r of renglones) {
            await ProductoModel.updateOne({ _id: r.producto }, { $inc: { stock: -r.cantidad } });
        }

        res.status(201).json({
            ok: true,
            msg: 'Pedido creado con exito',
            data: nuevoPedido
        });

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al crear el pedido'
        });
    }
};

// PUT /api/pedidos/:id   (requiere token de administrador: actualiza el estado)
// Request body: { "estado": "pendiente" | "enviado" | "entregado" }
export const updatePedido = async (req: CustomRequest, res: Response) => {

    const { id } = req.params;

    const { estado } = req.body ?? {};

    if (!ESTADOS.includes(estado)) {
        return res.status(400).json({
            ok: false,
            msg: 'Estado invalido'
        });
    }

    try {
        const pedidoActualizado = await PedidoModel.findByIdAndUpdate(id, { estado }, { returnDocument: 'after' });

        if (!pedidoActualizado) {
            return res.status(404).json({
                ok: false,
                msg: 'Pedido no encontrado'
            });
        }

        res.status(200).json({
            ok: true,
            msg: 'Pedido actualizado con exito',
            data: pedidoActualizado
        });

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al actualizar el pedido'
        });
    }
};

// DELETE /api/pedidos/:id   (requiere token de administrador)
export const deletePedido = async (req: CustomRequest, res: Response) => {

    const { id } = req.params;

    try {
        const resultado = await PedidoModel.deleteOne({ _id: id });

        if (resultado.deletedCount > 0) {
            return res.status(200).json({
                ok: true,
                msg: 'Pedido eliminado con exito',
                data: id
            });
        }

        res.status(404).json({
            ok: false,
            msg: 'Pedido no encontrado'
        });

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al eliminar el pedido'
        });
    }
};
