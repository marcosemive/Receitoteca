import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { HttpError } from '@/errors/index.js';

export function errorHandler(err: HttpError | Error, req: Request, res: Response, next: NextFunction): void {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE' ? 'Arquivo muito grande. O limite é 2 MB.' : 'Erro no envio do arquivo.';
    res.status(400).json({ message });
    return;
  }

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