import { supabase } from "./supabase.js";

export async function fetchStudents() {
  const { data, error } = await supabase
    .from("students")
    .select("id,sr,gender,student_name,neet_score,admission_category,seat_type,batch,profile_image")
    .order("student_name", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function saveProfileImage(student, storagePath) {
  const { error } = await supabase
    .from("students")
    .update({ profile_image: storagePath })
    .eq("id", student.id);
  if (error) throw error;
}

export async function getPhotoUrl(storagePath) {
  if (!storagePath) return null;
  const { data, error } = await supabase.storage
    .from("student-photos")
    .createSignedUrl(storagePath, 60 * 60);
  if (error) throw error;
  return data.signedUrl;
}
