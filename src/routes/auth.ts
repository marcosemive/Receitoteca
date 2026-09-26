import { Router, Request, Response, NextFunction } from 'express';

import * as ChefController from '@/controllers/ChefController.js';

import * as UsuarioController from '@/controllers/UsuarioController.js';

import { validate } from '@/middlewares/validate.js';

import { cadastroSchema, loginSchema } from '@/schemas/usuario.schema.js';

const router = Router();

// Chef Routes

router.post(
  '/chef/cadastro',
  validate({ body: cadastroSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await ChefController.cadastroChef(req.body);

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/chef/login',
  validate({ body: loginSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, senha } = req.body;

      const result = await ChefController.loginChef(email, senha);

      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

// Usuario Routes

router.post(
  '/usuario/cadastro',
  validate({ body: cadastroSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await UsuarioController.cadastroUsuario(req.body);

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/usuario/login',
  validate({ body: loginSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, senha } = req.body;

      const result = await UsuarioController.loginUsuario(email, senha);

      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

export default router;

