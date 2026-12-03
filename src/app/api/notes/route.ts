import { NextRequest } from "next/server";
import { SupabaseNoteRepository } from "@/lib/notes/repository";
import { NotesService } from "@/lib/notes/service";
import {
  createNoteSchema,
  noteQuerySchema,
  zodIssuesToFieldErrors,
} from "@/lib/notes/schemas";
import {
  okResponse,
  createdResponse,
  validationErrorResponse,
  badRequestResponse,
  internalErrorResponse,
} from "@/lib/http/responses";
import { requireBasicAuth } from "@/lib/auth/basicAuth";

function getService() {
  return new NotesService(new SupabaseNoteRepository());
}

// GET /api/notes — lista notas, devuelve Note[] directamente
export async function GET(req: NextRequest) {
  const authResp = requireBasicAuth(req);
  if (authResp) return authResp;

  const params = Object.fromEntries(req.nextUrl.searchParams);
  const parsed = noteQuerySchema.safeParse(params);

  if (!parsed.success) {
    return validationErrorResponse(
      req.nextUrl.pathname,
      zodIssuesToFieldErrors(parsed.error.issues)
    );
  }

  try {
    const service = getService();
    const notes = await service.listNotes(parsed.data);
    return okResponse(notes);
  } catch (err) {
    console.error("[GET /api/notes]", err);
    return internalErrorResponse(req.nextUrl.pathname);
  }
}

// POST /api/notes — crea nota
export async function POST(req: NextRequest) {
  const authResp = requireBasicAuth(req);
  if (authResp) return authResp;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return badRequestResponse(req.nextUrl.pathname, "El cuerpo de la solicitud no es JSON válido.");
  }

  const parsed = createNoteSchema.safeParse(body);
  if (!parsed.success) {
    return validationErrorResponse(
      req.nextUrl.pathname,
      zodIssuesToFieldErrors(parsed.error.issues)
    );
  }

  try {
    const service = getService();
    const note = await service.createNote(parsed.data);
    return createdResponse(note);
  } catch (err) {
    console.error("[POST /api/notes]", err);
    return internalErrorResponse(req.nextUrl.pathname);
  }
}
