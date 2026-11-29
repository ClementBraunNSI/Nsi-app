import { describe, expect, it } from "vitest";
import {
  MAX_CODE_LENGTH,
  MAX_IMAGE_BYTES,
  buildImagePath,
  checkImageFile,
  isImagePathFor,
  messageKind,
  messagePreview,
  normalizeCode,
  sniffImageType,
  tokenizePython,
  validateImageFile,
} from "../lib/message-attachments";

const STUDENT = "0b6f3c1e-8a2d-4f3b-9c1a-2e4d5f6a7b8c";
const OTHER = "1c7a4d2f-9b3e-4a5c-8d2b-3f5e6a7b8c9d";
const FILE_ID = "2d8b5e3a-0c4f-4b6d-9e3c-4a6f7b8c9d0e";

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0, 0x10];
const WEBP = [0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50];

describe("messageKind", () => {
  it("garde les types connus et ramène le reste au texte", () => {
    expect(messageKind("code")).toBe("code");
    expect(messageKind("image")).toBe("image");
    expect(messageKind("text")).toBe("text");
    expect(messageKind(undefined)).toBe("text");
    expect(messageKind("video")).toBe("text");
  });
});

describe("checkImageFile", () => {
  it("accepte png, jpeg et webp jusqu'à 5 Mo", () => {
    expect(checkImageFile({ type: "image/png", size: 1000 })).toEqual({ ok: true, mime: "image/png", ext: "png" });
    expect(checkImageFile({ type: "image/jpeg", size: MAX_IMAGE_BYTES })).toMatchObject({ ok: true, ext: "jpg" });
    expect(checkImageFile({ type: "IMAGE/WEBP", size: 10 })).toMatchObject({ ok: true, ext: "webp" });
  });

  it("refuse les fichiers trop gros", () => {
    expect(checkImageFile({ type: "image/png", size: MAX_IMAGE_BYTES + 1 })).toEqual({ ok: false, error: "too_large" });
  });

  it("refuse ce qui n'est pas une image acceptée", () => {
    for (const type of ["application/pdf", "text/x-python", "image/gif", "image/svg+xml", ""]) {
      expect(checkImageFile({ type, size: 100 })).toEqual({ ok: false, error: "not_image" });
    }
  });

  it("refuse un fichier vide", () => {
    expect(checkImageFile({ type: "image/png", size: 0 })).toEqual({ ok: false, error: "empty" });
  });
});

describe("sniffImageType", () => {
  it("reconnaît les signatures", () => {
    expect(sniffImageType(new Uint8Array(PNG))).toBe("image/png");
    expect(sniffImageType(new Uint8Array(JPEG))).toBe("image/jpeg");
    expect(sniffImageType(new Uint8Array(WEBP))).toBe("image/webp");
  });

  it("refuse le reste", () => {
    expect(sniffImageType(new TextEncoder().encode("print('bonjour')"))).toBeNull();
    expect(sniffImageType(new TextEncoder().encode("<svg xmlns="))).toBeNull();
    expect(sniffImageType(new Uint8Array([]))).toBeNull();
  });
});

describe("validateImageFile", () => {
  it("accepte une vraie image", async () => {
    const file = new File([new Uint8Array(PNG)], "capture.png", { type: "image/png" });
    await expect(validateImageFile(file)).resolves.toMatchObject({ ok: true, ext: "png" });
  });

  it("refuse un fichier renommé dont le contenu n'est pas une image", async () => {
    const file = new File(["def f():\n    pass\n"], "code.png", { type: "image/png" });
    await expect(validateImageFile(file)).resolves.toEqual({ ok: false, error: "mismatch" });
  });

  it("refuse un type déclaré différent du contenu", async () => {
    const file = new File([new Uint8Array(JPEG)], "photo.png", { type: "image/png" });
    await expect(validateImageFile(file)).resolves.toEqual({ ok: false, error: "mismatch" });
  });

  it("refuse un PDF sans lire son contenu", async () => {
    const file = new File(["%PDF-1.7"], "cours.pdf", { type: "application/pdf" });
    await expect(validateImageFile(file)).resolves.toEqual({ ok: false, error: "not_image" });
  });
});

describe("normalizeCode", () => {
  it("normalise les fins de ligne et retire les lignes vides autour", () => {
    expect(normalizeCode("\r\n\r\ndef f(x):\r\n\treturn x   \r\n\r\n")).toEqual({
      ok: true,
      code: "def f(x):\n    return x",
    });
  });

  it("garde l'indentation de la première ligne", () => {
    expect(normalizeCode("    x = 1\n    y = 2")).toEqual({ ok: true, code: "    x = 1\n    y = 2" });
  });

  it("refuse un code vide ou trop long", () => {
    expect(normalizeCode("  \n\t\n")).toEqual({ ok: false, error: "empty" });
    expect(normalizeCode("x".repeat(MAX_CODE_LENGTH + 1))).toEqual({ ok: false, error: "too_long" });
    expect(normalizeCode("x".repeat(MAX_CODE_LENGTH))).toMatchObject({ ok: true });
  });
});

describe("chemins des images", () => {
  it("range l'image dans le dossier de l'élève", () => {
    const path = buildImagePath(STUDENT.toUpperCase(), FILE_ID, "png");
    expect(path).toBe(`${STUDENT}/${FILE_ID}.png`);
    expect(isImagePathFor(path, STUDENT)).toBe(true);
  });

  it("refuse le dossier d'un autre élève ou un nom mal formé", () => {
    expect(isImagePathFor(`${OTHER}/${FILE_ID}.png`, STUDENT)).toBe(false);
    expect(isImagePathFor(`${STUDENT}/${FILE_ID}.gif`, STUDENT)).toBe(false);
    expect(isImagePathFor(`${STUDENT}/../${OTHER}/${FILE_ID}.png`, STUDENT)).toBe(false);
    expect(isImagePathFor(`${STUDENT}/capture.png`, STUDENT)).toBe(false);
    expect(isImagePathFor("", STUDENT)).toBe(false);
  });
});

describe("messagePreview", () => {
  it("résume code et image dans la liste des conversations", () => {
    expect(messagePreview("code", "print(1)")).toBe("Code");
    expect(messagePreview("image", "")).toBe("Image");
    expect(messagePreview("image", "erreur ligne 3")).toBe("Image : erreur ligne 3");
    expect(messagePreview("text", "Bonjour")).toBe("Bonjour");
  });
});

describe("tokenizePython", () => {
  const join = (code: string) =>
    tokenizePython(code)
      .map((token) => token.text)
      .join("");

  it("restitue le code à l'identique", () => {
    const code = 'def f(x):\n    # commentaire\n    return f"{x}" + \'a\' * 3.5\nprint(f(2))\n';
    expect(join(code)).toBe(code);
  });

  it("repère mots-clés, chaînes, commentaires et nombres", () => {
    const tokens = tokenizePython("for i in range(10):  # boucle\n    s = 'ok'");
    const typed = tokens.filter((token) => token.type !== "plain").map((token) => [token.type, token.text]);
    expect(typed).toEqual([
      ["keyword", "for"],
      ["keyword", "in"],
      ["builtin", "range"],
      ["number", "10"],
      ["comment", "# boucle"],
      ["string", "'ok'"],
    ]);
  });

  it("ne confond pas un identifiant avec un préfixe de chaîne ou un mot-clé", () => {
    const tokens = tokenizePython("buffer = format_x1 + iffy");
    expect(tokens.every((token) => token.type === "plain")).toBe(true);
  });

  it("garde le HTML comme texte", () => {
    expect(join("x = '<script>'")).toBe("x = '<script>'");
  });
});
