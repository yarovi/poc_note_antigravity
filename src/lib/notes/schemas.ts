import { z } from "zod";
import {
  NOTE_CATEGORIES,
  NOTE_STATUSES,
  TITLE_MIN_LENGTH,
  TITLE_MAX_LENGTH,
  CONTENT_MIN_LENGTH,
  CONTENT_MAX_LENGTH,
} from "./constants";

// Campo de título: trim() antes de validar longitud y persistir (RN-02, RN-04)
const titleField = z
  .string({ error: "El título es obligatorio." })
  .trim()
  .min(TITLE_MIN_LENGTH, "El título es obligatorio.")
  .max(TITLE_MAX_LENGTH, `El título no puede superar ${TITLE_MAX_LENGTH} caracteres.`);

// Campo de contenido: trim() antes de validar longitud y persistir (RN-03, RN-04)
const contentField = z
  .string({ error: "El contenido es obligatorio." })
  .trim()
  .min(CONTENT_MIN_LENGTH, "El contenido es obligatorio.")
  .max(CONTENT_MAX_LENGTH, `El contenido no puede superar ${CONTENT_MAX_LENGTH} caracteres.`);

// Campo de categoría (RN-05)
const categoryField = z.enum(NOTE_CATEGORIES, {
  error: "La categoría no es válida.",
});

// Campo de estado
const statusField = z.enum(NOTE_STATUSES, {
  error: "El estado no es válido.",
});

// Schema para POST /api/notes — strict() rechaza campos no autorizados
export const createNoteSchema = z
  .object({
    title: titleField,
    content: contentField,
    category: categoryField,
  })
  .strict();

// Schema para PUT /api/notes/[id] — strict() rechaza campos no autorizados
export const updateNoteSchema = z
  .object({
    title: titleField,
    content: contentField,
    category: categoryField,
  })
  .strict();

// Schema para PATCH /api/notes/[id]/status — strict() rechaza campos no autorizados
export const updateNoteStatusSchema = z
  .object({
    status: statusField,
  })
  .strict();

// Schema para parámetros de consulta GET /api/notes
export const noteQuerySchema = z.object({
  status: statusField.optional(),
  category: categoryField.optional(),
  q: z.string().trim().optional(),
});

export function zodIssuesToFieldErrors(issues: z.ZodIssue[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    if (issue.code === "unrecognized_keys" && "keys" in issue && Array.isArray(issue.keys)) {
      for (const extraKey of issue.keys) {
        const k = String(extraKey);
        if (!(k in errors)) {
          errors[k] = "Campo no autorizado.";
        }
      }
      continue;
    }
    const key = issue.path.join(".") || "body";
    if (!(key in errors)) {
      errors[key] = issue.message;
    }
  }
  return errors;
}

export type CreateNoteSchema = z.infer<typeof createNoteSchema>;
export type UpdateNoteSchema = z.infer<typeof updateNoteSchema>;
export type UpdateNoteStatusSchema = z.infer<typeof updateNoteStatusSchema>;
export type NoteQuerySchema = z.infer<typeof noteQuerySchema>;
