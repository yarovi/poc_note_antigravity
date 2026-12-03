import type { NoteRepository } from "./repository.interface";
import type { Note, NoteCategory, NoteStatus } from "./types";

// Implementación en memoria para pruebas unitarias del servicio
export class InMemoryNoteRepository implements NoteRepository {
  private notes: Note[] = [];
  private counter = 0;

  async create(input: {
    title: string;
    content: string;
    category: NoteCategory;
  }): Promise<Note> {
    const now = new Date().toISOString();
    const note: Note = {
      id: `note-${++this.counter}`,
      title: input.title,
      content: input.content,
      category: input.category,
      status: "ACTIVE",
      createdAt: now,
      updatedAt: now,
    };
    this.notes.push(note);
    return note;
  }

  async findMany(filters: {
    status?: NoteStatus;
    category?: NoteCategory;
    q?: string;
  }): Promise<Note[]> {
    let results = [...this.notes];

    if (filters.status) {
      results = results.filter((n) => n.status === filters.status);
    }
    if (filters.category) {
      results = results.filter((n) => n.category === filters.category);
    }
    if (filters.q) {
      const q = filters.q.toLowerCase();
      results = results.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q)
      );
    }

    return results;
  }

  async findById(id: string): Promise<Note | null> {
    return this.notes.find((n) => n.id === id) ?? null;
  }

  async update(
    id: string,
    input: { title: string; content: string; category: NoteCategory }
  ): Promise<Note | null> {
    const idx = this.notes.findIndex((n) => n.id === id);
    if (idx === -1) return null;
    this.notes[idx] = {
      ...this.notes[idx],
      title: input.title,
      content: input.content,
      category: input.category,
      updatedAt: new Date().toISOString(),
    };
    return this.notes[idx];
  }

  async updateStatus(id: string, status: NoteStatus): Promise<Note | null> {
    const idx = this.notes.findIndex((n) => n.id === id);
    if (idx === -1) return null;
    this.notes[idx] = {
      ...this.notes[idx],
      status,
      updatedAt: new Date().toISOString(),
    };
    return this.notes[idx];
  }

  async delete(id: string): Promise<boolean> {
    const idx = this.notes.findIndex((n) => n.id === id);
    if (idx === -1) return false;
    this.notes.splice(idx, 1);
    return true;
  }

  // Utilidad para tests: resetear estado
  reset(): void {
    this.notes = [];
    this.counter = 0;
  }
}
