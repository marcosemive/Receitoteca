import Receita from '@/models/receita.js';
import type { ReceitaCreateInput, ReceitaUpdateInput } from '@/types/Receita.js';

export async function listarReceitas(options?: { page?: number; limit?: number; busca?: string }) {
  return await Receita.read(options);
}

export async function obterReceita(id: number) {
  return await Receita.readById(id);
}

export async function obterReceitasUsuario(usuarioId: number) {
  return await Receita.readByUsuario(usuarioId);
}

export async function criarReceita(data: ReceitaCreateInput) {
  return await Receita.create(data);
}

export async function atualizarReceita(data: ReceitaUpdateInput) {
  return await Receita.update(data);
}
export async function deletarReceita(id: number, usuarioId: number) {
  return await Receita.remove(id, usuarioId);
}