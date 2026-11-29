import '../helpers/test-env.ts';

import { after, before, describe, mock, test } from 'node:test';
import { strict as assert } from 'node:assert';
import { basename, join } from 'node:path';
import { unlink } from 'node:fs/promises';
import request from 'supertest';

import app from '../../src/app.ts';
import { prisma } from '../../src/database/prisma.ts';
import { criarConta, bearer, type Papel } from '../helpers/factories.ts';
import Image from '../../src/models/image.ts';

let token: string;
const arquivosCriados = new Set<string>();

before(async () => {
  const conta = await criarConta(app, 'usuario' satisfies Papel);
  token = conta.token;
});

after(async () => {
  await Promise.all([...arquivosCriados].map((path) => unlink(path).catch(() => {})));
  await prisma.$disconnect();
});

function registrarArquivo(path: string) {
  arquivosCriados.add(join(process.cwd(), 'uploads', basename(path)));
}

describe('GET /api/usuarios/imagem', () => {
  test('exige autenticação', async () => {
    const response = await request(app).get('/api/usuarios/imagem');

    assert.equal(response.status, 401);
    assert.deepEqual(response.body, { message: 'Token de autenticação ausente' });
  });

  test('retorna null quando a conta ainda não tem imagem', async () => {
    const response = await request(app)
      .get('/api/usuarios/imagem')
      .set(bearer(token));

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, { path: null });
  });

  test('encaminha erro do model de imagem para o handler HTTP', async () => {
    const readByUsuario = mock.method(Image, 'readByUsuario', async () => {
      throw new Error('falha ao consultar imagem');
    });

    try {
      const response = await request(app)
        .get('/api/usuarios/imagem')
        .set(bearer(token));

      assert.equal(response.status, 500);
      assert.deepEqual(response.body, { message: 'Something broke!' });
    } finally {
      readByUsuario.mock.restore();
    }
  });
});

describe('POST e PUT /api/usuarios/imagem', () => {
  test('recusa arquivo antes de autenticar e rejeita POST sem arquivo', async () => {
    const semToken = await request(app)
      .post('/api/usuarios/imagem')
      .attach('img', Buffer.from('fake png'), { filename: 'avatar.png', contentType: 'image/png' });
    assert.equal(semToken.status, 401);

    const semArquivo = await request(app)
      .post('/api/usuarios/imagem')
      .set(bearer(token));
    assert.equal(semArquivo.status, 400);
    assert.deepEqual(semArquivo.body, { message: 'Nenhuma imagem enviada' });

    const semArquivoPut = await request(app)
      .put('/api/usuarios/imagem')
      .set(bearer(token));
    assert.equal(semArquivoPut.status, 400);
    assert.deepEqual(semArquivoPut.body, { message: 'Nenhuma imagem enviada' });
  });

  test('salva imagem, atualiza pelo PUT e retorna o caminho atual', async () => {
    const primeiro = await request(app)
      .post('/api/usuarios/imagem')
      .set(bearer(token))
      .attach('img', Buffer.from('png-um'), { filename: 'primeiro.png', contentType: 'image/png' });

    assert.equal(primeiro.status, 201);
    assert.match(primeiro.body.path, /^\/uploads\/.+\.png$/);
    registrarArquivo(primeiro.body.path);

    const segundo = await request(app)
      .put('/api/usuarios/imagem')
      .set(bearer(token))
      .attach('img', Buffer.from('png-dois'), { filename: 'segundo.png', contentType: 'image/png' });

    assert.equal(segundo.status, 200);
    assert.match(segundo.body.path, /^\/uploads\/.+\.png$/);
    registrarArquivo(segundo.body.path);

    const consulta = await request(app)
      .get('/api/usuarios/imagem')
      .set(bearer(token));

    assert.equal(consulta.status, 200);
    assert.deepEqual(consulta.body, { path: segundo.body.path });
    assert.notEqual(primeiro.body.path, segundo.body.path);
  });

  test('rejeita tipo de arquivo não permitido e arquivo acima do limite', async () => {
    const tipoInvalido = await request(app)
      .post('/api/usuarios/imagem')
      .set(bearer(token))
      .attach('img', Buffer.from('texto'), { filename: 'avatar.txt', contentType: 'text/plain' });

    assert.equal(tipoInvalido.status, 400);
    assert.equal(tipoInvalido.body.message, 'Tipo de arquivo não permitido. Envie JPEG, PNG ou GIF.');

    const grande = await request(app)
      .post('/api/usuarios/imagem')
      .set(bearer(token))
      .attach('img', Buffer.alloc(2 * 1024 * 1024 + 1), { filename: 'grande.png', contentType: 'image/png' });

    assert.equal(grande.status, 400);
    assert.equal(grande.body.message, 'Arquivo muito grande. O limite é 2 MB.');
  });
});