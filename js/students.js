
import { supabase } from "./supabase.js";

// Fetch ALL students using pagination
export async function fetchStudents() {
  const pageSize = 1000;
  let allStudents = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from("students")
      .select(`
        id,
        sr,
        gender,
        student_name,
        neet_score,
        admission_category,
        seat_type,
        batch,
        profile_image
      `)
      .order("student_name", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) {
      throw error;
    }

    allStudents = allStudents.concat(data);

    if (data.length < pageSize) {
      break;
    }

    from += pageSize;
  }

  return allStudents;
}


// Save uploaded profile photo path
export async function saveProfileImage(student, storagePath) {
  const { error } = await supabase
    .from("students")
    .update({ profile_image: storagePath })
    .eq("id", student.id);

  if (error) {
    throw error;
  }
}


// Generate signed URL for private profile photos
export async function getPhotoUrl(storagePath) {
  if (!storagePath) return null;

  const { data, error } = await supabase.storage
    .from("student-photos")
    .createSignedUrl(storagePath, 3600);

  if (error) {
    throw error;
  }

  return data.signedUrl;
}
