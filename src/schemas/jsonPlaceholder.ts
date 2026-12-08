import { z } from 'zod';

export const PostSchema = z.object({
  userId: z.number().int(),
  id: z.number().int(),
  title: z.string(),
  body: z.string(),
});
export type Post = z.infer<typeof PostSchema>;

export const CommentSchema = z.object({
  postId: z.number().int(),
  id: z.number().int(),
  name: z.string(),
  email: z.email(),
  body: z.string(),
});

export const UserSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  username: z.string(),
  email: z.email(),
  address: z.object({
    street: z.string(),
    city: z.string(),
    zipcode: z.string(),
    geo: z.object({ lat: z.string(), lng: z.string() }),
  }),
  company: z.object({ name: z.string() }),
});

export const TodoSchema = z.object({
  userId: z.number().int(),
  id: z.number().int(),
  title: z.string(),
  completed: z.boolean(),
});
