import { useState } from 'react';
import type { z } from 'zod';
import type { TKey } from '@/lib/i18n';

type Errors<T> = Partial<Record<keyof T, TKey>>;

/** Minimal Zod-backed form state: validates on submit, then live after the first attempt. */
export function useForm<T extends Record<string, string>, O>(schema: z.ZodType<O, T>, initial: T) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Errors<T>>({});
  const [submitted, setSubmitted] = useState(false);

  const validate = (v: T) => {
    const r = schema.safeParse(v);
    const next: Errors<T> = {};
    if (!r.success) {
      for (const issue of r.error.issues) {
        const k = issue.path[0] as keyof T;
        next[k] ??= issue.message as TKey;
      }
    }
    setErrors(next);
    return r.success ? r.data : null;
  };

  return {
    values,
    errors,
    set: (k: keyof T) => (text: string) => {
      const v = { ...values, [k]: text };
      setValues(v);
      if (submitted) validate(v);
    },
    submit: () => {
      setSubmitted(true);
      return validate(values);
    },
  };
}
