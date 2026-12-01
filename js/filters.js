export function filterAndSortStudents(students, filters) {
  const q = filters.search.trim().toLocaleLowerCase();
  const result = students.filter((s) => {
    const nameMatch = !q || (s.student_name || "").toLocaleLowerCase().includes(q);
    return nameMatch &&
      (!filters.gender || s.gender === filters.gender) &&
      (!filters.batch || String(s.batch) === filters.batch) &&
      (!filters.category || normalizeCategory(s.admission_category) === filters.category) &&
      (!filters.seat || (s.seat_type || "").toUpperCase() === filters.seat);
  });

  const sorters = {
    "name-asc": (a,b) => (a.student_name || "").localeCompare(b.student_name || ""),
    "name-desc": (a,b) => (b.student_name || "").localeCompare(a.student_name || ""),
    "score-desc": (a,b) => (Number(b.neet_score) || 0) - (Number(a.neet_score) || 0),
    "score-asc": (a,b) => (Number(a.neet_score) || 0) - (Number(b.neet_score) || 0),
    "batch-desc": (a,b) => (Number(b.batch) || 0) - (Number(a.batch) || 0),
    "batch-asc": (a,b) => (Number(a.batch) || 0) - (Number(b.batch) || 0)
  };
  return result.sort(sorters[filters.sort] || sorters["name-asc"]);
}

export function normalizeCategory(value) {
  const v = String(value || "").trim().toUpperCase();
  if (["SEBC", "SE"].includes(v)) return "SE";
  if (["NRI", "NRI QUOTA", "NRI QUOTE"].includes(v)) return "NRI";
  if (["MQ", "MQ QUOTA", "MANAGEMENT"].includes(v)) return "MQ";
  return v;
}

export function categoryRingClass(value) {
  return ({
    SE: "ring-se", SEBC: "ring-se", SC: "ring-sc", ST: "ring-st",
    NRI: "ring-nri", MQ: "ring-mq"
  })[String(value || "").trim().toUpperCase()] || "";
}
