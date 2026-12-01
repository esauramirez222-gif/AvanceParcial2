import { Router } from 'express';
import { getUsuarios, getUsuarioById, updateUsuario, deleteUsuario } from '../controllers/usuarios.controller.ts';
import { validateJWT } from '../middlewares/validate-jwt.middleware.ts';
import { validateAdminRole } from '../middlewares/validate-admin-role.middleware.ts';
import { validateId } from '../middlewares/validate-id.middleware.ts';

const router = Router();

// Todas estas rutas se concatenan a /api/usuarios (definido en apiPaths de la clase Server)
// El registro y el login están en /api/auth
router.get('/', [validateJWT, validateAdminRole], getUsuarios);                      // GET    /api/usuarios      (solo admin; query param: ?rol=)
router.get('/:id', [validateJWT, validateId], getUsuarioById);                       // GET    /api/usuarios/:id  (admin o el propio usuario)
router.put('/:id', [validateJWT, validateId], updateUsuario);                        // PUT    /api/usuarios/:id  (admin o el propio usuario)
router.delete('/:id', [validateJWT, validateAdminRole, validateId], deleteUsuario);  // DELETE /api/usuarios/:id  (solo admin)

export default router;
