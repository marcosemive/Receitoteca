import { Router, Request, Response, NextFunction } from 'express';
import * as UploadController from '@/controllers/UploadController.js';
import { autenticar } from '@/middlewares/auth.js';
import { upload } from '@/utils/upload.js';

const router = Router();

function enviarImagem(status: number) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await UploadController.salvarImagemUsuario(req.usuario!.id, req.file);
      res.status(status).json(result);
    } catch (error) {
      next(error);
    }
  };
}

router.get('/imagem', autenticar(), async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json(await UploadController.obterImagemUsuario(req.usuario!.id));
  } catch (error) {
    next(error);
  }
});

// autenticar() SEMPRE antes do upload.single(): sem token => 401 e o arquivo nem é processado
router.post('/imagem', autenticar(), upload.single('img'), enviarImagem(201));
router.put('/imagem', autenticar(), upload.single('img'), enviarImagem(200));

export default router;
