
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

import { gerarToken, autenticar } from '../../src/middlewares/auth.ts';

const SECRET = 'segredo-teste-receitoteca';

const usuarioValido = {
  id: 1,
  nome: 'João',
  role: 'ENTUSIASTA' as const,
};

function executarMiddleware(token?: string, role?: 'CHEF' | 'ENTUSIASTA') {
  const req = {
    headers: {
      authorization: token ? `Bearer ${token}` : undefined,
    },
  } as any;

  let erro: any;
  let nextChamado = false;

  autenticar(role)(req, {} as any, (error?: any) => {
    erro = error;
    nextChamado = true;
  });

  return { req, erro, nextChamado };
}

describe('gerarToken', () => {
  test('deve gerar um token JWT válido', () => {
    process.env.JWT_SECRET = SECRET;

    const token = gerarToken(usuarioValido);
    const payload = jwt.verify(token, SECRET) as jwt.JwtPayload;

    assert.equal(payload.id, usuarioValido.id);
    assert.equal(payload.nome, usuarioValido.nome);
    assert.equal(payload.role, usuarioValido.role);
  });

  test('deve rejeitar a geração quando JWT_SECRET não estiver configurado', () => {
    const secretOriginal = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;

    try {
      assert.throws(() => gerarToken(usuarioValido), {
        message: 'JWT_SECRET não está configurado',
      });
    } finally {
      if (secretOriginal === undefined) {
        delete process.env.JWT_SECRET;
      } else {
        process.env.JWT_SECRET = secretOriginal;
      }
    }
  });
});

describe('autenticar', () => {
  test('deve rejeitar requisição sem token', () => {
    const { erro } = executarMiddleware();

    assert.equal(erro.statusCode, 401);
    assert.equal(erro.message, 'Token de autenticação ausente');
  });

  test('deve rejeitar autorização sem prefixo Bearer', () => {
    const req = {
      headers: { authorization: 'Token abc123' },
    } as any;

    let erro: any;

    autenticar()(req, {} as any, (error?: any) => {
      erro = error;
    });

    assert.equal(erro.statusCode, 401);
  });

  test('deve rejeitar token inválido', () => {
    process.env.JWT_SECRET = SECRET;

    const { erro } = executarMiddleware('token-invalido');

    assert.equal(erro.statusCode, 401);
    assert.equal(erro.message, 'Token inválido ou expirado');
  });

  test('deve aceitar token válido e adicionar usuário à requisição', () => {
    process.env.JWT_SECRET = SECRET;

    const token = gerarToken(usuarioValido);
    const { req, erro, nextChamado } = executarMiddleware(token);

    assert.equal(erro, undefined);
    assert.equal(nextChamado, true);
    assert.equal(req.usuario.id, usuarioValido.id);
    assert.equal(req.usuario.nome, usuarioValido.nome);
    assert.equal(req.usuario.role, usuarioValido.role);
  });

  test('deve rejeitar usuário com papel diferente do exigido', () => {
    process.env.JWT_SECRET = SECRET;

    const token = gerarToken(usuarioValido);
    const { erro } = executarMiddleware(token, 'CHEF');

    assert.equal(erro.statusCode, 403);
    assert.equal(erro.message, 'Acesso não autorizado para este tipo de usuário');
  });

  test('deve aceitar usuário com o papel exigido', () => {
    process.env.JWT_SECRET = SECRET;

    const token = gerarToken({
      id: 2,
      nome: 'Chef',
      role: 'CHEF',
    });

    const { erro, nextChamado } = executarMiddleware(token, 'CHEF');

    assert.equal(erro, undefined);
    assert.equal(nextChamado, true);
  });

  test('deve rejeitar token assinado com payload textual', () => {
    process.env.JWT_SECRET = SECRET;
    const token = jwt.sign('payload-textual', SECRET);

    const { erro } = executarMiddleware(token);

    assert.equal(erro.statusCode, 401);
    assert.equal(erro.message, 'Token inválido ou expirado');
  });

  test('deve rejeitar payload com identidade ou papel inválidos', () => {
    process.env.JWT_SECRET = SECRET;
    const tokens = [
      jwt.sign({ id: '1', nome: 'Chef', role: 'CHEF' }, SECRET),
      jwt.sign({ id: 1, nome: '', role: 'CHEF' }, SECRET),
      jwt.sign({ id: 1, nome: 'Usuário', role: 'ADMIN' }, SECRET),
    ];

    for (const token of tokens) {
      const { erro } = executarMiddleware(token);
      assert.equal(erro.statusCode, 401);
      assert.equal(erro.message, 'Token inválido ou expirado');
    }
  });
});
