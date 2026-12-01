import { Router } from 'express';
import { getProductos, getProductoById, createProducto, updateProducto, deleteProducto } from '../controllers/productos.controller.ts';
import { validateJWT } from '../middlewares/validate-jwt.middleware.ts';
import { validateAdminRole } from '../middlewares/validate-admin-role.middleware.ts';
import { validateId } from '../middlewares/validate-id.middleware.ts';

const router = Router();

// Todas estas rutas se concatenan a /api/productos (definido en apiPaths de la clase Server)
router.get('/', getProductos);                                                          // GET    /api/productos       (query params: ?categoria= &searchTerm=)
router.get('/:id', [validateId], getProductoById);                                      // GET    /api/productos/:id
router.post('/', [validateJWT, validateAdminRole], createProducto);                     // POST   /api/productos       (solo admin)
router.put('/:id', [validateJWT, validateAdminRole, validateId], updateProducto);       // PUT    /api/productos/:id   (solo admin)
router.delete('/:id', [validateJWT, validateAdminRole, validateId], deleteProducto);    // DELETE /api/productos/:id   (solo admin)

export default router;
