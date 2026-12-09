/**
 * MOCK DATA — deterministic sample exam records for the prototype.
 * These are NOT real exam papers. Each record's file is a generated, clearly-labelled placeholder PDF.
 */
import type { DocumentLanguage, ExamPaper, Subject, University } from '../types'

/** Number of sample records per subject. Cloud Computing intentionally has none to show the empty state. */
const PAPERS_PER_SUBJECT: Record<string, number> = {
  'ai-machine-learning': 6,
  'ai-deep-learning': 4,
  'ai-probability-statistics': 4,
  'ai-algorithms': 5,
  'sec-cryptography': 4,
  'sec-network-security': 3,
  'sec-computer-networks': 3,
  'se-software-architecture': 2,
  'se-databases': 4,
  'se-advanced-algorithms': 3,
  'se-software-engineering': 3,
  'ds-data-mining': 3,
  'ds-statistics': 3,
  'ds-machine-learning': 3,
  'is-information-systems': 4,
  'is-databases': 3,
  'is-decision-support': 2,
  'net-computer-networks': 4,
  'net-distributed-systems': 3,
  'net-operating-systems': 3,
  'net-cloud-computing': 0,
}

function seededRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function titleFor(language: DocumentLanguage, subject: Subject, year: number): string {
  const span = `${year}/${year + 1}`
  if (language === 'en') return `PhD Entrance Examination ${span} — ${subject.name.en}`
  if (language === 'ar') return `مسابقة الالتحاق بالطور الثالث دكتوراه ${span} — ${subject.name.ar}`
  return `Concours d'accès au doctorat ${span} — Épreuve : ${subject.name.fr}`
}

export function createSampleExams(subjects: Subject[], universities: University[], years: number[]): ExamPaper[] {
  const random = seededRandom(20240917)
  const pick = <T,>(items: T[]) => items[Math.floor(random() * items.length)]
  const start = Date.UTC(2024, 0, 8)
  const span = Date.UTC(2025, 5, 30) - start
  const exams: ExamPaper[] = []

  for (const subject of subjects) {
    const count = PAPERS_PER_SUBJECT[subject.id] ?? 0
    const used = new Set<string>()
    for (let i = 0; i < count; i++) {
      let university: University
      let year: number
      do {
        university = pick(universities)
        year = pick(years)
      } while (used.has(`${university.id}-${year}`))
      used.add(`${university.id}-${year}`)

      const roll = random()
      const language: DocumentLanguage = roll < 0.78 ? 'fr' : roll < 0.93 ? 'en' : 'ar'
      const addedAt = new Date(start + Math.floor(random() * span)).toISOString()
      const pages = random() > 0.15 ? 2 + Math.floor(random() * 7) : null
      const hasSolution = random() < 0.42
      const fileAvailable = random() > 0.07
      const id = `${university.slug}-${year}-${subject.id}`
      exams.push({
        id,
        title: titleFor(language, subject, year),
        language,
        subjectId: subject.id,
        universityId: university.id,
        year,
        description: '',
        pages,
        fileSize: Math.round((180 + random() * 2900) * 1024),
        hasSolution,
        fileAvailable,
        published: true,
        downloadCount: null,
        addedAt,
        updatedAt: addedAt,
        isSample: true,
        paperKey: fileAvailable ? `samples/${id}.pdf` : null,
        solutionKey: hasSolution ? `samples/${id}-solution.pdf` : null,
      })
    }
  }
  return exams
}
