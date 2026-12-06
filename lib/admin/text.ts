/** Text helpers for the admin. Pure, so unit tests can import them. */

/** Sentences of a paragraph (keeps "e.g." and decimals like 2.5 intact). */
export function sentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"“(])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
}
