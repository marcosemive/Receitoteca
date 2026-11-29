
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import { hashPassword, verifyPassword } from '../../src/utils/password.ts';

describe('hashPassword', () => {
  test('deve retornar uma string', async () => {
    const hash = await hashPassword('Senha123!');

    assert.equal(typeof hash, 'string');
  });

  test('não deve retornar a senha original', async () => {
    const senha = 'Senha123!';
    const hash = await hashPassword(senha);

    assert.notEqual(hash, senha);
  });

  test('deve gerar hashes diferentes para a mesma senha', async () => {
    const senha = 'Senha123!';

    const hash1 = await hashPassword(senha);
    const hash2 = await hashPassword(senha);

    assert.notEqual(hash1, hash2);
  });

  test('deve gerar um hash verificável', async () => {
    const senha = 'Senha123!';
    const hash = await hashPassword(senha);

    assert.equal(await verifyPassword(senha, hash), true);
  });
});

describe('verifyPassword', () => {
  test('deve retornar true para uma senha correta', async () => {
    const senha = 'Senha123!';
    const hash = await hashPassword(senha);

    assert.equal(await verifyPassword(senha, hash), true);
  });

  test('deve retornar false para uma senha incorreta', async () => {
    const hash = await hashPassword('Senha123!');

    assert.equal(await verifyPassword('Senha456!', hash), false);
  });
});
