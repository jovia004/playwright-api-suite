import { z } from 'zod';

export const LoginSchema = z.object({
  id: z.number().int(),
  username: z.string(),
  email: z.email(),
  accessToken: z.string().min(20),
  refreshToken: z.string().min(20),
});

export const MeSchema = z.object({
  id: z.number().int(),
  username: z.string(),
  email: z.email(),
});

export const ProductSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  price: z.number().nonnegative(),
  category: z.string(),
});

export const ProductPageSchema = z.object({
  products: z.array(ProductSchema),
  total: z.number().int(),
  skip: z.number().int(),
  limit: z.number().int(),
});

export const MessageSchema = z.object({ message: z.string() });
