import { Router } from 'express';
import { getPedidos, getPedidoById, createPedido, updatePedido, deletePedido } from '../controllers/pedidos.controller.ts';
import { validateJWT } from '../middlewares/validate-jwt.middleware.ts';
import { validateAdminRole } from '../middlewares/validate-admin-role.middleware.ts';
import { validateClientRole } from '../middlewares/validate-client-role.middleware.ts';
import { validateId } from '../middlewares/validate-id.middleware.ts';

const router = Router();

// Todas estas rutas se concatenan a /api/pedidos (definido en apiPaths de la clase Server)
// Todas requieren token
router.get('/', [validateJWT], getPedidos);                                           // GET    /api/pedidos      (cliente: los suyos; admin: todos o ?usuario=)
router.get('/:id', [validateJWT, validateId], getPedidoById);                         // GET    /api/pedidos/:id  (cliente: solo si es suyo)
router.post('/', [validateJWT, validateClientRole], createPedido);                    // POST   /api/pedidos      (solo cliente)
router.put('/:id', [validateJWT, validateAdminRole, validateId], updatePedido);       // PUT    /api/pedidos/:id  (solo admin: cambia el estado)
router.delete('/:id', [validateJWT, validateAdminRole, validateId], deletePedido);    // DELETE /api/pedidos/:id  (solo admin)

export default router;
