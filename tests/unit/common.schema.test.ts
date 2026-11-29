import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import {
  numeroPositivo,
  nonEmptyStringSchema,
  idParamSchema,
} from '../../src/schemas/common.schema.ts';

describe('numeroPositivo', () => {
  const schema = numeroPositivo('valor');

  test('deve aceitar um número inteiro positivo', () => {
    const resultado = schema.safeParse(10);

    assert.equal(resultado.success, true);
  });

  test('deve aceitar um número positivo informado como texto', () => {
    const resultado = schema.safeParse('25');

    assert.equal(resultado.success, true);

    if (resultado.success) {
      assert.equal(resultado.data, 25);
    }
  });

  test('deve rejeitar zero', () => {
    const resultado = schema.safeParse(0);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar números negativos', () => {
    const resultado = schema.safeParse(-5);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar números decimais', () => {
    const resultado = schema.safeParse(2.5);

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar textos não numéricos', () => {
    const resultado = schema.safeParse('abc');

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar valores vazios', () => {
    const resultado = schema.safeParse('');

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar valores ausentes', () => {
    const resultado = schema.safeParse(undefined);

    assert.equal(resultado.success, false);
  });
});

describe('nonEmptyStringSchema', () => {
  const schema = nonEmptyStringSchema('nome');

  test('deve aceitar um texto válido', () => {
    const resultado = schema.safeParse('João');

    assert.equal(resultado.success, true);
  });

  test('deve rejeitar uma string vazia', () => {
    const resultado = schema.safeParse('');

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar uma string contendo apenas espaços', () => {
    const resultado = schema.safeParse('   ');

    assert.equal(resultado.success, false);
  });

  test('deve remover espaços no início e no fim do texto', () => {
    const resultado = schema.safeParse('  João  ');

    assert.equal(resultado.success, true);

    if (resultado.success) {
      assert.equal(resultado.data, 'João');
    }
  });

  test('deve rejeitar um valor ausente', () => {
    const resultado = schema.safeParse(undefined);

    assert.equal(resultado.success, false);
  });
});

describe('idParamSchema', () => {
  test('deve aceitar um ID positivo', () => {
    const resultado = idParamSchema.safeParse({ id: 10 });

    assert.equal(resultado.success, true);
  });

  test('deve rejeitar um ID igual a zero', () => {
    const resultado = idParamSchema.safeParse({ id: 0 });

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar um ID negativo', () => {
    const resultado = idParamSchema.safeParse({ id: -1 });

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar um objeto sem ID', () => {
    const resultado = idParamSchema.safeParse({});

    assert.equal(resultado.success, false);
  });
});
