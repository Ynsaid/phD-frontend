/**
 * MOCK DATA — illustrative prototype content only.
 * The specializations and subjects are an example structure, not an official academic classification.
 * University names are used for realism; no record here is an actual exam paper from these institutions.
 */
import type { AcademicField, Specialization, Subject, University } from '../types'

export const sampleFields: AcademicField[] = [
  {
    id: 'computer-science',
    slug: 'computer-science',
    name: { en: 'Computer Science', fr: 'Informatique', ar: 'الإعلام الآلي' },
    description: {
      en: 'Doctoral entrance exams across computing specializations.',
      fr: "Concours d'accès au doctorat dans les spécialités de l'informatique.",
      ar: 'مسابقات الالتحاق بالدكتوراه في تخصصات الإعلام الآلي.',
    },
  },
]

export const sampleSpecializations: Specialization[] = [
  {
    id: 'artificial-intelligence',
    slug: 'artificial-intelligence',
    fieldId: 'computer-science',
    icon: 'brain',
    name: { en: 'Artificial Intelligence', fr: 'Intelligence artificielle', ar: 'الذكاء الاصطناعي' },
    description: {
      en: 'Learning systems, reasoning, and the mathematics behind them.',
      fr: 'Systèmes apprenants, raisonnement et fondements mathématiques.',
      ar: 'أنظمة التعلم والاستدلال وأسسها الرياضية.',
    },
  },
  {
    id: 'cybersecurity',
    slug: 'cybersecurity',
    fieldId: 'computer-science',
    icon: 'shield',
    name: { en: 'Cybersecurity', fr: 'Cybersécurité', ar: 'الأمن السيبراني' },
    description: {
      en: 'Protecting systems, networks, and data against attacks.',
      fr: 'Protection des systèmes, des réseaux et des données.',
      ar: 'حماية الأنظمة والشبكات والبيانات من الهجمات.',
    },
  },
  {
    id: 'software-engineering',
    slug: 'software-engineering',
    fieldId: 'computer-science',
    icon: 'code',
    name: { en: 'Software Engineering', fr: 'Génie logiciel', ar: 'هندسة البرمجيات' },
    description: {
      en: 'Designing, building, and maintaining reliable software.',
      fr: 'Conception, développement et maintenance de logiciels fiables.',
      ar: 'تصميم وتطوير وصيانة برمجيات موثوقة.',
    },
  },
  {
    id: 'data-science',
    slug: 'data-science',
    fieldId: 'computer-science',
    icon: 'chart',
    name: { en: 'Data Science', fr: 'Science des données', ar: 'علم البيانات' },
    description: {
      en: 'Extracting knowledge from data with statistics and learning.',
      fr: 'Extraire des connaissances des données par la statistique.',
      ar: 'استخراج المعرفة من البيانات بالإحصاء والتعلم.',
    },
  },
  {
    id: 'information-systems',
    slug: 'information-systems',
    fieldId: 'computer-science',
    icon: 'layers',
    name: { en: 'Information Systems', fr: "Systèmes d'information", ar: 'أنظمة المعلومات' },
    description: {
      en: 'Modelling and managing information in organisations.',
      fr: "Modéliser et gérer l'information dans les organisations.",
      ar: 'نمذجة المعلومات وإدارتها داخل المؤسسات.',
    },
  },
  {
    id: 'networks-distributed-systems',
    slug: 'networks-distributed-systems',
    fieldId: 'computer-science',
    icon: 'network',
    name: {
      en: 'Networks and Distributed Systems',
      fr: 'Réseaux et systèmes distribués',
      ar: 'الشبكات والأنظمة الموزعة',
    },
    description: {
      en: 'Protocols, distributed computing, and cloud infrastructure.',
      fr: 'Protocoles, calcul distribué et infrastructures cloud.',
      ar: 'البروتوكولات والحوسبة الموزعة والبنى السحابية.',
    },
  },
]

function subject(id: string, slug: string, specializationId: string, name: Subject['name'], aliases: string[] = []): Subject {
  return { id, slug, specializationId, name, aliases }
}

export const sampleSubjects: Subject[] = [
  subject('ai-machine-learning', 'machine-learning', 'artificial-intelligence', { en: 'Machine Learning', fr: 'Apprentissage automatique', ar: 'التعلم الآلي' }, ['ml', 'machine learning']),
  subject('ai-deep-learning', 'deep-learning', 'artificial-intelligence', { en: 'Deep Learning', fr: 'Apprentissage profond', ar: 'التعلم العميق' }, ['dl', 'neural networks', 'reseaux de neurones']),
  subject('ai-probability-statistics', 'probability-statistics', 'artificial-intelligence', { en: 'Probability and Statistics', fr: 'Probabilités et statistiques', ar: 'الاحتمالات والإحصاء' }, ['proba', 'stats']),
  subject('ai-algorithms', 'algorithms', 'artificial-intelligence', { en: 'Algorithms', fr: 'Algorithmique', ar: 'الخوارزميات' }, ['algo']),

  subject('sec-cryptography', 'cryptography', 'cybersecurity', { en: 'Cryptography', fr: 'Cryptographie', ar: 'التشفير' }, ['crypto']),
  subject('sec-network-security', 'network-security', 'cybersecurity', { en: 'Network Security', fr: 'Sécurité des réseaux', ar: 'أمن الشبكات' }),
  subject('sec-computer-networks', 'computer-networks', 'cybersecurity', { en: 'Computer Networks', fr: 'Réseaux informatiques', ar: 'الشبكات المعلوماتية' }, ['tcp ip']),

  subject('se-software-architecture', 'software-architecture', 'software-engineering', { en: 'Software Architecture', fr: 'Architecture logicielle', ar: 'معمارية البرمجيات' }),
  subject('se-databases', 'databases', 'software-engineering', { en: 'Databases', fr: 'Bases de données', ar: 'قواعد البيانات' }, ['bdd', 'sgbd', 'sql', 'db']),
  subject('se-advanced-algorithms', 'advanced-algorithms', 'software-engineering', { en: 'Advanced Algorithms', fr: 'Algorithmique avancée', ar: 'الخوارزميات المتقدمة' }, ['algo']),
  subject('se-software-engineering', 'software-engineering', 'software-engineering', { en: 'Software Engineering', fr: 'Génie logiciel', ar: 'هندسة البرمجيات' }, ['gl', 'uml']),

  subject('ds-data-mining', 'data-mining', 'data-science', { en: 'Data Mining', fr: 'Fouille de données', ar: 'التنقيب في البيانات' }, ['data mining']),
  subject('ds-statistics', 'statistics', 'data-science', { en: 'Statistics', fr: 'Statistiques', ar: 'الإحصاء' }, ['stats']),
  subject('ds-machine-learning', 'machine-learning', 'data-science', { en: 'Machine Learning', fr: 'Apprentissage automatique', ar: 'التعلم الآلي' }, ['ml']),

  subject('is-information-systems', 'information-systems', 'information-systems', { en: 'Information Systems', fr: "Systèmes d'information", ar: 'أنظمة المعلومات' }, ['si', 'merise']),
  subject('is-databases', 'databases', 'information-systems', { en: 'Databases', fr: 'Bases de données', ar: 'قواعد البيانات' }, ['bdd', 'sgbd', 'sql', 'db']),
  subject('is-decision-support', 'decision-support-systems', 'information-systems', { en: 'Decision Support Systems', fr: "Systèmes d'aide à la décision", ar: 'أنظمة دعم القرار' }, ['sad', 'bi']),

  subject('net-computer-networks', 'computer-networks', 'networks-distributed-systems', { en: 'Computer Networks', fr: 'Réseaux informatiques', ar: 'الشبكات المعلوماتية' }, ['tcp ip']),
  subject('net-distributed-systems', 'distributed-systems', 'networks-distributed-systems', { en: 'Distributed Systems', fr: 'Systèmes distribués', ar: 'الأنظمة الموزعة' }, ['rsd']),
  subject('net-operating-systems', 'operating-systems', 'networks-distributed-systems', { en: 'Operating Systems', fr: "Systèmes d'exploitation", ar: 'أنظمة التشغيل' }, ['os', 'se']),
  subject('net-cloud-computing', 'cloud-computing', 'networks-distributed-systems', { en: 'Cloud Computing', fr: 'Informatique en nuage', ar: 'الحوسبة السحابية' }, ['cloud']),
]

function university(id: string, shortName: University['shortName'], name: University['name'], city: University['city']): University {
  return { id, slug: id, shortName, name, city }
}

const ALGIERS = { en: 'Algiers', fr: 'Alger', ar: 'الجزائر' }
const ORAN = { en: 'Oran', fr: 'Oran', ar: 'وهران' }

export const sampleUniversities: University[] = [
  university('usthb', { en: 'USTHB', fr: 'USTHB', ar: 'USTHB' }, { en: 'University of Science and Technology Houari Boumediene', fr: 'Université des Sciences et de la Technologie Houari Boumediene', ar: 'جامعة العلوم والتكنولوجيا هواري بومدين' }, ALGIERS),
  university('esi', { en: 'ESI', fr: 'ESI', ar: 'ESI' }, { en: 'Higher National School of Computer Science', fr: "École nationale Supérieure d'Informatique", ar: 'المدرسة الوطنية العليا للإعلام الآلي' }, ALGIERS),
  university('blida-1', { en: 'Blida 1', fr: 'Blida 1', ar: 'البليدة 1' }, { en: 'Saad Dahlab University Blida 1', fr: 'Université Saad Dahlab Blida 1', ar: 'جامعة سعد دحلب البليدة 1' }, { en: 'Blida', fr: 'Blida', ar: 'البليدة' }),
  university('constantine-2', { en: 'Constantine 2', fr: 'Constantine 2', ar: 'قسنطينة 2' }, { en: 'Abdelhamid Mehri University Constantine 2', fr: 'Université Abdelhamid Mehri Constantine 2', ar: 'جامعة عبد الحميد مهري قسنطينة 2' }, { en: 'Constantine', fr: 'Constantine', ar: 'قسنطينة' }),
  university('oran-1', { en: 'Oran 1', fr: 'Oran 1', ar: 'وهران 1' }, { en: 'University of Oran 1 Ahmed Ben Bella', fr: 'Université Oran 1 Ahmed Ben Bella', ar: 'جامعة وهران 1 أحمد بن بلة' }, ORAN),
  university('usto-mb', { en: 'USTO-MB', fr: 'USTO-MB', ar: 'USTO-MB' }, { en: 'Mohamed Boudiaf University of Science and Technology of Oran', fr: "Université des Sciences et de la Technologie d'Oran Mohamed-Boudiaf", ar: 'جامعة العلوم والتكنولوجيا محمد بوضياف وهران' }, ORAN),
  university('bejaia', { en: 'Béjaïa', fr: 'Béjaïa', ar: 'بجاية' }, { en: 'Abderrahmane Mira University of Béjaïa', fr: 'Université Abderrahmane Mira de Béjaïa', ar: 'جامعة عبد الرحمان ميرة بجاية' }, { en: 'Béjaïa', fr: 'Béjaïa', ar: 'بجاية' }),
  university('setif-1', { en: 'Sétif 1', fr: 'Sétif 1', ar: 'سطيف 1' }, { en: 'Ferhat Abbas University Sétif 1', fr: 'Université Ferhat Abbas Sétif 1', ar: 'جامعة فرحات عباس سطيف 1' }, { en: 'Sétif', fr: 'Sétif', ar: 'سطيف' }),
  university('tlemcen', { en: 'Tlemcen', fr: 'Tlemcen', ar: 'تلمسان' }, { en: 'Abou Bekr Belkaïd University of Tlemcen', fr: 'Université Abou Bekr Belkaïd de Tlemcen', ar: 'جامعة أبو بكر بلقايد تلمسان' }, { en: 'Tlemcen', fr: 'Tlemcen', ar: 'تلمسان' }),
  university('annaba', { en: 'Annaba', fr: 'Annaba', ar: 'عنابة' }, { en: 'Badji Mokhtar University of Annaba', fr: "Université Badji Mokhtar d'Annaba", ar: 'جامعة باجي مختار عنابة' }, { en: 'Annaba', fr: 'Annaba', ar: 'عنابة' }),
  university('tizi-ouzou', { en: 'Tizi Ouzou', fr: 'Tizi Ouzou', ar: 'تيزي وزو' }, { en: 'Mouloud Mammeri University of Tizi Ouzou', fr: 'Université Mouloud Mammeri de Tizi Ouzou', ar: 'جامعة مولود معمري تيزي وزو' }, { en: 'Tizi Ouzou', fr: 'Tizi Ouzou', ar: 'تيزي وزو' }),
  university('ouargla', { en: 'Ouargla', fr: 'Ouargla', ar: 'ورقلة' }, { en: 'Kasdi Merbah University of Ouargla', fr: 'Université Kasdi Merbah Ouargla', ar: 'جامعة قاصدي مرباح ورقلة' }, { en: 'Ouargla', fr: 'Ouargla', ar: 'ورقلة' }),
]

export const sampleAcademicYears = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024]
