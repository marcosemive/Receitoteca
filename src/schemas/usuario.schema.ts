import { z } from 'zod';


const senhaSchema = z
  .string()
  .min(6, 'senha deve ter no mínimo 6 caracteres')
  .regex(/[0-9]/, 'senha deve conter ao menos 1 dígito')
  .regex(/[a-z]/, 'senha deve conter ao menos 1 letra minúscula')
  .regex(/[A-Z]/, 'senha deve conter ao menos 1 letra maiúscula')
  .regex(/[!@#$]/, 'senha deve conter ao menos 1 caractere especial (! @ # $)');

export const cadastroSchema = z.object({
  nome: z
    .string({ message: 'nome é obrigatório' })
    .trim()
    .min(2, 'nome deve ter no mínimo 2 caracteres'),
  email: z
    .string({ message: 'e-mail é obrigatório' })
    .trim()
    .toLowerCase()
    .email('E-mail em formato inválido'),
  senha: senhaSchema,
});

export const loginSchema = z.object({
  email: z
    .string({ message: 'e-mail é obrigatório' })
    .trim()
    .toLowerCase()
    .email('E-mail em formato inválido'),
  
  senha: z.string({ message: 'senha é obrigatória' }).min(1, 'senha é obrigatória'),
});

export type CadastroInput = z.infer<typeof cadastroSchema>;
export type LoginInput = z.infer<typeof loginSchema>;