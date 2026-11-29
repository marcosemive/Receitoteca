import '../helpers/test-env.ts'; // sempre o primeiro import

import { describe, test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import app from '../../src/app.ts';
import { prisma } from '../../src/database/prisma.ts';
import { silenciarEmail } from '../helpers/mail-mock.ts';
import { novoCadastro } from '../helpers/factories.ts';

const emailMock = silenciarEmail();

after(async () => {
  await prisma.$disconnect();
});

beforeEach(() => emailMock.mock.resetCalls());

describe('POST /api/auth/usuario/cadastro', () => {
  test('cria a conta, devolve 201 com token e não vaza a senha', async () => {
    const dados = novoCadastro();

    const res = await request(app).post('/api/auth/usuario/cadastro').send(dados);

    assert.equal(res.status, 201);
    assert.equal(res.body.usuario.email, dados.email);
    assert.equal(typeof res.body.token, 'string');
    assert.equal(res.body.usuario.senha, undefined);
  });

  test('dispara o e-mail de boas-vindas para o endereço cadastrado (sem enviar de verdade)', async () => {
    const dados = novoCadastro();

    await request(app).post('/api/auth/usuario/cadastro').send(dados).expect(201);

    assert.equal(emailMock.mock.callCount(), 1);
    assert.equal(emailMock.mock.calls[0].arguments[0], dados.email);
  });

  test('devolve 409 quando o e-mail já está cadastrado', async () => {
    const dados = novoCadastro();
    await request(app).post('/api/auth/usuario/cadastro').send(dados).expect(201);

    const res = await request(app).post('/api/auth/usuario/cadastro').send(dados);

    assert.equal(res.status, 409);
    assert.equal(res.body.message, 'E-mail já cadastrado');
  });

  test('devolve 400 com a lista de campos inválidos', async () => {
    const res = await request(app)
      .post('/api/auth/usuario/cadastro')
      .send({ nome: 'A', email: 'nao-e-email', senha: '123' });

    assert.equal(res.status, 400);
    const campos = res.body.issues.map((i: { path: string }) => i.path);
    assert.ok(campos.includes('nome'));
    assert.ok(campos.includes('email'));
    assert.ok(campos.includes('senha'));
  });

  test('devolve 400 para JSON malformado', async () => {
    const res = await request(app)
      .post('/api/auth/usuario/cadastro')
      .set('Content-Type', 'application/json')
      .send('{ "nome": ');

    assert.equal(res.status, 400);
    assert.equal(res.body.message, 'JSON malformado');
  });

  test('devolve 400 quando o Content-Type não é JSON', async () => {
    const res = await request(app)
      .post('/api/auth/usuario/cadastro')
      .set('Content-Type', 'text/plain')
      .send('qualquer coisa');

    assert.equal(res.status, 400);
  });
});

describe('POST /api/auth/usuario/login', () => {
  const conta = novoCadastro();

  before(async () => {
    await request(app).post('/api/auth/usuario/cadastro').send(conta).expect(201);
  });

  test('devolve 200 e um token com as credenciais corretas', async () => {
    const res = await request(app)
      .post('/api/auth/usuario/login')
      .send({ email: conta.email, senha: conta.senha });

    assert.equal(res.status, 200);
    assert.equal(typeof res.body.token, 'string');
  });

  test('devolve 401 com senha errada', async () => {
    const res = await request(app)
      .post('/api/auth/usuario/login')
      .send({ email: conta.email, senha: 'Errada@123' });

    assert.equal(res.status, 401);
  });

  test('devolve 401 para e-mail que não existe (mesma mensagem, sem revelar o motivo)', async () => {
    const res = await request(app)
      .post('/api/auth/usuario/login')
      .send({ email: 'ninguem@exemplo.com', senha: 'Senha@123' });

    assert.equal(res.status, 401);
    assert.equal(res.body.message, 'E-mail ou senha inválidos');
  });

  test('um usuário comum não consegue entrar pela rota de chef (401)', async () => {
    const res = await request(app)
      .post('/api/auth/chef/login')
      .send({ email: conta.email, senha: conta.senha });

    assert.equal(res.status, 401);
  });
});
