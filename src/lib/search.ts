function words(text: string): string[] {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/** True when every word typed appears in the name, in any order. */
export function matchesName(name: string, query: string): boolean {
  const target = words(name).join(" ");
  return words(query).every((word) => target.includes(word));
}
