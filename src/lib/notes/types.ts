// Tipos de dominio — Notes Manager

export type NoteCategory = "PERSONAL" | "WORK" | "STUDY" | "OTHER";
export type NoteStatus = "ACTIVE" | "ARCHIVED";

export interface Note {
  id: string;
  title: string;
  content: string;
  category: NoteCategory;
  status: NoteStatus;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

export interface CreateNoteInput {
  title: string;
  content: string;
  category: NoteCategory;
}

export interface UpdateNoteInput {
  title: string;
  content: string;
  category: NoteCategory;
}

export interface UpdateNoteStatusInput {
  status: NoteStatus;
}

export interface NoteFilters {
  status?: NoteStatus;
  category?: NoteCategory;
  q?: string;
}
