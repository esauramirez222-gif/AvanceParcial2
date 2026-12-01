import { Router } from 'express';
import { getResenas, getResenaById, createResena, updateResena, deleteResena } from '../controllers/resenas.controller.ts';
import { validateJWT } from '../middlewares/validate-jwt.middleware.ts';
import { validateClientRole } from '../middlewares/validate-client-role.middleware.ts';
import { validateId } from '../middlewares/validate-id.middleware.ts';

const router = Router();

// Todas estas rutas se concatenan a /api/resenas (definido en apiPaths de la clase Server)
router.get('/', getResenas);                                              // GET    /api/resenas      (query params: ?producto= &usuario=)
router.get('/:id', [validateId], getResenaById);                          // GET    /api/resenas/:id
router.post('/', [validateJWT, validateClientRole], createResena);        // POST   /api/resenas      (solo cliente que compró)
router.put('/:id', [validateJWT, validateId], updateResena);              // PUT    /api/resenas/:id  (solo el autor)
router.delete('/:id', [validateJWT, validateId], deleteResena);           // DELETE /api/resenas/:id  (el autor o el admin)

export default router;
