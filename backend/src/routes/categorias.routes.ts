import { Router } from 'express';
import { getCategorias, getCategoriaById, createCategoria, updateCategoria, deleteCategoria } from '../controllers/categorias.controller.ts';
import { validateJWT } from '../middlewares/validate-jwt.middleware.ts';
import { validateAdminRole } from '../middlewares/validate-admin-role.middleware.ts';
import { validateId } from '../middlewares/validate-id.middleware.ts';

const router = Router();

// Todas estas rutas se concatenan a /api/categorias (definido en apiPaths de la clase Server)
router.get('/', getCategorias);                                                          // GET    /api/categorias
router.get('/:id', [validateId], getCategoriaById);                                      // GET    /api/categorias/:id
router.post('/', [validateJWT, validateAdminRole], createCategoria);                     // POST   /api/categorias      (solo admin)
router.put('/:id', [validateJWT, validateAdminRole, validateId], updateCategoria);       // PUT    /api/categorias/:id  (solo admin)
router.delete('/:id', [validateJWT, validateAdminRole, validateId], deleteCategoria);    // DELETE /api/categorias/:id  (solo admin)

export default router;
