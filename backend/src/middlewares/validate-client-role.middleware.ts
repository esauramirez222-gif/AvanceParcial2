import { type Response, type NextFunction } from 'express';
import { type CustomRequest } from './validate-jwt.middleware.ts';

// Middleware: solo deja pasar a usuarios con rol cliente (hacer pedidos y escribir reseñas).
// Debe ir DESPUÉS de validateJWT, que es el que coloca req.role a partir del token.
export const validateClientRole = (req: CustomRequest, res: Response, next: NextFunction) => {

    if (!req.role) {
        return res.status(403).json({
            ok: false,
            msg: 'Permisos invalidos'
        });
    }

    if (req.role != 'cliente') {
        return res.status(403).json({
            ok: false,
            msg: 'Permisos invalidos'
        });
    }

    next();

};
