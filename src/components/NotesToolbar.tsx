"use client";

import type { NoteCategory, NoteStatus } from "@/lib/notes/types";
import { NOTE_CATEGORIES, NOTE_STATUSES } from "@/lib/notes/constants";

const CATEGORY_LABELS: Record<NoteCategory, string> = {
  PERSONAL: "Personal",
  WORK: "Trabajo",
  STUDY: "Estudio",
  OTHER: "Otros",
};

const STATUS_LABELS: Record<NoteStatus, string> = {
  ACTIVE: "Activas",
  ARCHIVED: "Archivadas",
};

interface Props {
  status: NoteStatus;
  category: NoteCategory | "";
  q: string;
  onStatusChange: (s: NoteStatus) => void;
  onCategoryChange: (c: NoteCategory | "") => void;
  onQChange: (q: string) => void;
}

export function NotesToolbar({ status, category, q, onStatusChange, onCategoryChange, onQChange }: Props) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
      <input
        type="text"
        value={q}
        onChange={(e) => onQChange(e.target.value)}
        placeholder="Buscar por título o contenido…"
        aria-label="Buscar notas"
        className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      <select
        value={category}
        onChange={(e) => onCategoryChange(e.target.value as NoteCategory | "")}
        aria-label="Filtrar por categoría"
        className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="">Todas las categorías</option>
        {NOTE_CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {CATEGORY_LABELS[c]}
          </option>
        ))}
      </select>

      <select
        value={status}
        onChange={(e) => onStatusChange(e.target.value as NoteStatus)}
        aria-label="Filtrar por estado"
        className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        {NOTE_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </select>
    </div>
  );
}
