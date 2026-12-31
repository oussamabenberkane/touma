import type { FieldErrors } from "@/lib/content/schemas";

export type ActionResult<T = object> =
  | ({ ok: true } & T)
  | { ok: false; message: string; errors?: FieldErrors };

export const failure = (message: string, errors?: FieldErrors): ActionResult<never> => ({ ok: false, message, errors });
