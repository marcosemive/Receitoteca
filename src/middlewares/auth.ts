import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { HttpError } from '@/errors/index.js';
import type { AuthPayload, UsuarioRole } from '@/types/Auth.js';

function obterJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET não está configurado');
  return secret;
}

export function gerarToken(payload: AuthPayload): string {
  return jwt.sign(payload, obterJwtSecret(), { expiresIn: '1d' });
}

export function autenticar(role?: UsuarioRole) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const authorization = req.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      next(new HttpError('Token de autenticação ausente', 401));
      return;
    }

    try {
      const payload = jwt.verify(authorization.slice(7), obterJwtSecret());
      if (typeof payload === 'string') throw new Error('Token inválido');

      const usuario = payload as AuthPayload;
      if (typeof usuario.id !== 'number' || !usuario.nome || !['CHEF', 'ENTUSIASTA'].includes(usuario.role)) {
        throw new Error('Token inválido');
      }
      if (role && usuario.role !== role) {
        next(new HttpError('Acesso não autorizado para este tipo de usuário', 403));
        return;
      }

      req.usuario = usuario;
      next();
    } catch {
      next(new HttpError('Token inválido ou expirado', 401));
    }
  };
}