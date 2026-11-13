import { Router } from 'express';
import { getResenas, getResenaById, createResena, updateResena, deleteResena } from '../controllers/resenas.controller.ts';
import { validarId } from '../middlewares/validar-id.ts';

const router = Router();

// Todas estas rutas se concatenan a /api/resenas (definido en apiPaths de la clase Server)
router.get('/', getResenas);                        // GET    /api/resenas     (query params: ?producto= &usuario=)
router.get('/:id', validarId, getResenaById);      // GET    /api/resenas/:id
router.post('/', createResena);                    // POST   /api/resenas
router.put('/:id', validarId, updateResena);       // PUT    /api/resenas/:id
router.delete('/:id', validarId, deleteResena);    // DELETE /api/resenas/:id

export default router;
