import '../helpers/test-env.ts';

import { after, describe, test } from 'node:test';
import { strict as assert } from 'node:assert';
import request from 'supertest';

import app from '../../src/app.ts';
import { prisma } from '../../src/database/prisma.ts';
import { silenciarEmail } from '../helpers/mail-mock.ts';
import { criarConta, novoCadastro } from '../helpers/factories.ts';

silenciarEmail();

after(async () => {
  await prisma.$disconnect();
});

describe('autenticação de chef', () => {
  test('cadastra chef e autentica credenciais corretas', async () => {
    const cadastro = novoCadastro();
    const criado = await request(app)
      .post('/api/auth/chef/cadastro')
      .send(cadastro);

    assert.equal(criado.status, 201);
    assert.equal(criado.body.chef.email, cadastro.email);
    assert.equal(criado.body.chef.senha, undefined);
    assert.equal(typeof criado.body.token, 'string');

    const login = await request(app)
      .post('/api/auth/chef/login')
      .send({ email: cadastro.email, senha: cadastro.senha });

    assert.equal(login.status, 200);
    assert.equal(login.body.chef.id, criado.body.chef.id);
    assert.equal(typeof login.body.token, 'string');
  });

  test('não autentica chef com senha errada ou conta inexistente', async () => {
    const chef = await criarConta(app, 'chef');

    const senhaErrada = await request(app)
      .post('/api/auth/chef/login')
      .send({ email: chef.email, senha: 'OutraSenha@123' });
    assert.equal(senhaErrada.status, 401);
    assert.equal(senhaErrada.body.message, 'E-mail ou senha inválidos');

    const inexistente = await request(app)
      .post('/api/auth/chef/login')
      .send({ email: 'ausente@exemplo.com', senha: 'Senha@123' });
    assert.equal(inexistente.status, 401);
    assert.equal(inexistente.body.message, 'E-mail ou senha inválidos');
  });

  test('impede chef de usar login exclusivo de usuário comum', async () => {
    const chef = await criarConta(app, 'chef');

    const response = await request(app)
      .post('/api/auth/usuario/login')
      .send({ email: chef.email, senha: chef.senha });

    assert.equal(response.status, 401);
    assert.equal(response.body.message, 'E-mail ou senha inválidos');
  });

  test('devolve conflito ao tentar cadastrar novamente o mesmo chef', async () => {
    const cadastro = novoCadastro();
    await request(app).post('/api/auth/chef/cadastro').send(cadastro).expect(201);

    const response = await request(app).post('/api/auth/chef/cadastro').send(cadastro);

    assert.equal(response.status, 409);
    assert.equal(response.body.message, 'E-mail já cadastrado');
  });
});