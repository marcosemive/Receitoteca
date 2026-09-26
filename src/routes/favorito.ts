import { Router, Request, Response, NextFunction } from 'express';
import * as FavoritoController from '@/controllers/FavoritoController.js';
import { autenticar } from '@/middlewares/auth.js';
import { validate } from '@/middlewares/validate.js';
import { receitaIdParamSchema } from '@/schemas/favorito.schema.js';

const router = Router();

// Get user favoritos
router.get('/', autenticar('ENTUSIASTA'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const receitas = await FavoritoController.listarFavoritos(req.usuario!.id);
    res.json(receitas);
  } catch (error) {
    next(error);
  }
});

// Add favorito
router.post(
  '/:receita_id',
  autenticar('ENTUSIASTA'),
  validate({ params: receitaIdParamSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { receita_id } = req.params as unknown as { receita_id: number };
      const favorito = await FavoritoController.adicionarFavorito(req.usuario!.id, receita_id);
      res.status(201).json(favorito);
    } catch (error) {
      next(error);
    }
  }
);

// Remove favorito
router.delete(
  '/:receita_id',
  autenticar('ENTUSIASTA'),
  validate({ params: receitaIdParamSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { receita_id } = req.params as unknown as { receita_id: number };
      await FavoritoController.removerFavorito(req.usuario!.id, receita_id);
      res.sendStatus(204);
    } catch (error) {
      next(error);
    }
  }
);

export default router;