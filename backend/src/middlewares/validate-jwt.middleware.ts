import { type Request, type Response, type NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Petición con datos extra: el uid y el rol del usuario dueño del token
export interface CustomRequest extends Request {
    uid?: string;
    role?: string;
}

// Middleware: se ejecuta antes de la acción de la ruta y revisa que venga un token válido
// El token se espera en el encabezado  Authorization: Bearer <token>
export const validateJWT = (req: CustomRequest, res: Response, next: NextFunction) => {

    const authHeader = req.header('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            ok: false,
            msg: 'No hay token en la petición o formato incorrecto'
        });
    }

    try {
        const token = authHeader.split(' ')[1];

        const secret = process.env.JWT_SECRET;
        if (!secret) throw new Error('No existe un JWT_SECRET configurado');

        const payload = jwt.verify(token!, secret) as { uid: string, role: string };

        req.uid = payload.uid;
        req.role = payload.role;

        // Pasó la validación: continúa con la acción de la ruta
        next();

    } catch (error) {
        res.status(401).json({
            ok: false,
            msg: 'Token no válido o expirado'
        });
    }

};
