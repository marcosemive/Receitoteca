import '../helpers/test-env.ts';

import { after, describe, test } from 'node:test';
import { strict as assert } from 'node:assert';
import request from 'supertest';

import app from '../../src/app.ts';
import { prisma } from '../../src/database/prisma.ts';

after(async () => {
  await prisma.$disconnect();
});

describe('rotas base da aplicação', () => {
  test('redireciona a raiz para a página inicial', async () => {
    const response = await request(app).get('/');

    assert.equal(response.status, 302);
    assert.equal(response.headers.location, '/paginainicial.html');
  });

  test('responde JSON 404 para caminho inexistente', async () => {
    const response = await request(app).get('/rota-que-nao-existe');

    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { message: 'Content not found!' });
  });
});