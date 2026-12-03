import { NextRequest } from "next/server";
import { SupabaseNoteRepository } from "@/lib/notes/repository";
import { NotesService } from "@/lib/notes/service";
import { updateNoteStatusSchema, zodIssuesToFieldErrors } from "@/lib/notes/schemas";
import {
  okResponse,
  validationErrorResponse,
  badRequestResponse,
  notFoundResponse,
  internalErrorResponse,
} from "@/lib/http/responses";
import { requireBasicAuth } from "@/lib/auth/basicAuth";

function getService() {
  return new NotesService(new SupabaseNoteRepository());
}

// PATCH /api/notes/[id]/status
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResp = requireBasicAuth(req);
  if (authResp) return authResp;

  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return badRequestResponse(req.nextUrl.pathname, "El cuerpo de la solicitud no es JSON válido.");
  }

  const parsed = updateNoteStatusSchema.safeParse(body);
  if (!parsed.success) {
    return validationErrorResponse(
      req.nextUrl.pathname,
      zodIssuesToFieldErrors(parsed.error.issues)
    );
  }

  try {
    const service = getService();
    const note = await service.updateNoteStatus(id, parsed.data.status);
    if (!note) return notFoundResponse(req.nextUrl.pathname);
    return okResponse(note);
  } catch (err) {
    console.error("[PATCH /api/notes/[id]/status]", err);
    return internalErrorResponse(req.nextUrl.pathname);
  }
}
