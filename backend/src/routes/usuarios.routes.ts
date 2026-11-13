import { Router } from 'express';
import { getUsuarios, getUsuarioById, createUsuario, updateUsuario, deleteUsuario, login } from '../controllers/usuarios.controller.ts';
import { validarId } from '../middlewares/validar-id.ts';

const router = Router();

// Todas estas rutas se concatenan a /api/usuarios (definido en apiPaths de la clase Server)
router.get('/', getUsuarios);                      // GET    /api/usuarios          (query param: ?rol=)
router.get('/:id', validarId, getUsuarioById);     // GET    /api/usuarios/:id
router.post('/', createUsuario);                   // POST   /api/usuarios          (registro)
router.post('/login', login);                      // POST   /api/usuarios/login    (inicio de sesión)
router.put('/:id', validarId, updateUsuario);      // PUT    /api/usuarios/:id      (configuración de cuenta)
router.delete('/:id', validarId, deleteUsuario);   // DELETE /api/usuarios/:id

export default router;
