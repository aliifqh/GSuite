export function normalizeWhatsAppTo62(input: string): string {
  let s = (input || "").trim();
  // Remove spaces, dashes, parentheses
  s = s.replace(/[^0-9+]/g, "");
  // If starts with 0 → replace with 62
  if (s.startsWith("0")) {
    return `62${s.slice(1)}`;
  }
  // If starts with +62 → remove plus
  if (s.startsWith("+62")) {
    return `62${s.slice(3)}`;
  }
  // If already 62
  if (s.startsWith("62")) {
    return s;
  }
  // If starts with + but not +62, fallback remove plus
  if (s.startsWith("+")) {
    s = s.slice(1);
  }
  return s;
}

export function isValidIndonesianPhone62(input: string): boolean {
  const s = normalizeWhatsAppTo62(input);
  // Basic: must start with 62 and followed by 8-13 digits
  return /^62[0-9]{8,13}$/.test(s);
}


