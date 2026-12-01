import { Router } from 'express';
import { login, register } from '../controllers/auth.controller.ts';

const router = Router();

// Todas estas rutas se concatenan a /api/auth (definido en apiPaths de la clase Server)
router.post('/login', login);         // POST /api/auth/login      (request body: correo y contrasena)
router.post('/register', register);   // POST /api/auth/register   (request body: nombre, apellidos, correo y contrasena)

export default router;
