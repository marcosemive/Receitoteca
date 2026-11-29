import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { Express } from 'express';

export type Papel = 'chef' | 'usuario';

// E-mail único por chamada: a suíte pode rodar N vezes sem conflito (409)
export function novoCadastro() {
  const id = randomUUID().slice(0, 8);
  return { nome: `Teste ${id}`, email: `teste-${id}@exemplo.com`, senha: 'Senha@123' };
}

export function receitaValida(sobrescrever: Record<string, unknown> = {}) {
  return {
    img: 'uploads/bolo.jpg',
    title: `Bolo de cenoura ${randomUUID().slice(0, 6)}`,
    time: 40,
    servings: 8,
    ingredients: ['Farinha', 'Açúcar', 'Cenoura'],
    steps: ['Misturar', 'Assar'],
    etiquetas: ['Doce'],
    ...sobrescrever,
  };
}

// Cadastra (a API já devolve o token no cadastro) e devolve tudo que o teste precisa
export async function criarConta(app: Express, papel: Papel) {
  const dados = novoCadastro();
  const res = await request(app).post(`/api/auth/${papel}/cadastro`).send(dados);
  if (res.status !== 201) {
    throw new Error(`Falha ao criar conta de teste (${res.status}): ${JSON.stringify(res.body)}`);
  }
  return { ...dados, id: res.body[papel].id as number, token: res.body.token as string };
}

// Imita o authHeaders() do front (public/js/api.js): o middleware validarContentType
// rejeita POST/PUT sem Content-Type JSON, mesmo quando não há corpo (ex.: favoritar).
export const bearer = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});
