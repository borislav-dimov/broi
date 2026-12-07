import { z } from 'zod';

// Messages are translation keys, resolved in the UI.
const email = z.string().trim().toLowerCase().email('validation.email');
const password = z.string().min(8, 'validation.passwordLength').max(72, 'validation.passwordLength');

export const signInSchema = z.object({ email, password: z.string().min(1, 'validation.required') });
export const signUpSchema = z.object({ email, password });
export const forgotSchema = z.object({ email });
export const resetSchema = z
  .object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: 'validation.passwordMatch', path: ['confirm'] });
