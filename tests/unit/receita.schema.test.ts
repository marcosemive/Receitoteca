
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import { criarReceitaSchema } from '../../src/schemas/receita.schema.ts';

const receitaValida = {
  img: 'https://exemplo.com/imagem.jpg',
  title: 'Bolo de cenoura',
  time: 40,
  servings: 8,
  ingredients: ['Farinha', 'Açúcar', 'Cenoura'],
  steps: ['Misturar os ingredientes', 'Levar ao forno'],
  etiquetas: ['Sobremesa'],
  usuario_email: 'teste@email.com',
};

describe('criarReceitaSchema', () => {
  test('deve aceitar uma receita com dados válidos', () => {
    const resultado = criarReceitaSchema.safeParse(receitaValida);

    assert.equal(resultado.success, true);
  });

  test('deve rejeitar um e-mail em formato inválido', () => {
    const dados = {
      ...receitaValida,
      usuario_email: 'email-invalido',
    };

    const resultado = criarReceitaSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar uma receita sem título', () => {
    const dados = {
      ...receitaValida,
      title: '',
    };

    const resultado = criarReceitaSchema.safeParse(dados);

  assert.equal(resultado.success, false);
  });

  test('deve rejeitar uma receita com tempo de preparo igual a zero', () => {
    const dados = {
      ...receitaValida,
      time: 0,
    };

    const resultado = criarReceitaSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar uma receita sem ingredientes', () => {
    const dados = {
      ...receitaValida,
      ingredients: [],
    };

    const resultado = criarReceitaSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar ingredientes vazios', () => {
    const dados = {
      ...receitaValida,
      ingredients: ['Farinha', ''],
    };

    const resultado = criarReceitaSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar uma receita sem modo de preparo', () => {
    const dados = {
      ...receitaValida,
      steps: [],
    };

    const resultado = criarReceitaSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar uma receita sem etiquetas', () => {
    const dados = {
      ...receitaValida,
      etiquetas: undefined,
      etiqueta: undefined,
    };

    const resultado = criarReceitaSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar um título com apenas um caractere', () => {
  const dados = {
    ...receitaValida,
    title: 'A',
  };

  const resultado = criarReceitaSchema.safeParse(dados);

  assert.equal(resultado.success, false);
  });

  test('deve rejeitar um título contendo apenas espaços', () => {
    const dados = {
      ...receitaValida,
      title: '   ',
    };

    const resultado = criarReceitaSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar um tempo de preparo negativo', () => {
  const dados = {
    ...receitaValida,
    time: -10,
  };

  const resultado = criarReceitaSchema.safeParse(dados);

  assert.equal(resultado.success, false);
  });

  test('deve rejeitar um tempo de preparo decimal', () => {
    const dados = {
      ...receitaValida,
      time: 10.5,
    };

    const resultado = criarReceitaSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar um tempo de preparo não numérico', () => {
    const dados = {
      ...receitaValida,
      time: 'abc',
    };

    const resultado = criarReceitaSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar uma quantidade de porções igual a zero', () => {
    const dados = {
      ...receitaValida,
      servings: 0,
    };

    const resultado = criarReceitaSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar ingredientes contendo apenas espaços', () => {
  const dados = {
    ...receitaValida,
    ingredients: ['   '],
  };

  const resultado = criarReceitaSchema.safeParse(dados);

  assert.equal(resultado.success, false);
  });

  test('deve rejeitar etapas vazias no modo de preparo', () => {
    const dados = {
      ...receitaValida,
      steps: ['Misturar os ingredientes', ''],
    };

    const resultado = criarReceitaSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });

  test('deve aceitar uma receita utilizando apenas o campo etiqueta', () => {
  const dados = {
    ...receitaValida,
    etiquetas: undefined,
    etiqueta: ['Sobremesa'],
  };

  const resultado = criarReceitaSchema.safeParse(dados);

  assert.equal(resultado.success, true);
  });

  test('deve rejeitar uma lista de etiquetas vazia', () => {
    const dados = {
      ...receitaValida,
      etiquetas: [],
      etiqueta: undefined,
    };

    const resultado = criarReceitaSchema.safeParse(dados);

    assert.equal(resultado.success, false);
  });
});
