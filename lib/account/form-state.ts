/** What a settings form's server action answers. `field` names the input to point the error at. */
export type FormState = { ok: true; message: string } | { ok: false; error: string; field?: string };
