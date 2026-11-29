import '../helpers/test-env.ts';

import { after, before, describe, test } from 'node:test';
import { strict as assert } from 'node:assert';
import { basename, join } from 'node:path';
import { unlink } from 'node:fs/promises';
import request from 'supertest';

import app from '../../src/app.ts';
import { prisma } from '../../src/database/prisma.ts';
import { bearer, criarConta } from '../helpers/factories.ts';

let chefToken: string;
let usuarioToken: string;
const arquivosCriados = new Set<string>();

before(async () => {
  chefToken = (await criarConta(app, 'chef')).token;
  usuarioToken = (await criarConta(app, 'usuario')).token;
});

after(async () => {
  await Promise.all([...arquivosCriados].map((path) => unlink(path).catch(() => {})));
  await prisma.$disconnect();
});

function registrarArquivo(path: string) {
  arquivosCriados.add(join(process.cwd(), 'uploads', basename(path)));
}

describe('POST /api/upload', () => {
  test('exige autenticação e perfil de chef antes de processar arquivo', async () => {
    const anonimo = await request(app)
      .post('/api/upload')
      .attach('img', Buffer.from('png'), { filename: 'foto.png', contentType: 'image/png' });
    assert.equal(anonimo.status, 401);

    const usuario = await request(app)
      .post('/api/upload')
      .set(bearer(usuarioToken))
      .attach('img', Buffer.from('png'), { filename: 'foto.png', contentType: 'image/png' });
    assert.equal(usuario.status, 403);
  });

  test('responde com caminho de imagem após upload válido', async () => {
    const response = await request(app)
      .post('/api/upload')
      .set(bearer(chefToken))
      .attach('img', Buffer.from('png de teste'), { filename: 'receita.png', contentType: 'image/png' });

    assert.equal(response.status, 200);
    assert.match(response.body.img, /^uploads\/.+\.png$/);
    registrarArquivo(response.body.img);
  });

  test('converte ausência de arquivo e erro de tipo em respostas 400', async () => {
    const vazio = await request(app)
      .post('/api/upload')
      .set(bearer(chefToken));
    assert.equal(vazio.status, 400);
    assert.deepEqual(vazio.body, { message: 'Nenhuma imagem enviada' });

    const tipoInvalido = await request(app)
      .post('/api/upload')
      .set(bearer(chefToken))
      .attach('img', Buffer.from('texto'), { filename: 'foto.txt', contentType: 'text/plain' });
    assert.equal(tipoInvalido.status, 400);
    assert.equal(tipoInvalido.body.message, 'Tipo de arquivo não permitido. Envie JPEG, PNG ou GIF.');
  });

  test('mapeia erros Multer de tamanho e quantidade de arquivos', async () => {
    const grande = await request(app)
      .post('/api/upload')
      .set(bearer(chefToken))
      .attach('img', Buffer.alloc(2 * 1024 * 1024 + 1), { filename: 'grande.png', contentType: 'image/png' });
    assert.equal(grande.status, 400);
    assert.deepEqual(grande.body, { message: 'Arquivo muito grande. O limite é 2 MB.' });

    const muitos = await request(app)
      .post('/api/upload')
      .set(bearer(chefToken))
      .attach('img', Buffer.from('um'), { filename: 'um.png', contentType: 'image/png' })
      .attach('img', Buffer.from('dois'), { filename: 'dois.png', contentType: 'image/png' });
    assert.equal(muitos.status, 400);
    assert.deepEqual(muitos.body, { message: 'Erro no envio do arquivo.' });
  });
});