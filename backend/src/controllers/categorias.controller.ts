import { type Request, type Response } from 'express';
import { CategoriaModel } from '../models/categoria.model.ts';
import { ProductoModel } from '../models/producto.model.ts';

// Busca otra categoría con el mismo nombre (sin importar mayúsculas)
const nombreRepetido = (nombre: string, exceptoId?: string) => {
    const filtro: Record<string, unknown> = {
        nombre: { $regex: `^${nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' }
    };
    if (exceptoId) filtro._id = { $ne: exceptoId };
    return CategoriaModel.exists(filtro);
};

// GET /api/categorias
export const getCategorias = async (req: Request, res: Response) => {

    try {
        const categorias = await CategoriaModel.find().sort({ nombre: 1 });
        res.status(200).json(categorias);
    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al obtener las categorías'
        });
    }
};

// GET /api/categorias/:id
export const getCategoriaById = async (req: Request, res: Response) => {

    const { id } = req.params;

    try {
        const categoria = await CategoriaModel.findById(id);

        if (!categoria) {
            return res.status(404).json({
                ok: false,
                msg: 'Categoría no encontrada'
            });
        }

        res.status(200).json(categoria);

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al obtener la categoría'
        });
    }
};

// POST /api/categorias
// Request body: { "nombre", "descripcion" }
export const createCategoria = async (req: Request, res: Response) => {

    const { nombre, descripcion } = req.body ?? {};

    if (!nombre || String(nombre).trim() === '') {
        return res.status(400).json({
            ok: false,
            msg: 'Datos invalidos'
        });
    }

    try {
        if (await nombreRepetido(String(nombre).trim())) {
            return res.status(409).json({
                ok: false,
                msg: 'Ya existe una categoría con ese nombre'
            });
        }

        const nuevaCategoria = new CategoriaModel({
            nombre: String(nombre).trim(),
            descripcion: descripcion ?? ''
        });

        await nuevaCategoria.save();

        res.status(201).json({
            ok: true,
            msg: 'Categoría creada con exito',
            data: nuevaCategoria
        });

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al crear la categoría'
        });
    }
};

// PUT /api/categorias/:id
// Request body: { "nombre", "descripcion" }
export const updateCategoria = async (req: Request, res: Response) => {

    const { id } = req.params;

    const { nombre, descripcion } = req.body ?? {};

    if (!nombre || String(nombre).trim() === '') {
        return res.status(400).json({
            ok: false,
            msg: 'Datos invalidos'
        });
    }

    try {
        if (await nombreRepetido(String(nombre).trim(), String(id))) {
            return res.status(409).json({
                ok: false,
                msg: 'Ya existe una categoría con ese nombre'
            });
        }

        const categoriaActualizada = await CategoriaModel.findByIdAndUpdate(id, {
            nombre: String(nombre).trim(),
            descripcion: descripcion ?? ''
        }, { returnDocument: 'after' });

        if (!categoriaActualizada) {
            return res.status(404).json({
                ok: false,
                msg: 'Categoría no encontrada'
            });
        }

        res.status(200).json({
            ok: true,
            msg: 'Categoría actualizada con exito',
            data: categoriaActualizada
        });

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al actualizar la categoría'
        });
    }
};

// DELETE /api/categorias/:id
// No se permite eliminar una categoría que todavía tiene productos
export const deleteCategoria = async (req: Request, res: Response) => {

    const { id } = req.params;

    try {
        const productos = await ProductoModel.countDocuments({ categoria: id });

        if (productos > 0) {
            return res.status(400).json({
                ok: false,
                msg: 'No puedes eliminar una categoría que todavía tiene productos'
            });
        }

        const resultado = await CategoriaModel.deleteOne({ _id: id });

        if (resultado.deletedCount > 0) {
            return res.status(200).json({
                ok: true,
                msg: 'Categoría eliminada con exito',
                data: id
            });
        }

        res.status(404).json({
            ok: false,
            msg: 'Categoría no encontrada'
        });

    } catch (error) {
        res.status(500).json({
            ok: false,
            msg: 'Error al eliminar la categoría'
        });
    }
};
