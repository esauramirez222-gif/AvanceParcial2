import { Router } from 'express';
import { getPedidos, getPedidoById, createPedido, updatePedido, deletePedido } from '../controllers/pedidos.controller.ts';
import { validarId } from '../middlewares/validar-id.ts';

const router = Router();

// Todas estas rutas se concatenan a /api/pedidos (definido en apiPaths de la clase Server)
router.get('/', getPedidos);                        // GET    /api/pedidos     (query param: ?usuario=)
router.get('/:id', validarId, getPedidoById);      // GET    /api/pedidos/:id
router.post('/', createPedido);                    // POST   /api/pedidos
router.put('/:id', validarId, updatePedido);       // PUT    /api/pedidos/:id
router.delete('/:id', validarId, deletePedido);    // DELETE /api/pedidos/:id

export default router;
