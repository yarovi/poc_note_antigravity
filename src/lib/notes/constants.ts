// Constantes de dominio — Notes Manager

export const NOTE_CATEGORIES = ["PERSONAL", "WORK", "STUDY", "OTHER"] as const;
export const NOTE_STATUSES = ["ACTIVE", "ARCHIVED"] as const;

export const TITLE_MIN_LENGTH = 1;
export const TITLE_MAX_LENGTH = 100;
export const CONTENT_MIN_LENGTH = 1;
export const CONTENT_MAX_LENGTH = 5000;

export const DEFAULT_STATUS = "ACTIVE" as const;
