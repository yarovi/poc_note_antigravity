"use client";

import { useEffect, useState } from "react";
import type { Note } from "@/lib/notes/types";
import { ApiError } from "@/lib/api/client";
import { StatusFeedback } from "./StatusFeedback";

interface Props {
  note: Note;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function DeleteConfirmModal({ note, onConfirm, onClose }: Props) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !deleting) onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose, deleting]);

  async function handleConfirm() {
    setDeleting(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.problem.detail || err.problem.title
          : "Error al eliminar la nota.";
      setError(msg);
      setDeleting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-sm rounded-xl bg-white shadow-xl">
        <div className="px-6 py-5">
          <h2 id="delete-title" className="mb-2 text-lg font-semibold text-slate-900">
            Eliminar nota
          </h2>
          <p className="text-sm text-slate-600">
            ¿Deseas eliminar definitivamente la nota{" "}
            <strong>&ldquo;{note.title}&rdquo;</strong>? Esta acción no se puede deshacer.
          </p>
          {error && <div className="mt-3"><StatusFeedback type="error" message={error} /></div>}
        </div>

        <div className="flex justify-end gap-3 border-t px-6 py-4">
          <button
            onClick={onClose}
            disabled={deleting}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={deleting}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            {deleting ? "Eliminando…" : "Eliminar"}
          </button>
        </div>
      </div>
    </div>
  );
}
