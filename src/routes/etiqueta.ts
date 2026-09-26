import { Router, Request, Response, NextFunction } from 'express';
import * as EtiquetaController from '@/controllers/EtiquetaController.js';

const router = Router();

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const etiquetas = await EtiquetaController.listarEtiquetas();
    res.json(etiquetas);
  } catch (error) {
    next(error);
  }
});

export default router;
