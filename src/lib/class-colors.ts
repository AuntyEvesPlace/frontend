interface ClassColor {
  /** Solid fill, for white text on top. */
  bg: string;
  text: string;
}

const CLASS_COLORS: Record<string, ClassColor> = {
  "Standard 1": { bg: "bg-std-1", text: "text-std-1" },
  "Standard 2": { bg: "bg-std-2", text: "text-std-2" },
  "Standard 3": { bg: "bg-std-3", text: "text-std-3" },
  "Standard 4": { bg: "bg-std-4", text: "text-std-4" },
  "Standard 5": { bg: "bg-std-5", text: "text-std-5" },
  "Standard 6": { bg: "bg-std-6", text: "text-std-6" },
};

const FALLBACK: ClassColor = { bg: "bg-stone-600", text: "text-stone-600" };

export function classColor(className: string): ClassColor {
  return CLASS_COLORS[className] ?? FALLBACK;
}
