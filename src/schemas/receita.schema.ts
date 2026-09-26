import { z } from 'zod';
import { numeroPositivo, idParamSchema } from '@/schemas/common.schema.js';

const listaDeStrings = (campo: string) =>
  z.array(z.string().trim().min(1, `${campo} não pode conter itens vazios`), {
    message: `${campo} deve ser uma lista de textos`,
  }).min(1, `${campo} deve conter pelo menos um item`);

export const criarReceitaSchema = z.object({
  img: z.string({ message: 'imagem é obrigatória' }).trim().min(1, 'imagem é obrigatória'),
  title: z.string({ message: 'título é obrigatório' }).trim().min(2, 'título deve ter no mínimo 2 caracteres'),
  time: numeroPositivo('tempo de preparo'),
  servings: numeroPositivo('porções'),
  ingredients: listaDeStrings('ingredientes'),
  steps: listaDeStrings('modo de preparo'),
  etiquetas: listaDeStrings('etiquetas').optional(),
  etiqueta: listaDeStrings('etiqueta').optional(),
  usuario_email: z.string().email('e-mail em formato inválido').optional(),
}).refine((data) => data.etiquetas || data.etiqueta, {
  message: 'etiquetas é obrigatório e não pode estar vazio',
  path: ['etiquetas'],
});

export const atualizarReceitaSchema = criarReceitaSchema;


export { idParamSchema };

export const listarReceitasQuerySchema = z.object({
  page: numeroPositivo('page').optional().default(1),
  limit: numeroPositivo('limit').max(50, 'limit não pode passar de 50').optional().default(12),
  busca: z.string().trim().min(1, 'busca não pode ser vazia').optional(),
});

export type CriarReceitaInput = z.infer<typeof criarReceitaSchema>;
export type IdParamInput = z.infer<typeof idParamSchema>;
export type ListarReceitasQueryInput = z.infer<typeof listarReceitasQuerySchema>;