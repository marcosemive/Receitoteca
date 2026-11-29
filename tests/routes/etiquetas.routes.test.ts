import '../helpers/test-env.ts';

import { after, describe, mock, test } from 'node:test';
import { strict as assert } from 'node:assert';
import request from 'supertest';

import app from '../../src/app.ts';
import { prisma } from '../../src/database/prisma.ts';
import Etiqueta from '../../src/models/etiqueta.ts';

after(async () => {
  await prisma.$disconnect();
});

describe('GET /api/etiquetas', () => {
  test('retorna etiquetas disponíveis', async () => {
    const response = await request(app).get('/api/etiquetas');

    assert.equal(response.status, 200);
    assert.ok(response.body.some((etiqueta: { nome: string }) => etiqueta.nome === 'Doce'));
  });

  test('propaga falha do model para o error handler', async () => {
    const read = mock.method(Etiqueta, 'read', async () => {
      throw new Error('banco indisponível');
    });

    try {
      const response = await request(app).get('/api/etiquetas');
      assert.equal(response.status, 500);
      assert.deepEqual(response.body, { message: 'Something broke!' });
    } finally {
      read.mock.restore();
    }
  });
});