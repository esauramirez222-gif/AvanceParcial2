import { Router } from 'express';
import { getProductos, getProductoById, createProducto, updateProducto, deleteProducto } from '../controllers/productos.controller.ts';
import { validarId } from '../middlewares/validar-id.ts';

const router = Router();

// Todas estas rutas se concatenan a /api/productos (definido en apiPaths de la clase Server)
router.get('/', getProductos);                    // GET    /api/productos   (query params: ?categoria= &searchTerm=)
router.get('/:id', validarId, getProductoById);      // GET    /api/productos/:id
router.post('/', createProducto);                    // POST   /api/productos
router.put('/:id', validarId, updateProducto);       // PUT    /api/productos/:id
router.delete('/:id', validarId, deleteProducto);    // DELETE /api/productos/:id

export default router;
