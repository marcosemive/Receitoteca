import { z } from 'zod';



export const numeroPositivo = (campo: string) =>
  z.coerce
    .number({ message: `${campo} deve ser um número` })
    .int(`${campo} deve ser um número inteiro`)
    .positive(`${campo} deve ser maior que zero`);

export const nonEmptyStringSchema = (campo: string) =>
  z.string({ message: `${campo} é obrigatório` }).trim().min(1, `${campo} é obrigatório`);



export const idParamSchema = z.object({
  id: numeroPositivo('id'),
});

export type IdParamInput = z.infer<typeof idParamSchema>;