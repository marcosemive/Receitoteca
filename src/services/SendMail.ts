import nodemailer from 'nodemailer';

import mailConfig from '@/config/mail.ts';


async function createNewUser(to: string) {
  const config = await mailConfig();

  if (!config.host) {
    console.warn(`SMTP nao configurado: e-mail de boas-vindas para ${to} nao enviado.`);
    return;
  }

  const transporter = nodemailer.createTransport(config);

  const info = await transporter.sendMail({
    from: 'noreply@receitoteca.dev',
    to,
    subject: 'Conta criada no Receitoteca',
    
    text: 'Conta criada com sucesso. Aproveite a infinidade de receitas que o Receitoteca tem a oferecer!',
    html: '<h1>Conta criada com sucesso.</h1><p>Aproveite a infinidade de receitas que o Receitoteca tem a oferecer!</p>',
  });

  if (process.env.NODE_ENV === 'development') {
    console.log(`Send email: ${nodemailer.getTestMessageUrl(info)}`);
  }
}

export default { createNewUser };