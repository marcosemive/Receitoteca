import { test } from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';

import { validate } from '../../src/middlewares/validate.ts';

test('validate transforma body, params e query antes de chamar next', () => {
  const req = {
    body: { nome: ' Ana ' },
    params: { id: '12' },
    query: { page: '2' },
  } as any;
  const res = { locals: {} } as any;
  let nextError: unknown;

  validate({
    body: z.object({ nome: z.string().trim() }),
    params: z.object({ id: z.coerce.number() }),
    query: z.object({ page: z.coerce.number() }),
  })(req, res, (error?: unknown) => { nextError = error; });

  assert.equal(nextError, undefined);
  assert.deepEqual(req.body, { nome: 'Ana' });
  assert.deepEqual(req.params, { id: 12 });
  assert.deepEqual(res.locals.validatedQuery, { page: 2 });
});

test('validate encaminha ZodError como HttpError com issues normalizadas', () => {
  const req = { body: { count: 'not-a-number' }, params: {}, query: {} } as any;
  const res = { locals: {} } as any;
  let nextError: any;

  validate({ body: z.object({ count: z.coerce.number() }) })(req, res, (error?: unknown) => { nextError = error; });

  assert.equal(nextError.statusCode, 400);
  assert.equal(nextError.message, 'Dados inválidos');
  assert.equal(nextError.issues[0].path, 'count');
});

test('validate marca issue sem caminho como raiz', () => {
  const req = { body: {}, params: {}, query: {} } as any;
  const res = { locals: {} } as any;
  let nextError: any;
  const rootSchema = z.object({}).refine(() => false, 'regra de objeto inválida');

  validate({ body: rootSchema })(req, res, (error?: unknown) => { nextError = error; });

  assert.equal(nextError.issues[0].path, '(raiz)');
});

test('validate encaminha erros que não são Zod sem convertê-los', () => {
  const failure = new Error('schema indisponível');
  const req = { body: {}, params: {}, query: {} } as any;
  const res = { locals: {} } as any;
  let nextError: unknown;

  validate({ body: { parse() { throw failure; } } as any })(req, res, (error?: unknown) => { nextError = error; });

  assert.equal(nextError, failure);
});

test('validate sem schemas chama next sem alterar os dados', () => {
  const req = { body: { keep: true }, params: {}, query: {} } as any;
  const res = { locals: {} } as any;
  let nextCalls = 0;

  validate({})(req, res, (error?: unknown) => {
    assert.equal(error, undefined);
    nextCalls += 1;
  });

  assert.equal(nextCalls, 1);
  assert.deepEqual(req.body, { keep: true });
});