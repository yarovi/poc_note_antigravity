import { NoteStatus, NoteCategory } from "./types";

// Interfaz de repositorio desacoplada del ORM (permite mock en pruebas unitarias)
export interface NoteRepository {
  create(input: {
    title: string;
    content: string;
    category: NoteCategory;
  }): Promise<import("./types").Note>;

  findMany(filters: {
    status?: NoteStatus;
    category?: NoteCategory;
    q?: string;
  }): Promise<import("./types").Note[]>;

  findById(id: string): Promise<import("./types").Note | null>;

  update(
    id: string,
    input: { title: string; content: string; category: NoteCategory }
  ): Promise<import("./types").Note | null>;

  updateStatus(
    id: string,
    status: NoteStatus
  ): Promise<import("./types").Note | null>;

  delete(id: string): Promise<boolean>;
}
