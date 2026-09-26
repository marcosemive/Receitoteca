import { Request, Response, NextFunction } from 'express';
import { HttpError } from '@/errors/index.js';

export function errorHandler(err: HttpError | Error, req: Request, res: Response, next: NextFunction): void {
  if ('type' in err && err.type === 'entity.parse.failed') {
    res.status(400).json({ message: 'JSON malformado' });
    return;
  }

  if ('statusCode' in err) {
    const httpErr = err as HttpError;
    const body: { message: string; issues?: HttpError['issues'] } = { message: httpErr.message };
    if (httpErr.issues) body.issues = httpErr.issues;
    res.status(httpErr.statusCode).json(body);
  } else {
    console.error('Erro inesperado:', err);
    res.status(500).json({ message: 'Something broke!' });
  }
}