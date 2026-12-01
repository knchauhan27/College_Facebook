import { STORAGE_BUCKET, MAX_PHOTO_SIZE_MB } from "./config.js";
import { supabase } from "./supabase.js";
import { saveProfileImage } from "./students.js";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function uploadStudentPhoto(student, file) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Please choose a JPG, PNG or WebP image.");
  }
  if (file.size > MAX_PHOTO_SIZE_MB * 1024 * 1024) {
    throw new Error(`Photo must be ${MAX_PHOTO_SIZE_MB} MB or smaller.`);
  }

  const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" })[file.type];
  const path = `${student.batch || "unknown"}/${student.id}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, file, { upsert: true, contentType: file.type, cacheControl: "3600" });
  if (uploadError) throw uploadError;

  await saveProfileImage(student, path);
  return path;
}
