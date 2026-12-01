import { type NextFunction, type Request, type Response } from 'express';
import mongoose from 'mongoose';

// Middleware: revisa que el parámetro de segmento :id tenga formato de _id de MongoDB.
// Si no lo tiene responde 400 y el controlador ya no se ejecuta; si sí, next() pasa al controlador.
export const validateId = (req: Request, res: Response, next: NextFunction) => {

    const id = String(req.params.id);

    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({
            ok: false,
            msg: 'El id no es valido'
        });
    }

    next();
};
