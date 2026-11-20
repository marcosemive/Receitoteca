import { Request, Response, NextFunction } from 'express';
import { ZodError, ZodType } from 'zod';
import { HttpError, ValidationIssue } from '@/errors/index.js';


type Schemas = {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
};

export function validate(schemas: Schemas) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.params) {
        req.params = schemas.params.parse(req.params) as typeof req.params;
      }
      if (schemas.query) {
        res.locals.validatedQuery = schemas.query.parse(req.query);
      }
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const issues: ValidationIssue[] = error.issues.map((issue) => ({
          path: issue.path.join('.') || '(raiz)',
          message: issue.message,
        }));
        next(new HttpError('Dados inválidos', 400, issues));
      } else {
        next(error);
      }
    }
  };
}

