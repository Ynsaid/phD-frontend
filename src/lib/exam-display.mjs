// Presentation only. Never persist these labels back to an exam.
const labels = {
  ar: ['نموذج', 'موضوع', 'اختبار مشترك', 'اختبار مشترك متقدم', 'يتضمن عناصر الإجابة'],
  fr: ['Version', 'Sujet', 'Épreuve commune', 'Épreuve commune avancée', 'Éléments de corrigé'],
  en: ['Version', 'Paper', 'Common exam', 'Advanced common exam', 'Partial solutions'],
};

function cleanDescription(value) {
  if (typeof value !== 'string') return '';
  return value.split(/\r?\n/)
    .map(line => line.trim()
      .replace(/^Source\s*:\s*https?:\/\/github\.com\/\S+\s*/i, '')
      .replace(/^Sujet de concours d[’']accès au doctorat\.\s*Source\s*:\s*document partagé dans le groupe d[’']archives\.\s*/i, '')
      .replace(/^Ancien classement dans l[’']archive\s*:.*$/i, ''))
    .filter(Boolean).join('\n');
}

export function examDisplay(exam, lang = 'fr') {
  const raw = typeof exam.title === 'string' ? exam.title.trim() : '';
  const description = cleanDescription(exam.description);
  const parts = raw.split(/\s+(?:—|–|-{2,})\s+/);
  const year = String(exam.academicYear ?? '').replace(/[–—]/g, '-');
  const index = parts.findIndex((part, i) => i >= 2 && /^\d{4}-\d{4}$/.test(year)
    && part.replace(/[–—]/g, '-') === year);
  if (index < 2 || !parts[0] || !parts[index - 1]) {
    return { title: raw, badge: '', description, fullTitle: raw };
  }

  const [version, paper, common, advanced, partial] = labels[lang] ?? labels.fr;
  const badge = parts.slice(index + 1).map(part => part
    .replace(/\bvariante\s+(\d+)\b/gi, version + ' $1')
    .replace(/\bsujet\s+(\d+)\b/gi, paper + ' $1')
    .replace(/épreuve commune avancée/gi, advanced)
    .replace(/épreuve commune(?! avancée)/gi, common)
    .replace(/sujet avec éléments de corrigé/gi, partial)
    .replace(/,\s+/g, ' · ')).join(' · ');
  const title = parts.slice(0, index - 1).join(' · ');
  const fullTitle = [title, badge, exam.university?.name || parts[index - 1], year]
    .filter(Boolean).join(' · ');
  return { title, badge, description, fullTitle };
}
