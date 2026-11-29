import { after, test, mock } from 'node:test';
import { strict as assert } from 'node:assert';

import UsuarioModel from '../../src/models/usuario.ts';
import SendMail from '../../src/services/SendMail.ts';
import { cadastroChef, cadastroUsuario } from '../../src/controllers/UsuarioController.ts';

const secretOriginal = process.env.JWT_SECRET;
process.env.JWT_SECRET = 'controller-unit-secret';

after(() => {
  if (secretOriginal === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = secretOriginal;
});

test('cadastro retorna a chave e token correspondentes ao papel', async () => {
  const create = mock.method(UsuarioModel, 'create', async (data: { nome: string; email: string; senha: string; role?: string }) => ({
    id: 17,
    nome: data.nome,
    email: data.email,
    role: data.role ?? 'ENTUSIASTA',
  }));
  const sendMail = mock.method(SendMail, 'createNewUser', async () => {});

  try {
    const user = await cadastroUsuario({ nome: 'Ana', email: 'ana@example.test', senha: 'Senha@123' });
    const chef = await cadastroChef({ nome: 'Bia', email: 'bia@example.test', senha: 'Senha@123' });

    assert.deepEqual(user.usuario, { id: 17, nome: 'Ana', email: 'ana@example.test' });
    assert.equal(typeof user.token, 'string');
    assert.deepEqual(chef.chef, { id: 17, nome: 'Bia', email: 'bia@example.test' });
    assert.equal(typeof chef.token, 'string');
    assert.equal(create.mock.callCount(), 2);
    assert.equal(sendMail.mock.callCount(), 2);
  } finally {
    create.mock.restore();
    sendMail.mock.restore();
  }
});

test('cadastro conclui mesmo quando envio de e-mail falha e registra a falha', async () => {
  const create = mock.method(UsuarioModel, 'create', async (data: { nome: string; email: string }) => ({
    id: 23,
    nome: data.nome,
    email: data.email,
    role: 'ENTUSIASTA',
  }));
  const sendMail = mock.method(SendMail, 'createNewUser', async () => {
    throw new Error('SMTP indisponível');
  });
  const log = mock.method(console, 'error', () => {});

  try {
    const result = await cadastroUsuario({ nome: 'Caio', email: 'caio@example.test', senha: 'Senha@123' });

    assert.deepEqual(result.usuario, { id: 23, nome: 'Caio', email: 'caio@example.test' });
    assert.equal(typeof result.token, 'string');
    assert.equal(log.mock.callCount(), 1);
    assert.equal(log.mock.calls[0].arguments[0], 'Falha ao enviar o e-mail de boas-vindas:');
    assert.match(String((log.mock.calls[0].arguments[1] as Error).message), /SMTP indisponível/);
  } finally {
    create.mock.restore();
    sendMail.mock.restore();
    log.mock.restore();
  }
});