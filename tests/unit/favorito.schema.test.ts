import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import { receitaIdParamSchema } from '../../src/schemas/favorito.schema.ts';

describe('receitaIdParamSchema', () => {
  test('deve aceitar um ID de receita válido', () => {
    const resultado = receitaIdParamSchema.safeParse({
      receita_id: 10,
    });

    assert.equal(resultado.success, true);
  });

  test('deve aceitar um ID informado como texto numérico', () => {
    const resultado = receitaIdParamSchema.safeParse({
      receita_id: '10',
    });

    assert.equal(resultado.success, true);

    if (resultado.success) {
      assert.equal(resultado.data.receita_id, 10);
    }
  });

  test('deve rejeitar um ID igual a zero', () => {
    const resultado = receitaIdParamSchema.safeParse({
      receita_id: 0,
    });

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar um ID negativo', () => {
    const resultado = receitaIdParamSchema.safeParse({
      receita_id: -5,
    });

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar um ID decimal', () => {
    const resultado = receitaIdParamSchema.safeParse({
      receita_id: 2.5,
    });

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar um ID não numérico', () => {
    const resultado = receitaIdParamSchema.safeParse({
      receita_id: 'abc',
    });

    assert.equal(resultado.success, false);
  });

  test('deve rejeitar um parâmetro sem ID', () => {
    const resultado = receitaIdParamSchema.safeParse({});

    assert.equal(resultado.success, false);
  });
});
