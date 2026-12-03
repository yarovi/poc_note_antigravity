"use client";

interface Props {
  type: "success" | "error";
  message: string;
}

export function StatusFeedback({ type, message }: Props) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`mb-4 rounded-lg px-4 py-3 text-sm font-medium ${
        type === "success"
          ? "bg-green-50 text-green-800 border border-green-200"
          : "bg-red-50 text-red-800 border border-red-200"
      }`}
    >
      {message}
    </div>
  );
}
