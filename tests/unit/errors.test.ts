import { test } from 'node:test';
import assert from 'node:assert/strict';

import { HttpError, toHttpError } from '../../src/errors/index.ts';

test('HttpError preserva status, issues e protótipo', () => {
  const issues = [{ path: 'title', message: 'título inválido' }];
  const error = new HttpError('dados inválidos', 400, issues);

  assert.equal(error.name, 'HttpError');
  assert.equal(error.statusCode, 400);
  assert.deepEqual(error.issues, issues);
  assert.equal(error instanceof HttpError, true);
});

test('toHttpError preserva HttpError e converte erros comuns com status padrão ou explícito', () => {
  const original = new HttpError('não encontrado', 404);
  assert.equal(toHttpError(original), original);

  const converted = toHttpError(new Error('falha genérica'));
  assert.equal(converted.message, 'falha genérica');
  assert.equal(converted.statusCode, 400);

  const explicit = toHttpError(new Error('falha interna'), 503);
  assert.equal(explicit.message, 'falha interna');
  assert.equal(explicit.statusCode, 503);
});