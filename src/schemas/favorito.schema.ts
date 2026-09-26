import { z } from 'zod';
import { numeroPositivo } from '@/schemas/common.schema.js';

export const receitaIdParamSchema = z.object({
  receita_id: numeroPositivo('receita_id'),
});

export type ReceitaIdParamInput = z.infer<typeof receitaIdParamSchema>;