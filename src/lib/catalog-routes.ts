export const fieldPath = (field: string) => `/fields/${encodeURIComponent(field)}`
export const specializationPath = (field: string, specialization: string) =>
  `${fieldPath(field)}/${encodeURIComponent(specialization)}`
export const subjectPath = (field: string, specialization: string, subject: string) =>
  `${specializationPath(field, specialization)}/${encodeURIComponent(subject)}`

export function examsPath(filters: Record<string, string | number | boolean | undefined> = {}) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') params.set(key, String(value))
  }
  return params.size ? `/exams?${params}` : '/exams'
}
