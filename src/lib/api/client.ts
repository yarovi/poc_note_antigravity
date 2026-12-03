import type { Note, NoteCategory, NoteStatus } from "@/lib/notes/types";

export interface ApiProblemError {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  errors?: Record<string, string>;
}

export class ApiError extends Error {
  constructor(public readonly problem: ApiProblemError) {
    super(problem.detail || problem.title);
  }
}

async function parseError(resp: Response, url: string): Promise<ApiError> {
  let problem: ApiProblemError;
  try {
    const ct = resp.headers.get("Content-Type") ?? "";
    if (ct.includes("json")) {
      problem = (await resp.json()) as ApiProblemError;
    } else {
      problem = {
        type: "about:blank",
        title: "Error",
        status: resp.status,
        detail: `Error ${resp.status} en ${url}`,
        instance: url,
      };
    }
  } catch {
    problem = {
      type: "about:blank",
      title: "Error",
      status: resp.status,
      detail: `Error ${resp.status} en ${url}`,
      instance: url,
    };
  }
  return new ApiError(problem);
}

export async function fetchNotes(params?: {
  status?: NoteStatus;
  category?: NoteCategory;
  q?: string;
}): Promise<Note[]> {
  const url = new URL("/api/notes", window.location.origin);
  if (params?.status) url.searchParams.set("status", params.status);
  if (params?.category) url.searchParams.set("category", params.category);
  if (params?.q) url.searchParams.set("q", params.q);

  const resp = await fetch(url.toString());
  if (!resp.ok) throw await parseError(resp, url.toString());
  return resp.json() as Promise<Note[]>;
}

export async function fetchNote(id: string): Promise<Note> {
  const url = `/api/notes/${id}`;
  const resp = await fetch(url);
  if (!resp.ok) throw await parseError(resp, url);
  return resp.json() as Promise<Note>;
}

export async function createNote(input: {
  title: string;
  content: string;
  category: NoteCategory;
}): Promise<Note> {
  const url = "/api/notes";
  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!resp.ok) throw await parseError(resp, url);
  return resp.json() as Promise<Note>;
}

export async function updateNote(
  id: string,
  input: { title: string; content: string; category: NoteCategory }
): Promise<Note> {
  const url = `/api/notes/${id}`;
  const resp = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!resp.ok) throw await parseError(resp, url);
  return resp.json() as Promise<Note>;
}

export async function updateNoteStatus(id: string, status: NoteStatus): Promise<Note> {
  const url = `/api/notes/${id}/status`;
  const resp = await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!resp.ok) throw await parseError(resp, url);
  return resp.json() as Promise<Note>;
}

export async function deleteNote(id: string): Promise<void> {
  const url = `/api/notes/${id}`;
  const resp = await fetch(url, { method: "DELETE" });
  if (!resp.ok) throw await parseError(resp, url);
}
