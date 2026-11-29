import '../helpers/test-env.ts'; // sempre o primeiro import

import { describe, test, before, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import app from '../../src/app.ts';
import { prisma } from '../../src/database/prisma.ts';
import { silenciarEmail } from '../helpers/mail-mock.ts';
import { criarConta, bearer, receitaValida } from '../helpers/factories.ts';
import Receita from '../../src/models/receita.ts';

silenciarEmail();

type Conta = Awaited<ReturnType<typeof criarConta>>;

let chefA: Conta;
let chefB: Conta;
let entusiasta: Conta;

before(async () => {
  chefA = await criarConta(app, 'chef');
  chefB = await criarConta(app, 'chef');
  entusiasta = await criarConta(app, 'usuario');
});

after(async () => {
  await prisma.$disconnect();
});

// Cada teste cria a própria receita: não dependem da ordem de execução
async function criarReceitaDe(dono: Conta, sobrescrever = {}) {
  const res = await request(app)
    .post('/api/receitas')
    .set(bearer(dono.token))
    .send(receitaValida(sobrescrever))
    .expect(201);
  return res.body as { id: number; title: string };
}

describe('POST /api/receitas (criação)', () => {
  test('chef autenticado cria receita e recebe 201 com o dono e as etiquetas', async () => {
    const dados = receitaValida({ title: 'Brigadeiro de panela' });

    const res = await request(app).post('/api/receitas').set(bearer(chefA.token)).send(dados);

    assert.equal(res.status, 201);
    assert.equal(res.body.title, 'Brigadeiro de panela');
    assert.equal(res.body.usuario_id, chefA.id);
    assert.deepEqual(res.body.ingredients, dados.ingredients);
    assert.equal(res.body.etiquetas[0].nome, 'Doce');
  });

  test('devolve 401 sem token', async () => {
    const res = await request(app).post('/api/receitas').send(receitaValida());
    assert.equal(res.status, 401);
  });

  test('devolve 401 com token inválido', async () => {
    const res = await request(app).post('/api/receitas').set(bearer('token.falso.aqui')).send(receitaValida());
    assert.equal(res.status, 401);
  });

  test('devolve 403 quando quem cria é um usuário comum (papel errado)', async () => {
    const res = await request(app).post('/api/receitas').set(bearer(entusiasta.token)).send(receitaValida());
    assert.equal(res.status, 403);
  });

  test('devolve 400 com o campo inválido apontado em issues', async () => {
    const res = await request(app)
      .post('/api/receitas')
      .set(bearer(chefA.token))
      .send(receitaValida({ title: '' }));

    assert.equal(res.status, 400);
    assert.equal(res.body.issues[0].path, 'title');
  });

  test('devolve 404 quando a etiqueta informada não existe', async () => {
    const res = await request(app)
      .post('/api/receitas')
      .set(bearer(chefA.token))
      .send(receitaValida({ etiquetas: ['Etiqueta Inexistente'] }));

    assert.equal(res.status, 404);
  });
});

describe('GET /api/receitas (consulta)', () => {
  test('encaminha erros de consulta pública e da área do chef', async () => {
    const read = mock.method(Receita, 'read', async () => {
      throw new Error('falha na lista pública');
    });

    try {
      const response = await request(app).get('/api/receitas');
      assert.equal(response.status, 500);
      assert.deepEqual(response.body, { message: 'Something broke!' });
    } finally {
      read.mock.restore();
    }

    const readByUsuario = mock.method(Receita, 'readByUsuario', async () => {
      throw new Error('falha na lista do chef');
    });
    try {
      const response = await request(app).get('/api/receitas/chef/minhas').set(bearer(chefA.token));
      assert.equal(response.status, 500);
      assert.deepEqual(response.body, { message: 'Something broke!' });
    } finally {
      readByUsuario.mock.restore();
    }
  });

  test('lista receitas respeitando o limit da paginação', async () => {
    await criarReceitaDe(chefA);
    await criarReceitaDe(chefA);

    const res = await request(app).get('/api/receitas?limit=1');

    assert.equal(res.status, 200);
    assert.equal(res.body.length, 1);
  });

  test('busca por parte do título', async () => {
    await criarReceitaDe(chefA, { title: 'Pudim de leite condensado' });

    const res = await request(app).get('/api/receitas?busca=Pudim');

    assert.equal(res.status, 200);
    assert.ok(res.body.length >= 1);
    assert.ok(res.body.every((r: { title: string }) => r.title.includes('Pudim')));
  });

  test('devolve 400 quando limit passa do máximo (50)', async () => {
    const res = await request(app).get('/api/receitas?limit=51');
    assert.equal(res.status, 400);
  });

  test('busca uma receita pelo id', async () => {
    const criada = await criarReceitaDe(chefA);

    const res = await request(app).get(`/api/receitas/${criada.id}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.id, criada.id);
  });

  test('devolve 404 para receita que não existe', async () => {
    const res = await request(app).get('/api/receitas/999999');
    assert.equal(res.status, 404);
  });

  test('devolve 400 para id que não é número', async () => {
    const res = await request(app).get('/api/receitas/abc');
    assert.equal(res.status, 400);
  });

  test('GET /chef/minhas devolve só as receitas do chef logado', async () => {
    const daA = await criarReceitaDe(chefA);
    const daB = await criarReceitaDe(chefB);

    const res = await request(app).get('/api/receitas/chef/minhas').set(bearer(chefA.token));

    assert.equal(res.status, 200);
    const ids = res.body.map((r: { id: number }) => r.id);
    assert.ok(ids.includes(daA.id));
    assert.ok(!ids.includes(daB.id), 'receita de outro chef apareceu na lista');
  });
});

describe('PUT /api/receitas/:id (atualização)', () => {
  test('o dono atualiza a própria receita', async () => {
    const criada = await criarReceitaDe(chefA);

    const res = await request(app)
      .put(`/api/receitas/${criada.id}`)
      .set(bearer(chefA.token))
      .send(receitaValida({ title: 'Título novo', etiquetas: ['Salgada'] }));

    assert.equal(res.status, 200);
    assert.equal(res.body.title, 'Título novo');
    assert.equal(res.body.etiquetas[0].nome, 'Salgada');
  });

  test('devolve 404 ao atualizar receita que não existe', async () => {
    const res = await request(app)
      .put('/api/receitas/999999')
      .set(bearer(chefA.token))
      .send(receitaValida());

    assert.equal(res.status, 404);
  });

  test('devolve 401 sem token', async () => {
    const criada = await criarReceitaDe(chefA);
    const res = await request(app).put(`/api/receitas/${criada.id}`).send(receitaValida());
    assert.equal(res.status, 401);
  });

  test('devolve 400 com dados inválidos', async () => {
    const criada = await criarReceitaDe(chefA);

    const res = await request(app)
      .put(`/api/receitas/${criada.id}`)
      .set(bearer(chefA.token))
      .send(receitaValida({ ingredients: [] }));

    assert.equal(res.status, 400);
  });
});

describe('DELETE /api/receitas/:id (remoção)', () => {
  test('o dono remove a receita (204) e ela passa a dar 404', async () => {
    const criada = await criarReceitaDe(chefA);

    const remocao = await request(app).delete(`/api/receitas/${criada.id}`).set(bearer(chefA.token));
    assert.equal(remocao.status, 204);

    const consulta = await request(app).get(`/api/receitas/${criada.id}`);
    assert.equal(consulta.status, 404);
  });

  test('devolve 404 ao remover receita que não existe', async () => {
    const res = await request(app).delete('/api/receitas/999999').set(bearer(chefA.token));
    assert.equal(res.status, 404);
  });

  test('devolve 401 sem token', async () => {
    const criada = await criarReceitaDe(chefA);
    const res = await request(app).delete(`/api/receitas/${criada.id}`);
    assert.equal(res.status, 401);
  });
});

describe('Autorização: um chef não mexe nas receitas de outro', () => {
  test('chef B não consegue ATUALIZAR a receita do chef A (403) e ela não muda', async () => {
    const daA = await criarReceitaDe(chefA, { title: 'Receita original da A' });

    const res = await request(app)
      .put(`/api/receitas/${daA.id}`)
      .set(bearer(chefB.token))
      .send(receitaValida({ title: 'Invadida pelo B' }));

    assert.equal(res.status, 403);

    const depois = await request(app).get(`/api/receitas/${daA.id}`);
    assert.equal(depois.body.title, 'Receita original da A');
  });

  test('chef B não consegue REMOVER a receita do chef A (403) e ela continua existindo', async () => {
    const daA = await criarReceitaDe(chefA);

    const res = await request(app).delete(`/api/receitas/${daA.id}`).set(bearer(chefB.token));
    assert.equal(res.status, 403);

    const depois = await request(app).get(`/api/receitas/${daA.id}`);
    assert.equal(depois.status, 200);
  });
});
