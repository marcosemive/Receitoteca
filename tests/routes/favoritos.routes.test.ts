import '../helpers/test-env.ts'; // sempre o primeiro import

import { describe, test, before, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import app from '../../src/app.ts';
import { prisma } from '../../src/database/prisma.ts';
import { silenciarEmail } from '../helpers/mail-mock.ts';
import { criarConta, bearer, receitaValida } from '../helpers/factories.ts';
import Favorito from '../../src/models/favorito.ts';

silenciarEmail();

type Conta = Awaited<ReturnType<typeof criarConta>>;

let chef: Conta;
let ana: Conta;
let bruno: Conta;

before(async () => {
  chef = await criarConta(app, 'chef');
  ana = await criarConta(app, 'usuario');
  bruno = await criarConta(app, 'usuario');
});

after(async () => {
  await prisma.$disconnect();
});

async function novaReceita(): Promise<number> {
  const res = await request(app).post('/api/receitas').set(bearer(chef.token)).send(receitaValida()).expect(201);
  return res.body.id;
}

describe('/api/favoritos', () => {
  test('responde 500 quando a consulta do model falha', async () => {
    const readByUsuario = mock.method(Favorito, 'readByUsuario', async () => {
      throw new Error('falha de leitura de favoritos');
    });

    try {
      const response = await request(app).get('/api/favoritos').set(bearer(ana.token));
      assert.equal(response.status, 500);
      assert.deepEqual(response.body, { message: 'Something broke!' });
    } finally {
      readByUsuario.mock.restore();
    }
  });

  test('adiciona aos favoritos (201) e a receita aparece na lista do usuário', async () => {
    const receitaId = await novaReceita();

    const add = await request(app).post(`/api/favoritos/${receitaId}`).set(bearer(ana.token));
    assert.equal(add.status, 201);

    const lista = await request(app).get('/api/favoritos').set(bearer(ana.token));
    assert.equal(lista.status, 200);
    assert.ok(lista.body.some((r: { id: number }) => r.id === receitaId));
  });

  test('devolve 409 ao favoritar duas vezes a mesma receita', async () => {
    const receitaId = await novaReceita();
    await request(app).post(`/api/favoritos/${receitaId}`).set(bearer(ana.token)).expect(201);

    const repetido = await request(app).post(`/api/favoritos/${receitaId}`).set(bearer(ana.token));

    assert.equal(repetido.status, 409);
  });

  test('remove dos favoritos (204) e devolve 404 se tentar remover de novo', async () => {
    const receitaId = await novaReceita();
    await request(app).post(`/api/favoritos/${receitaId}`).set(bearer(ana.token)).expect(201);

    const remocao = await request(app).delete(`/api/favoritos/${receitaId}`).set(bearer(ana.token));
    assert.equal(remocao.status, 204);

    const denovo = await request(app).delete(`/api/favoritos/${receitaId}`).set(bearer(ana.token));
    assert.equal(denovo.status, 404);
  });

  test('devolve 401 sem token', async () => {
    const res = await request(app).get('/api/favoritos');
    assert.equal(res.status, 401);
  });

  test('devolve 403 quando um chef tenta usar favoritos (papel errado)', async () => {
    const res = await request(app).get('/api/favoritos').set(bearer(chef.token));
    assert.equal(res.status, 403);
  });

  test('devolve 400 para id de receita inválido', async () => {
    const res = await request(app).post('/api/favoritos/abc').set(bearer(ana.token));
    assert.equal(res.status, 400);
  });
});

describe('Autorização: um usuário não vê os favoritos de outro', () => {
  test('os favoritos da Ana não aparecem na lista do Bruno', async () => {
    const receitaDaAna = await novaReceita();
    await request(app).post(`/api/favoritos/${receitaDaAna}`).set(bearer(ana.token)).expect(201);

    const listaDoBruno = await request(app).get('/api/favoritos').set(bearer(bruno.token));

    assert.equal(listaDoBruno.status, 200);
    assert.ok(
      !listaDoBruno.body.some((r: { id: number }) => r.id === receitaDaAna),
      'favorito da Ana vazou para o Bruno'
    );
  });

  test('o Bruno não consegue remover o favorito da Ana (404) e ele continua lá', async () => {
    const receitaId = await novaReceita();
    await request(app).post(`/api/favoritos/${receitaId}`).set(bearer(ana.token)).expect(201);

    const res = await request(app).delete(`/api/favoritos/${receitaId}`).set(bearer(bruno.token));
    assert.equal(res.status, 404);

    const listaDaAna = await request(app).get('/api/favoritos').set(bearer(ana.token));
    assert.ok(listaDaAna.body.some((r: { id: number }) => r.id === receitaId));
  });
});
