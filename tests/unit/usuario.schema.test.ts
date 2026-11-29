import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import {
  cadastroSchema,
  loginSchema,
} from '../../src/schemas/usuario.schema.ts';

const usuarioValido = {
  nome: 'João Roberto',
  email: 'teste@email.com',
  senha: 'Senha123!',
};

describe('cadastroSchema', () => {
  test('deve aceitar um cadastro com dados válidos', () => {
    const resultado = cadastroSchema.safeParse(usuarioValido);

    assert.equal(resultado.success, true);
  });

  test('deve rejeitar um cadastro sem nome', () => {
    const dados = { ...usuarioValido, nome: '' };

    const resultado = cadastroSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar um nome com apenas um caractere', () => {
    const dados = { ...usuarioValido, nome: 'A' };

    const resultado = cadastroSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar um nome contendo apenas espaços', () => {
    const dados = { ...usuarioValido, nome: '   ' };

    const resultado = cadastroSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar um e-mail inválido', () => {
    const dados = { ...usuarioValido, email: 'email-invalido' };

    const resultado = cadastroSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve converter o e-mail para letras minúsculas', () => {
    const dados = { ...usuarioValido, email: 'TESTE@EMAIL.COM' };

    const resultado = cadastroSchema.safeParse(dados);

    assert.equal(resultado.success, true);

    if (resultado.success) {
      assert.equal(resultado.data.email, 'teste@email.com');
    }
  });

  test('deve rejeitar uma senha com menos de seis caracteres', () => {
    const dados = { ...usuarioValido, senha: 'Ab1!' };

    const resultado = cadastroSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar uma senha sem números', () => {
    const dados = { ...usuarioValido, senha: 'Senha!!' };

    const resultado = cadastroSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar uma senha sem letra minúscula', () => {
    const dados = { ...usuarioValido, senha: 'SENHA123!' };

    const resultado = cadastroSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar uma senha sem letra maiúscula', () => {
    const dados = { ...usuarioValido, senha: 'senha123!' };

    const resultado = cadastroSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar uma senha sem caractere especial permitido', () => {
    const dados = { ...usuarioValido, senha: 'Senha123' };

    const resultado = cadastroSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });
});

describe('loginSchema', () => {
  const loginValido = {
    email: 'teste@email.com',
    senha: 'qualquerSenha',
  };

  test('deve aceitar um login com dados válidos', () => {
    const resultado = loginSchema.safeParse(loginValido);

    assert.equal(resultado.success, true);
  });

  test('deve rejeitar um login sem e-mail', () => {
    const dados = { ...loginValido, email: '' };

    const resultado = loginSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar um login com e-mail inválido', () => {
    const dados = { ...loginValido, email: 'email-invalido' };

    const resultado = loginSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve converter o e-mail do login para letras minúsculas', () => {
    const dados = { ...loginValido, email: 'TESTE@EMAIL.COM' };

    const resultado = loginSchema.safeParse(dados);

    assert.equal(resultado.success, true);

    if (resultado.success) {
      assert.equal(resultado.data.email, 'teste@email.com');
    }
  });

  test('deve rejeitar um login sem senha', () => {
    const dados = { ...loginValido, senha: '' };

    const resultado = loginSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });
});
