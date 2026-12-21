import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createId } from "./ids";

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);
const AUDIO_TYPES = new Set(["audio/mpeg", "audio/wav", "audio/ogg", "audio/webm", "audio/mp4"]);

export async function saveCardFile(file: File) {
  if (file.size === 0) {
    return null;
  }
  const kind = IMAGE_TYPES.has(file.type)
    ? "image"
    : AUDIO_TYPES.has(file.type)
      ? "audio"
      : null;
  if (!kind) {
    throw new Error(
      "Please use a JPEG, PNG, GIF, WebP, MP3, WAV, OGG, or MP4 file, then upload again.",
    );
  }
  await mkdir("uploads", { recursive: true });
  const id = createId();
  const extension = path.extname(file.name) || (kind === "image" ? ".img" : ".audio");
  const stored = path.join("uploads", `${id}${extension}`);
  await writeFile(stored, Buffer.from(await file.arrayBuffer()));
  return { id, kind, mime: file.type, path: stored };
}
