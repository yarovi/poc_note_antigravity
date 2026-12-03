import { NextRequest } from "next/server";
import { SupabaseNoteRepository } from "@/lib/notes/repository";
import { NotesService } from "@/lib/notes/service";
import { updateNoteSchema, zodIssuesToFieldErrors } from "@/lib/notes/schemas";
import {
  okResponse,
  noContentResponse,
  validationErrorResponse,
  badRequestResponse,
  notFoundResponse,
  internalErrorResponse,
} from "@/lib/http/responses";
import { requireBasicAuth } from "@/lib/auth/basicAuth";

function getService() {
  return new NotesService(new SupabaseNoteRepository());
}

// GET /api/notes/[id]
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResp = requireBasicAuth(req);
  if (authResp) return authResp;

  const { id } = await params;
  try {
    const service = getService();
    const note = await service.getNote(id);
    if (!note) return notFoundResponse(req.nextUrl.pathname);
    return okResponse(note);
  } catch (err) {
    console.error("[GET /api/notes/[id]]", err);
    return internalErrorResponse(req.nextUrl.pathname);
  }
}

// PUT /api/notes/[id]
export async function PUT(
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

  const parsed = updateNoteSchema.safeParse(body);
  if (!parsed.success) {
    return validationErrorResponse(
      req.nextUrl.pathname,
      zodIssuesToFieldErrors(parsed.error.issues)
    );
  }

  try {
    const service = getService();
    const note = await service.updateNote(id, parsed.data);
    if (!note) return notFoundResponse(req.nextUrl.pathname);
    return okResponse(note);
  } catch (err) {
    console.error("[PUT /api/notes/[id]]", err);
    return internalErrorResponse(req.nextUrl.pathname);
  }
}

// DELETE /api/notes/[id]
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResp = requireBasicAuth(req);
  if (authResp) return authResp;

  const { id } = await params;
  try {
    const service = getService();
    const deleted = await service.deleteNote(id);
    if (!deleted) return notFoundResponse(req.nextUrl.pathname);
    return noContentResponse();
  } catch (err) {
    console.error("[DELETE /api/notes/[id]]", err);
    return internalErrorResponse(req.nextUrl.pathname);
  }
}
