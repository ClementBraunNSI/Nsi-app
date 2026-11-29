// Messagerie : types de messages (texte, code, image) et validation des pièces jointes.
// Logique pure, partagée par le navigateur (avant l'envoi) et les server actions (avant l'insertion).

export const MESSAGE_KINDS = ["text", "code", "image"] as const;
export type MessageKind = (typeof MESSAGE_KINDS)[number];

export const MESSAGE_IMAGE_BUCKET = "message-images";
export const MAX_TEXT_LENGTH = 2000;
export const MAX_CODE_LENGTH = 8000;
export const MAX_CAPTION_LENGTH = 500;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const IMAGE_TYPES = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
} as const;
export type ImageMime = keyof typeof IMAGE_TYPES;
export type ImageExt = (typeof IMAGE_TYPES)[ImageMime];

/** Valeur accept de l'input fichier. */
export const IMAGE_ACCEPT = Object.keys(IMAGE_TYPES).join(",");

export function messageKind(value: unknown): MessageKind {
  return MESSAGE_KINDS.includes(value as MessageKind) ? (value as MessageKind) : "text";
}

export type ImageCheck =
  | { ok: true; mime: ImageMime; ext: ImageExt }
  | { ok: false; error: "empty" | "not_image" | "too_large" };

/** Type et taille déclarés par le navigateur. */
export function checkImageFile(file: { type: string; size: number }): ImageCheck {
  const mime = String(file.type || "").toLowerCase() as ImageMime;
  if (!(mime in IMAGE_TYPES)) return { ok: false, error: "not_image" };
  if (!file.size || file.size <= 0) return { ok: false, error: "empty" };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: "too_large" };
  return { ok: true, mime, ext: IMAGE_TYPES[mime] };
}

/** Type réel d'après les premiers octets : un fichier renommé en .png ne passe pas. */
export function sniffImageType(bytes: Uint8Array): ImageMime | null {
  const at = (index: number, values: number[]) => values.every((value, offset) => bytes[index + offset] === value);
  if (bytes.length >= 8 && at(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (bytes.length >= 3 && at(0, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (bytes.length >= 12 && at(0, [0x52, 0x49, 0x46, 0x46]) && at(8, [0x57, 0x45, 0x42, 0x50])) return "image/webp";
  return null;
}

export const IMAGE_ERRORS: Record<string, string> = {
  empty: "Le fichier est vide.",
  not_image: "Seules les images PNG, JPEG ou WebP sont acceptées.",
  too_large: "L'image dépasse 5 Mo.",
  mismatch: "Le contenu du fichier ne correspond pas à une image PNG, JPEG ou WebP.",
};

/** Vérification complète côté navigateur : type déclaré, taille, puis signature du fichier. */
export async function validateImageFile(file: File): Promise<ImageCheck | { ok: false; error: "mismatch" }> {
  const check = checkImageFile(file);
  if (!check.ok) return check;
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (sniffImageType(head) !== check.mime) return { ok: false, error: "mismatch" };
  return check;
}

export type CodeCheck = { ok: true; code: string } | { ok: false; error: "empty" | "too_long" };

/** Fins de ligne normalisées, lignes vides de fin retirées ; l'indentation est conservée. */
export function normalizeCode(value: string): CodeCheck {
  const code = String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, "    ")
    .replace(/[ \t]+$/gm, "")
    .replace(/^\n+|\n+$/g, "");
  if (code.trim().length === 0) return { ok: false, error: "empty" };
  if (code.length > MAX_CODE_LENGTH) return { ok: false, error: "too_long" };
  return { ok: true, code };
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const PATH_RE = new RegExp(`^(${UUID})/(${UUID})\\.(png|jpg|webp)$`);

export function isUuid(value: string) {
  return new RegExp(`^${UUID}$`).test(value);
}

/** Chemin dans le bucket : dossier de l'élève de la conversation, nom aléatoire. */
export function buildImagePath(studentId: string, fileId: string, ext: ImageExt) {
  return `${studentId.toLowerCase()}/${fileId.toLowerCase()}.${ext}`;
}

/** Le chemin est-il bien formé et rangé dans le dossier de cet élève ? */
export function isImagePathFor(path: string, studentId: string) {
  const match = PATH_RE.exec(String(path || ""));
  return Boolean(match && match[1] === String(studentId || "").toLowerCase());
}

/** Aperçu d'une ligne dans la liste des conversations. */
export function messagePreview(kind: MessageKind, body: string) {
  if (kind === "code") return "Code";
  if (kind === "image") return body ? `Image : ${body}` : "Image";
  return body;
}

// Coloration Python minimale pour l'affichage dans le fil (pas d'exécution, rien d'injecté en HTML).
export type CodeToken = { type: "keyword" | "builtin" | "string" | "comment" | "number" | "plain"; text: string };

const KEYWORDS = new Set(
  "False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case".split(
    " ",
  ),
);
const BUILTINS = new Set(
  "print input len range int float str bool list dict set tuple abs min max sum sorted enumerate zip open round type isinstance map filter reversed".split(
    " ",
  ),
);
const TOKEN_RE =
  /(#[^\n]*)|([rRbBfF]{0,2}(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))|(\b\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)/g;

export function tokenizePython(code: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  const push = (type: CodeToken["type"], text: string) => {
    if (!text) return;
    const last = tokens[tokens.length - 1];
    if (last && last.type === type && type === "plain") last.text += text;
    else tokens.push({ type, text });
  };
  let index = 0;
  for (const match of code.matchAll(TOKEN_RE)) {
    const start = match.index ?? 0;
    push("plain", code.slice(index, start));
    const [text, comment, string, number, word] = match;
    if (comment) push("comment", text);
    else if (string) push("string", text);
    else if (number) push("number", text);
    else if (word && KEYWORDS.has(word)) push("keyword", text);
    else if (word && BUILTINS.has(word)) push("builtin", text);
    else push("plain", text);
    index = start + text.length;
  }
  push("plain", code.slice(index));
  return tokens;
}
