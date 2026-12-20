type Lang = 'ar' | 'fr' | 'en'
type Page = 'home' | 'exams' | 'fields' | 'universities' | 'about' | 'exam' | 'field' | 'specialization' | 'subject' | 'admin' | 'missing'
type Metadata = { title: string; description: string }

const BRAND = 'PhD.dz'
const copy: Record<Lang, Record<Page, Metadata>> = {
  ar: {
    home: { title: 'مواضيع مسابقات الدكتوراه في الجزائر', description: 'مكتبة مواضيع مسابقات الدكتوراه في الجامعات الجزائرية. تصفح الاختبارات السابقة حسب التخصص والمادة والسنة الجامعية.' },
    exams: { title: 'مواضيع الدكتوراه السابقة', description: 'ابحث عن مواضيع مسابقات الدكتوراه السابقة حسب الجامعة والتخصص والمادة والسنة الجامعية، واعثر على ملفات الاختبارات المتاحة.' },
    fields: { title: 'ميادين وتخصصات الدكتوراه', description: 'تصفح ميادين وتخصصات الدكتوراه في الجزائر واعثر على المواد المرتبطة بمواضيع المسابقات السابقة.' },
    universities: { title: 'الجامعات الجزائرية', description: 'تصفح الجامعات الجزائرية وابحث عن مواضيع مسابقات الدكتوراه المرتبطة بها.' },
    about: { title: 'عن مكتبة مواضيع الدكتوراه', description: 'تعرف على مكتبة مواضيع مسابقات الدكتوراه في الجزائر وهدفها في تسهيل الوصول إلى الاختبارات السابقة.' },
    exam: { title: 'تفاصيل موضوع الدكتوراه', description: 'اطلع على تفاصيل موضوع الدكتوراه والملفات والحل إن كان متاحًا.' },
    field: { title: 'ميدان الدكتوراه', description: 'تصفح التخصصات والمواد المرتبطة بهذا الميدان وابحث عن مواضيع الدكتوراه السابقة.' },
    specialization: { title: 'تخصص الدكتوراه', description: 'اكتشف المواد ومواضيع مسابقات الدكتوراه المرتبطة بهذا التخصص.' },
    subject: { title: 'مادة الدكتوراه', description: 'تصفح مواضيع مسابقات الدكتوراه السابقة المرتبطة بهذه المادة حسب الجامعة والسنة.' },
    admin: { title: 'الإدارة', description: 'صفحة إدارة مكتبة مواضيع الدكتوراه.' },
    missing: { title: 'الصفحة غير موجودة', description: 'لم يتم العثور على الصفحة المطلوبة في مكتبة مواضيع الدكتوراه.' },
  },
  fr: {
    home: { title: 'Sujets des concours de doctorat en Algérie', description: 'Bibliothèque de sujets des concours de doctorat en Algérie. Consultez les épreuves par spécialité, matière et année universitaire.' },
    exams: { title: 'Anciens sujets de doctorat', description: 'Recherchez les sujets des concours de doctorat par université, spécialité, matière et année universitaire.' },
    fields: { title: 'Domaines et spécialités de doctorat', description: 'Explorez les domaines et spécialités de doctorat en Algérie et les matières associées aux anciens sujets.' },
    universities: { title: 'Universités algériennes', description: 'Consultez les universités algériennes et les sujets de concours de doctorat associés.' },
    about: { title: 'À propos de la bibliothèque', description: 'Découvrez la bibliothèque des sujets de doctorat en Algérie et son objectif de faciliter l’accès aux anciennes épreuves.' },
    exam: { title: 'Détails du sujet de doctorat', description: 'Consultez les détails du sujet, les fichiers et le corrigé lorsqu’il est disponible.' },
    field: { title: 'Domaine de doctorat', description: 'Consultez les spécialités et les matières de ce domaine ainsi que les anciens sujets de doctorat.' },
    specialization: { title: 'Spécialité de doctorat', description: 'Explorez les matières et les sujets des concours de doctorat de cette spécialité.' },
    subject: { title: 'Matière de doctorat', description: 'Consultez les anciens sujets de cette matière par université et année universitaire.' },
    admin: { title: 'Administration', description: 'Espace d’administration de la bibliothèque.' },
    missing: { title: 'Page introuvable', description: 'La page demandée est introuvable dans la bibliothèque.' },
  },
  en: {
    home: { title: 'PhD entrance exam papers in Algeria', description: 'Explore past PhD entrance exam papers from Algerian universities by specialization, subject and academic year.' },
    exams: { title: 'Past PhD entrance exam papers', description: 'Find PhD entrance exam papers by university, specialization, subject and academic year.' },
    fields: { title: 'PhD fields and specializations', description: 'Explore doctoral fields and specializations in Algeria and their associated exam subjects.' },
    universities: { title: 'Algerian universities', description: 'Browse Algerian universities and their associated PhD entrance exam papers.' },
    about: { title: 'About the PhD exam library', description: 'Learn about the PhD exam library in Algeria and its goal of making past entrance exams easier to find.' },
    exam: { title: 'PhD exam details', description: 'View exam details, files and the solution when available.' },
    field: { title: 'PhD field', description: 'Explore the specializations, subjects and past PhD exam papers in this field.' },
    specialization: { title: 'PhD specialization', description: 'Explore subjects and past PhD entrance exams associated with this specialization.' },
    subject: { title: 'PhD subject', description: 'Find past PhD entrance exam papers for this subject by university and academic year.' },
    admin: { title: 'Administration', description: 'Administration area of the PhD exam library.' },
    missing: { title: 'Page not found', description: 'The requested page could not be found in the PhD exam library.' },
  },
}
function classify(pathname: string): Page {
  const parts = pathname.split('/').filter(Boolean)
  if (!parts.length) return 'home'
  if (parts[0] === 'admin') return 'admin'
  if (parts[0] === 'exams') return parts.length === 1 ? 'exams' : parts.length === 2 ? 'exam' : 'missing'
  if (parts[0] === 'fields') {
    return parts.length === 1 ? 'fields' : parts.length === 2 ? 'field' : parts.length === 3 ? 'specialization' : parts.length === 4 ? 'subject' : 'missing'
  }
  if (parts.length === 1 && parts[0] === 'universities') return 'universities'
  if (parts.length === 1 && parts[0] === 'about') return 'about'
  return 'missing'
}

export function getSeoMetadata(pathname: string, language: string, pageTitle?: string | null): Metadata {
  const short = language.toLowerCase().split(/[-_]/)[0]
  const lang: Lang = short === 'fr' || short === 'en' ? short : 'ar'
  const page = classify(pathname)
  const base = copy[lang][page]
  const supplied = pageTitle?.replace(/\s+/g, ' ').trim()
  const dynamic = page === 'exam' || page === 'field' || page === 'specialization' || page === 'subject'
  const heading = (dynamic || page === 'admin') && supplied ? supplied : base.title
  const description = dynamic && supplied && supplied !== base.title
    ? `${supplied}. ${base.description}`
    : base.description
  return { title: `${heading} | ${BRAND}`, description }
}
