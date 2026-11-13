import { Router } from 'express';
import { getCategorias, getCategoriaById, createCategoria, updateCategoria, deleteCategoria } from '../controllers/categorias.controller.ts';
import { validarId } from '../middlewares/validar-id.ts';

const router = Router();

// Todas estas rutas se concatenan a /api/categorias (definido en apiPaths de la clase Server)
router.get('/', getCategorias);                        // GET    /api/categorias
router.get('/:id', validarId, getCategoriaById);      // GET    /api/categorias/:id
router.post('/', createCategoria);                    // POST   /api/categorias
router.put('/:id', validarId, updateCategoria);       // PUT    /api/categorias/:id
router.delete('/:id', validarId, deleteCategoria);    // DELETE /api/categorias/:id

export default router;
