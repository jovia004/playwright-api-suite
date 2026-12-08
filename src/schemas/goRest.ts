import { z } from 'zod';

export const GoRestUserSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  email: z.email(),
  gender: z.enum(['male', 'female']),
  status: z.enum(['active', 'inactive']),
});
export type GoRestUser = z.infer<typeof GoRestUserSchema>;

export const ValidationErrorsSchema = z.array(z.object({ field: z.string(), message: z.string() }));
