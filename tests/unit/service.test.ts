import { describe, it, expect, beforeEach } from "vitest";
import { NotesService } from "@/lib/notes/service";
import { InMemoryNoteRepository } from "@/lib/notes/repository.mock";

let repo: InMemoryNoteRepository;
let service: NotesService;

beforeEach(() => {
  repo = new InMemoryNoteRepository();
  service = new NotesService(repo);
});

describe("createNote", () => {
  it("crea una nota con estado ACTIVE (RN-06)", async () => {
    const note = await service.createNote({ title: "Titulo", content: "Contenido", category: "PERSONAL" });
    expect(note.status).toBe("ACTIVE");
    expect(note.id).toBeTruthy();
    expect(note.createdAt).toBeTruthy();
    expect(note.updatedAt).toBeTruthy();
  });
});

describe("listNotes", () => {
  it("devuelve solo ACTIVE por defecto (sin status)", async () => {
    await service.createNote({ title: "Activa", content: "c", category: "PERSONAL" });
    const created = await service.createNote({ title: "Para archivar", content: "c", category: "WORK" });
    await repo.updateStatus(created.id, "ARCHIVED");

    const notes = await service.listNotes({});
    expect(notes.every((n) => n.status === "ACTIVE")).toBe(true);
    expect(notes.some((n) => n.title === "Activa")).toBe(true);
  });

  it("filtra por ARCHIVED correctamente", async () => {
    const n = await service.createNote({ title: "Archivar", content: "c", category: "STUDY" });
    await repo.updateStatus(n.id, "ARCHIVED");

    const notes = await service.listNotes({ status: "ARCHIVED" });
    expect(notes.length).toBe(1);
    expect(notes[0].status).toBe("ARCHIVED");
  });

  it("busca sin distinguir mayúsculas/minúsculas en título (RN-12)", async () => {
    await service.createNote({ title: "JavaScript Avanzado", content: "c", category: "STUDY" });
    const results = await service.listNotes({ q: "javascript" });
    expect(results.length).toBe(1);
  });

  it("busca sin distinguir mayúsculas/minúsculas en contenido (RN-12)", async () => {
    await service.createNote({ title: "t", content: "Supabase es rápido", category: "WORK" });
    const results = await service.listNotes({ q: "SUPABASE" });
    expect(results.length).toBe(1);
  });

  it("combina filtros status + category + q (RN-13)", async () => {
    await service.createNote({ title: "JS", content: "javascript", category: "STUDY" });
    await service.createNote({ title: "JS", content: "javascript", category: "WORK" });
    const results = await service.listNotes({ status: "ACTIVE", category: "STUDY", q: "java" });
    expect(results.length).toBe(1);
    expect(results[0].category).toBe("STUDY");
  });

  it("q vacío no filtra nada", async () => {
    await service.createNote({ title: "A", content: "a", category: "PERSONAL" });
    await service.createNote({ title: "B", content: "b", category: "PERSONAL" });
    const results = await service.listNotes({ q: "" });
    expect(results.length).toBe(2);
  });

  it("ordena por updatedAt descendente; en empate, por id descendente (RN-15)", async () => {
    // Creamos notas con la misma fecha de actualización vía mock
    const fixedTime = "2024-01-01T10:00:00.000Z";
    // Forzamos el tiempo usando notas directamente en el repo mock
    repo["notes"] = [
      { id: "note-b", title: "B", content: "b", category: "PERSONAL", status: "ACTIVE", createdAt: fixedTime, updatedAt: fixedTime },
      { id: "note-a", title: "A", content: "a", category: "PERSONAL", status: "ACTIVE", createdAt: fixedTime, updatedAt: fixedTime },
    ];
    const notes = await service.listNotes({});
    expect(notes[0].id).toBe("note-b"); // id desc en empate
    expect(notes[1].id).toBe("note-a");
  });
});

describe("updateNote", () => {
  it("preserva createdAt y no modifica status (RN-08)", async () => {
    const original = await service.createNote({ title: "Original", content: "c", category: "PERSONAL" });
    const updated = await service.updateNote(original.id, { title: "Nuevo", content: "nc", category: "WORK" });
    expect(updated?.createdAt).toBe(original.createdAt);
    expect(updated?.status).toBe("ACTIVE");
    expect(updated?.category).toBe("WORK");
  });

  it("devuelve null para nota inexistente", async () => {
    const result = await service.updateNote("no-existe", { title: "t", content: "c", category: "PERSONAL" });
    expect(result).toBeNull();
  });
});

describe("updateNoteStatus", () => {
  it("cambia de ACTIVE a ARCHIVED y actualiza updatedAt (RN-09)", async () => {
    const note = await service.createNote({ title: "t", content: "c", category: "PERSONAL" });
    const originalUpdated = note.updatedAt;
    // Pequeña espera para garantizar diferencia de timestamp
    await new Promise((r) => setTimeout(r, 5));
    const updated = await service.updateNoteStatus(note.id, "ARCHIVED");
    expect(updated?.status).toBe("ARCHIVED");
    expect(updated?.updatedAt).not.toBe(originalUpdated);
  });

  it("es idempotente: si ya tiene el estado solicitado, no modifica updatedAt", async () => {
    const note = await service.createNote({ title: "t", content: "c", category: "PERSONAL" });
    const result = await service.updateNoteStatus(note.id, "ACTIVE");
    expect(result?.status).toBe("ACTIVE");
    expect(result?.updatedAt).toBe(note.updatedAt);
  });

  it("devuelve null para nota inexistente", async () => {
    const result = await service.updateNoteStatus("no-existe", "ARCHIVED");
    expect(result).toBeNull();
  });
});

describe("deleteNote", () => {
  it("elimina definitivamente la nota (RN-10)", async () => {
    const note = await service.createNote({ title: "t", content: "c", category: "PERSONAL" });
    const deleted = await service.deleteNote(note.id);
    expect(deleted).toBe(true);
    const found = await service.getNote(note.id);
    expect(found).toBeNull();
  });

  it("devuelve false para nota inexistente", async () => {
    expect(await service.deleteNote("no-existe")).toBe(false);
  });
});
