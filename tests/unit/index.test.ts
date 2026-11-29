import '../helpers/test-env.ts';

import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

import app from '../../src/app.ts';

test('entrypoint inicia o servidor na porta configurada sem abrir socket no teste', async () => {
  let callbackExecutado = false;
  const listen = mock.method(app, 'listen', (port: number, callback?: () => void) => {
    assert.equal(port, 3000);
    callback?.();
    return {} as any;
  });
  const log = mock.method(console, 'log', () => {});

  try {
    await import('../../src/index.ts');

    assert.equal(listen.mock.callCount(), 1);
    callbackExecutado = typeof listen.mock.calls[0].arguments[1] === 'function';
    assert.equal(callbackExecutado, true);
    assert.equal(log.mock.callCount(), 1);
    assert.match(String(log.mock.calls[0].arguments[0]), /Server is running on port 3000/);
  } finally {
    listen.mock.restore();
    log.mock.restore();
  }
});