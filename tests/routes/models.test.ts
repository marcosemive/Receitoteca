import '../helpers/test-env.ts';

import { after, test } from 'node:test';
import { strict as assert } from 'node:assert';
import { randomUUID } from 'node:crypto';

import { prisma } from '../../src/database/prisma.ts';
import Usuario from '../../src/models/usuario.ts';
import Etiqueta from '../../src/models/etiqueta.ts';
import Chef from '../../src/models/chef.ts';
import Receita from '../../src/models/receita.ts';
import Favorito from '../../src/models/favorito.ts';
import { HttpError } from '../../src/errors/index.ts';

after(async () => {
  await prisma.$disconnect();
});

test('models Usuario e Etiqueta cobrem leituras, atualizações e falhas', async () => {
  const suffix = randomUUID();
  const emailChef = `model-chef-${suffix}@exemplo.com`;
  const emailUsuario = `model-user-${suffix}@exemplo.com`;
  const nomeEtiqueta = `Etiqueta-${suffix}`;
  let userIds: number[] = [];
  let etiquetaId: number | undefined;
  let receitaId: number | undefined;

  try {
    assert.equal(Chef, Usuario);
    const chef = await Usuario.create({
      nome: 'Chef de Modelo',
      email: emailChef,
      senha: 'Senha@123',
      role: 'CHEF',
    });
    const usuario = await Usuario.create({
      nome: 'Usuário de Modelo',
      email: emailUsuario,
      senha: 'Senha@123',
    });
    userIds = [chef.id, usuario.id];

    assert.equal(chef.role, 'CHEF');
    assert.equal(usuario.role, 'ENTUSIASTA');
    assert.equal('senha' in chef, false);

    await assert.rejects(
      Usuario.create({ nome: 'Duplicado', email: emailChef, senha: 'Senha@123' }),
      (error: unknown) => error instanceof HttpError && error.statusCode === 409,
    );

    const encontrados = await Usuario.read();
    assert.ok(encontrados.some((entry) => entry.id === chef.id));
    assert.equal((await Usuario.readById(chef.id)).email, emailChef);
    await assert.rejects(Usuario.readById(-1), { message: 'Usuário não encontrado' });

    const lidoPorEmail = await Usuario.readByEmail(emailChef);
    assert.equal(lidoPorEmail?.senha === undefined, false);
    assert.equal(await Usuario.readByEmail(`ausente-${suffix}@exemplo.com`), undefined);

    const atualizado = await Usuario.update({
      id: chef.id,
      nome: 'Chef Atualizado',
      email: emailChef,
    });
    assert.equal(atualizado.nome, 'Chef Atualizado');
    assert.equal(atualizado.role, 'ENTUSIASTA');

    await assert.rejects(
      Usuario.update({ id: -1, nome: 'Ausente', email: `ausente-${suffix}@exemplo.com` }),
      { message: 'Usuário não encontrado' },
    );
    await assert.rejects(
      Usuario.update({ id: chef.id, nome: '', email: emailChef }),
      { message: 'Todos os campos são obrigatórios' },
    );

    const removido = await Usuario.remove(usuario.id);
    assert.equal(removido, true);
    userIds = [chef.id];
    await assert.rejects(Usuario.remove(usuario.id), { message: 'Usuário não encontrado' });

    const etiqueta = await Etiqueta.create({ nome: nomeEtiqueta });
    etiquetaId = etiqueta.id;
    assert.equal(etiqueta.nome, nomeEtiqueta);
    assert.ok((await Etiqueta.read()).some((entry) => entry.id === etiqueta.id));
    assert.equal((await Etiqueta.readById(etiqueta.id)).nome, nomeEtiqueta);
    await assert.rejects(Etiqueta.readById(-1), { message: 'Etiqueta não encontrada' });
    assert.equal((await Etiqueta.readByNome(nomeEtiqueta))?.id, etiqueta.id);
    assert.equal(await Etiqueta.readByNome(`ausente-${suffix}`), undefined);
    await assert.rejects(Etiqueta.create({ nome: '' }), { message: 'Nome da etiqueta é obrigatório' });

    await assert.rejects(
      Receita.create({
        img: 'images/receita.png', title: 'Sem dono', time: 10, servings: 2,
        ingredients: ['Farinha'], steps: ['Assar'], etiquetas: ['Doce'],
      } as any),
      (error: unknown) => error instanceof HttpError && error.statusCode === 400,
    );
    await assert.rejects(
      Receita.create({
        img: 'images/receita.png', title: 'Nome da Receita', time: 10, servings: 2,
        ingredients: ['Farinha'], steps: ['Assar'], etiquetas: ['Doce'], usuario_id: chef.id,
      } as any),
      (error: unknown) => error instanceof HttpError && error.statusCode === 400,
    );

    const receita = await Receita.create({
      img: 'images/receita.png',
      title: `Receita do model ${suffix}`,
      time: 15,
      servings: 3,
      ingredients: ['Farinha'],
      steps: ['Assar'],
      etiqueta: 'Doce',
      usuario_id: chef.id,
    } as any);
    receitaId = receita.id;
    assert.equal(receita.usuario_id, chef.id);
    assert.equal(receita.etiquetas[0].nome, 'Doce');
    await Receita.read();
    assert.ok((await Receita.read({ limit: 50 })).some((entry) => entry.id === receita.id));
    assert.ok((await Receita.read({ busca: suffix })).some((entry) => entry.id === receita.id));
    assert.equal((await Receita.readByUsuario(chef.id)).some((entry) => entry.id === receita.id), true);

    const favorito = await Favorito.add(chef.id, receita.id);
    assert.deepEqual(favorito, { usuario_id: chef.id, receita_id: receita.id });
    await assert.rejects(
      Favorito.add(chef.id, receita.id),
      (error: unknown) => error instanceof HttpError && error.statusCode === 409,
    );
    assert.equal((await Favorito.readByUsuario(chef.id))[0].id, receita.id);
    assert.equal(await Favorito.remove(chef.id, receita.id), true);
    await assert.rejects(
      Favorito.remove(chef.id, receita.id),
      (error: unknown) => error instanceof HttpError && error.statusCode === 404,
    );

    const atualizada = await Receita.update({
      id: receita.id,
      img: receita.img,
      title: 'Atualizada sem ownerId',
      time: 20,
      servings: 5,
      ingredients: ['Farinha', 'Ovo'],
      steps: ['Misturar', 'Assar'],
      etiqueta: 'Salgada',
    } as any);
    assert.equal(atualizada.title, 'Atualizada sem ownerId');
    assert.equal(atualizada.etiquetas[0].nome, 'Salgada');
    assert.equal(await Receita.remove(receita.id), true);
    receitaId = undefined;

    const receitaDireta = await Receita.create({
      img: 'images/receita.png', title: `Receita direta ${suffix}`, time: 12, servings: 2,
      ingredients: ['Leite'], steps: ['Aquecer'], etiquetas: ['Doce'], usuario_id: chef.id,
    } as any);
    assert.equal(receitaDireta.usuario_id, chef.id);
    await Receita.remove(receitaDireta.id);
  } finally {
    if (receitaId !== undefined) {
      await prisma.receita.deleteMany({ where: { id: receitaId } });
    }
    if (etiquetaId !== undefined) {
      await prisma.etiqueta.deleteMany({ where: { id: etiquetaId } });
    }
    if (userIds.length > 0) {
      await prisma.usuario.deleteMany({ where: { id: { in: userIds } } });
    }
  }
});

test('Favorito.remove repropaga erros Prisma que não sejam P2025', async () => {
  const suffix = randomUUID();
  const user = await Usuario.create({
    nome: 'Usuário de erro',
    email: `favorite-error-${suffix}@exemplo.com`,
    senha: 'Senha@123',
  });
  let recipeId: number | undefined;

  try {
    const recipe = await Receita.create({
      img: 'images/receita.png', title: `Receita ${suffix}`, time: 10, servings: 2,
      ingredients: ['Farinha'], steps: ['Assar'], etiquetas: ['Doce'], usuario_id: user.id,
    } as any);
    recipeId = recipe.id;
    await Favorito.add(user.id, recipe.id);
    await prisma.$executeRawUnsafe(`CREATE TRIGGER bloquear_delete_favorito BEFORE DELETE ON Favorito BEGIN SELECT RAISE(ABORT, 'delete bloqueado'); END`);

    await assert.rejects(
      Favorito.remove(user.id, recipe.id),
      (error: unknown) => error instanceof Error && !error.message.includes('Favorito não encontrado'),
    );
  } finally {
    await prisma.$executeRawUnsafe('DROP TRIGGER IF EXISTS bloquear_delete_favorito');
    if (recipeId !== undefined) await prisma.receita.deleteMany({ where: { id: recipeId } });
    await prisma.usuario.deleteMany({ where: { id: user.id } });
  }
});