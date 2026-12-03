import type { NoteRepository } from "./repository.interface";
import type { Note, NoteCategory, NoteStatus } from "./types";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { DEFAULT_STATUS } from "./constants";

const TABLE = "notes";
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface NoteRow {
  id: string;
  title: string;
  content: string;
  category: NoteCategory;
  status: NoteStatus;
  created_at: string;
  updated_at: string;
}

function toNote(row: NoteRow): Note {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    category: row.category,
    status: row.status,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export class SupabaseNoteRepository implements NoteRepository {
  private get db() {
    return getSupabaseAdmin();
  }

  async create(input: {
    title: string;
    content: string;
    category: NoteCategory;
  }): Promise<Note> {
    const now = new Date().toISOString();
    const { data, error } = await this.db
      .from(TABLE)
      .insert({
        title: input.title,
        content: input.content,
        category: input.category,
        status: DEFAULT_STATUS,
        created_at: now,
        updated_at: now,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(`Error al crear nota en Supabase: ${error?.message ?? "sin datos"}`);
    }

    return toNote(data as NoteRow);
  }

  async findMany(filters: {
    status?: NoteStatus;
    category?: NoteCategory;
    q?: string;
  }): Promise<Note[]> {
    const status = filters.status ?? DEFAULT_STATUS;
    let query = this.db
      .from(TABLE)
      .select("*")
      .eq("status", status);

    if (filters.category) {
      query = query.eq("category", filters.category);
    }

    const { data, error } = await query
      .order("updated_at", { ascending: false })
      .order("id", { ascending: false });

    if (error) {
      throw new Error(`Error al listar notas en Supabase: ${error.message}`);
    }

    let notes = ((data ?? []) as NoteRow[]).map(toNote);

    if (filters.q) {
      const q = filters.q.toLowerCase();
      notes = notes.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q)
      );
    }

    return notes;
  }

  async findById(id: string): Promise<Note | null> {
    if (!UUID_REGEX.test(id)) return null;

    const { data, error } = await this.db
      .from(TABLE)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Error al consultar nota en Supabase: ${error.message}`);
    }

    return data ? toNote(data as NoteRow) : null;
  }

  async update(
    id: string,
    input: { title: string; content: string; category: NoteCategory }
  ): Promise<Note | null> {
    if (!UUID_REGEX.test(id)) return null;

    const { data, error } = await this.db
      .from(TABLE)
      .update({
        title: input.title,
        content: input.content,
        category: input.category,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      throw new Error(`Error al actualizar nota en Supabase: ${error.message}`);
    }

    return data ? toNote(data as NoteRow) : null;
  }

  async updateStatus(id: string, status: NoteStatus): Promise<Note | null> {
    if (!UUID_REGEX.test(id)) return null;

    const { data, error } = await this.db
      .from(TABLE)
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      throw new Error(`Error al actualizar estado en Supabase: ${error.message}`);
    }

    return data ? toNote(data as NoteRow) : null;
  }

  async delete(id: string): Promise<boolean> {
    if (!UUID_REGEX.test(id)) return false;

    const { data, error } = await this.db
      .from(TABLE)
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      throw new Error(`Error al eliminar nota en Supabase: ${error.message}`);
    }

    return Boolean(data);
  }
}
