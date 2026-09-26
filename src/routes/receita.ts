import { Router, Request, Response, NextFunction } from 'express';
import * as ReceitaController from '@/controllers/ReceitaController.js';
import { autenticar } from '@/middlewares/auth.js';
import { validate } from '@/middlewares/validate.js';
import {
  criarReceitaSchema,
  atualizarReceitaSchema,
  idParamSchema,
  listarReceitasQuerySchema,
  type ListarReceitasQueryInput,
} from '@/schemas/receita.schema.js';

const router = Router();

// List all receitas (com paginação e busca opcional via query string)
router.get('/', validate({ query: listarReceitasQuerySchema }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page, limit, busca } = res.locals.validatedQuery as ListarReceitasQueryInput;
    const receitas = await ReceitaController.listarReceitas({ page, limit, busca });
    res.json(receitas);
  } catch (error) {
    next(error);
  }
});

// Get receita by id
router.get('/:id', validate({ params: idParamSchema }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as unknown as { id: number };
    const receita = await ReceitaController.obterReceita(id);
    res.json(receita);
  } catch (error) {
    next(error);
  }
});

// Get receitas from logged chef
router.get('/chef/minhas', autenticar('CHEF'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const receitas = await ReceitaController.obterReceitasUsuario(req.usuario!.id)
    res.json(receitas);
  } catch (error) {
    next(error);
  }
});

// Create receita
router.post('/', autenticar('CHEF'), validate({ body: criarReceitaSchema }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const createdReceita = await ReceitaController.criarReceita({ ...req.body, usuario_id: req.usuario!.id });
    res.status(201).json(createdReceita);
  } catch (error) {
    next(error);
  }
});

// Update receita
router.put(
  '/:id',
  autenticar('CHEF'),
  validate({ params: idParamSchema, body: atualizarReceitaSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params as unknown as { id: number };
      const updatedReceita = await ReceitaController.atualizarReceita({ ...req.body, id, usuario_id: req.usuario!.id });
      res.json(updatedReceita);
    } catch (error) {
      next(error);
    }
  }
);

// Delete receita
router.delete('/:id', autenticar('CHEF'), validate({ params: idParamSchema }), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params as unknown as { id: number };
    await ReceitaController.deletarReceita(id, req.usuario!.id);
    res.sendStatus(204);
  } catch (error) {
    next(error);
  }
});

export default router;