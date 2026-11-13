import { type Request, type Response } from 'express';
import mongoose from 'mongoose';
import { ProductoModel } from '../models/producto.model.ts';
import { CategoriaModel } from '../models/categoria.model.ts';
import { ResenaModel } from '../models/resena.model.ts';

// Revisa el body de POST y PUT; regresa un mensaje de error o null si todo está bien
const validarProducto = async (body: any): Promise<string | null> => {
    const { nombre, precio, stock, categoria } = body ?? {};

    if (!nombre || String(nombre).trim() === '') return 'El nombre es obligatorio';
    if (precio === undefined || isNaN(Number(precio)) || Number(precio) < 0) return 'El precio no es valido';
    if (stock === undefined || !Number.isInteger(Number(stock)) || Number(stock) < 0) return 'El stock no es valido';
    if (!categoria || !mongoose.isValidObjectId(categoria)) return 'La categoría no es valida';
    if (!(await CategoriaModel.exists({ _id: categoria }))) return 'La categoría no existe';

    return null;
};

const datosProducto = (body: any) => ({
    nombre: String(body.nombre).trim(),
    descripcion: body.descripcion ?? '',
    precio: Number(body.precio),
    imagen: body.imagen ?? '',
    stock: Number(body.stock),
    disponibilidad: body.disponibilidad !== false,
    categoria: body.categoria
});

// GET /api/productos
// Query params opcionales: ?categoria=<_id>  y  ?searchTerm=audifonos  (busca en nombre y descripción)
export const getProductos = async (req: Request, res: Response) => {

    const { categoria, searchTerm } = req.query;

    const query: Record<string, unknown> = {};

    if (typeof categoria === 'string' && mongoose.isValidObjectId(categoria)) {
        query.categoria = categoria;
    }

    if (typeof searchTerm === 'string' && searchTerm.trim() !== '') {
        query.$or = [
            { nombre: { $regex: searchTerm, $options: 'i' } },
            { descripcion: { $regex: searchTerm, $options: 'i' } }
        ];
    }

    try {
        const productos = await ProductoModel.find(query);
        res.status(200).json(productos);
    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al obtener los productos'
        });
    }
};

// GET /api/productos/:id
export const getProductoById = async (req: Request, res: Response) => {

    const { id } = req.params;

    try {
        const producto = await ProductoModel.findById(id);

        if (!producto) {
            return res.status(404).json({
                ok: false,
                msg: 'Producto no encontrado'
            });
        }

        res.status(200).json(producto);

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al obtener el producto'
        });
    }
};

// POST /api/productos
// Request body: { "nombre", "descripcion", "precio", "imagen", "stock", "disponibilidad", "categoria" }
export const createProducto = async (req: Request, res: Response) => {

    try {
        const error = await validarProducto(req.body);

        if (error) {
            return res.status(400).json({
                ok: false,
                msg: error
            });
        }

        const nuevoProducto = new ProductoModel(datosProducto(req.body));

        await nuevoProducto.save();

        res.status(201).json({
            ok: true,
            msg: 'Producto creado con exito',
            data: nuevoProducto
        });

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al crear el producto'
        });
    }
};

// PUT /api/productos/:id
// Request body: los mismos campos que en POST
export const updateProducto = async (req: Request, res: Response) => {

    const { id } = req.params;

    try {
        const error = await validarProducto(req.body);

        if (error) {
            return res.status(400).json({
                ok: false,
                msg: error
            });
        }

        const productoActualizado = await ProductoModel.findByIdAndUpdate(id, datosProducto(req.body), { returnDocument: 'after' });

        if (!productoActualizado) {
            return res.status(404).json({
                ok: false,
                msg: 'Producto no encontrado'
            });
        }

        res.status(200).json({
            ok: true,
            msg: 'Producto actualizado con exito',
            data: productoActualizado
        });

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al actualizar el producto'
        });
    }
};

// DELETE /api/productos/:id
// Al borrar un producto también se borran sus reseñas
export const deleteProducto = async (req: Request, res: Response) => {

    const { id } = req.params;

    try {
        const resultado = await ProductoModel.deleteOne({ _id: id });

        if (resultado.deletedCount > 0) {
            await ResenaModel.deleteMany({ producto: id });
            return res.status(200).json({
                ok: true,
                msg: 'Producto eliminado con exito',
                data: id
            });
        }

        res.status(404).json({
            ok: false,
            msg: 'Producto no encontrado'
        });

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al eliminar el producto'
        });
    }
};
