import { after, test, mock } from 'node:test';
import { strict as assert } from 'node:assert';
import nodemailer from 'nodemailer';

import mailConfig from '../../src/config/mail.ts';
import SendMail from '../../src/services/SendMail.ts';

const ENV_KEYS = ['NODE_ENV', 'EMAIL_HOST', 'EMAIL_PORT', 'EMAIL_SECURE', 'EMAIL_USER', 'EMAIL_PASS'] as const;
const originalEnv = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));

function setEnv(values: Partial<Record<typeof ENV_KEYS[number], string | undefined>>) {
  for (const key of ENV_KEYS) {
    const value = values[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

after(() => {
  setEnv(originalEnv);
});

test('mailConfig lê variáveis do ambiente fora de development', async () => {
  setEnv({
    NODE_ENV: 'test',
    EMAIL_HOST: 'smtp.example.test',
    EMAIL_PORT: '2525',
    EMAIL_SECURE: 'true',
    EMAIL_USER: 'receitoteca',
    EMAIL_PASS: 'senha-ficticia',
  });

  assert.deepEqual(await mailConfig(), {
    host: 'smtp.example.test',
    port: 2525,
    secure: true,
    auth: { user: 'receitoteca', pass: 'senha-ficticia' },
  });

  setEnv({ NODE_ENV: 'test', EMAIL_SECURE: 'yes' });
  const semConfig = await mailConfig();
  assert.equal(semConfig.host, undefined);
  assert.equal(Number.isNaN(semConfig.port), true);
  assert.equal(semConfig.secure, false);
});

test('mailConfig usa conta de teste quando NODE_ENV é development', async () => {
  setEnv({ NODE_ENV: 'development' });
  const createTestAccount = mock.method(nodemailer, 'createTestAccount', async () => ({
    smtp: { host: 'smtp.test.invalid', port: 1025, secure: true },
    user: 'test-user',
    pass: 'test-pass',
  } as Awaited<ReturnType<typeof nodemailer.createTestAccount>>));

  try {
    assert.deepEqual(await mailConfig(), {
      host: 'smtp.test.invalid',
      port: 1025,
      secure: true,
      auth: { user: 'test-user', pass: 'test-pass' },
    });
    assert.equal(createTestAccount.mock.callCount(), 1);
  } finally {
    createTestAccount.mock.restore();
  }
});

test('SendMail não cria transporter quando SMTP não está configurado', async () => {
  setEnv({ NODE_ENV: 'test', EMAIL_HOST: '' });
  const warning = mock.method(console, 'warn', () => {});
  const createTransport = mock.method(nodemailer, 'createTransport', () => {
    throw new Error('não deveria criar transporter');
  });

  try {
    await SendMail.createNewUser('chef@example.test');
    assert.equal(warning.mock.callCount(), 1);
    assert.match(String(warning.mock.calls[0].arguments[0]), /chef@example\.test/);
    assert.equal(createTransport.mock.callCount(), 0);
  } finally {
    warning.mock.restore();
    createTransport.mock.restore();
  }
});

test('SendMail envia mensagem por transporter simulado sem rede externa', async () => {
  setEnv({
    NODE_ENV: 'test',
    EMAIL_HOST: 'smtp.example.test',
    EMAIL_PORT: '2525',
    EMAIL_SECURE: 'false',
    EMAIL_USER: 'receitoteca',
    EMAIL_PASS: 'senha-ficticia',
  });
  let mensagemEnviada: unknown;
  const transporter = {
    sendMail: async (message: unknown) => {
      mensagemEnviada = message;
      return { messageId: 'message-test' };
    },
  };
  const createTransport = mock.method(nodemailer, 'createTransport', () => transporter as never);

  try {
    await SendMail.createNewUser('chef@example.test');

    assert.equal(createTransport.mock.callCount(), 1);
    assert.deepEqual(mensagemEnviada, {
      from: 'noreply@receitoteca.dev',
      to: 'chef@example.test',
      subject: 'Conta criada no Receitoteca',
      text: 'Conta criada com sucesso. Aproveite a infinidade de receitas que o Receitoteca tem a oferecer!',
      html: '<h1>Conta criada com sucesso.</h1><p>Aproveite a infinidade de receitas que o Receitoteca tem a oferecer!</p>',
    });
  } finally {
    createTransport.mock.restore();
  }
});

test('SendMail registra URL de preview em development', async () => {
  setEnv({ NODE_ENV: 'development' });
  const createTestAccount = mock.method(nodemailer, 'createTestAccount', async () => ({
    smtp: { host: 'smtp.test.invalid', port: 1025, secure: false },
    user: 'test-user',
    pass: 'test-pass',
  } as Awaited<ReturnType<typeof nodemailer.createTestAccount>>));
  const createTransport = mock.method(nodemailer, 'createTransport', () => ({
    sendMail: async () => ({ messageId: 'preview-id' }),
  } as never));
  const getTestMessageUrl = mock.method(nodemailer, 'getTestMessageUrl', () => 'https://preview.example.test/mail');
  const output = mock.method(console, 'log', () => {});

  try {
    await SendMail.createNewUser('chef@example.test');

    assert.equal(createTestAccount.mock.callCount(), 1);
    assert.equal(createTransport.mock.callCount(), 1);
    assert.match(String(output.mock.calls[0].arguments[0]), /https:\/\/preview\.example\.test\/mail/);
  } finally {
    createTestAccount.mock.restore();
    createTransport.mock.restore();
    getTestMessageUrl.mock.restore();
    output.mock.restore();
  }
});