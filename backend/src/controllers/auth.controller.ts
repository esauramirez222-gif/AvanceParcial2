import { type Request, type Response } from 'express';
import { UsuarioModel } from '../models/usuario.model.ts';
import { generateJWT } from '../helpers/jwt.helper.ts';
import bcrypt from 'bcryptjs';

// POST /api/auth/login
// Request body: { "correo": "...", "contrasena": "..." }
export const login = async (req: Request, res: Response) => {

    const { correo, contrasena } = req.body ?? {};

    try {
        const usuario = await UsuarioModel.findOne({ correo: String(correo ?? '').trim().toLowerCase() });

        if (!usuario) {
            return res.status(401).json({
                ok: false,
                msg: 'Datos invalidos'
            });
        }

        //Valida la contraseña: compara la que llega contra la cifrada en la base de datos
        const isValidPassword = await bcrypt.compare(contrasena ?? '', usuario.contrasena ?? '');

        if (!isValidPassword) {
            return res.status(401).json({
                ok: false,
                msg: 'Datos invalidos'
            });
        }

        //Generar el token (lleva el uid y el rol del usuario)
        const token = await generateJWT(usuario.id.toString(), usuario.rol);

        // Además del token se regresan los datos del usuario (sin contraseña) para mostrarlos en el front
        res.status(200).json({
            ok: true,
            token,
            usuario
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            ok: false,
            msg: 'Error interno en el servidor'
        });
    }

};

// POST /api/auth/register
// Request body: { "nombre", "apellidos", "correo", "contrasena" }
// Crea un usuario nuevo con la contraseña cifrada; el rol se queda en cliente por defecto.
export const register = async (req: Request, res: Response) => {

    const { nombre, apellidos, correo, contrasena } = req.body ?? {};

    if (!nombre || !apellidos || !correo || !contrasena) {
        return res.status(400).json({
            ok: false,
            msg: 'Nombre, apellidos, correo y contraseña son obligatorios'
        });
    }

    if (String(contrasena).length < 8) {
        return res.status(400).json({
            ok: false,
            msg: 'La contraseña debe tener 8 caracteres o más'
        });
    }

    try {
        const userExist = await UsuarioModel.findOne({ correo: String(correo).trim().toLowerCase() });

        if (userExist) {
            // 409 Conflict: el correo ya existe
            return res.status(409).json({
                ok: false,
                msg: 'El correo ya está en uso'
            });
        }

        // Cifrado de un solo sentido: no se puede "descifrar", solo comparar con bcrypt.compare
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(contrasena, salt);

        const newUser = new UsuarioModel({
            nombre: String(nombre).trim(),
            apellidos: String(apellidos).trim(),
            correo,
            contrasena: hashedPassword
        });

        await newUser.save();

        res.status(201).json({
            ok: true,
            msg: 'Usuario creado con éxito'
        });

    }
    catch (error) {
        console.error(error);
        res.status(500).json({
            ok: false,
            msg: 'Error interno en el servidor'
        });
    }

};
