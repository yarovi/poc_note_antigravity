import type { NoteRepository } from "./repository.interface";
import type { Note, NoteCategory, NoteStatus } from "./types";
import { DEFAULT_STATUS } from "./constants";

// Ordenamiento: updatedAt desc, en empate id desc (RN-15)
function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => {
    const timeDiff = new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    if (timeDiff !== 0) return timeDiff;
    return b.id.localeCompare(a.id);
  });
}

export class NotesService {
  constructor(private readonly repo: NoteRepository) {}

  async createNote(input: {
    title: string;
    content: string;
    category: NoteCategory;
  }): Promise<Note> {
    return this.repo.create(input);
  }

  async listNotes(filters: {
    status?: NoteStatus;
    category?: NoteCategory;
    q?: string;
  }): Promise<Note[]> {
    // Status por defecto: ACTIVE (RN-06, arquitectura aprobada)
    const status = filters.status ?? DEFAULT_STATUS;
    const normalizedQ = filters.q?.trim() ?? "";

    const notes = await this.repo.findMany({
      status,
      category: filters.category,
      q: normalizedQ || undefined,
    });

    return sortNotes(notes);
  }

  async getNote(id: string): Promise<Note | null> {
    return this.repo.findById(id);
  }

  async updateNote(
    id: string,
    input: { title: string; content: string; category: NoteCategory }
  ): Promise<Note | null> {
    return this.repo.update(id, input);
  }

  async updateNoteStatus(id: string, status: NoteStatus): Promise<Note | null> {
    const existing = await this.repo.findById(id);
    if (!existing) return null;

    // Idempotente: si ya tiene el estado solicitado, retorna sin modificar updatedAt
    if (existing.status === status) {
      return existing;
    }

    return this.repo.updateStatus(id, status);
  }

  async deleteNote(id: string): Promise<boolean> {
    return this.repo.delete(id);
  }
}
