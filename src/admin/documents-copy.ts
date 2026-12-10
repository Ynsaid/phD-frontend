import { useLang } from '@/hooks/useLocale'
import { ApiError } from '@/api/client'

const copy = {
  en: {
    title: 'Documents', subtitle: 'Manage doctoral exam records.', create: 'New exam', edit: 'Edit draft',
    all: 'All', DRAFT: 'Draft', PUBLISHED: 'Published', ARCHIVED: 'Archived',
    publish: 'Publish', unpublish: 'Unpublish', archive: 'Archive', restore: 'Restore', delete: 'Delete permanently',
    confirm: 'Confirm this action?', confirmDelete: 'Permanently delete this archived exam and its associated files? This cannot be undone.',
    missingPdf: 'An exam PDF is required before publishing.', noData: 'No documents found.',
    titleLabel: 'Title', description: 'Description', university: 'University', subject: 'Subject', specializations: 'Specializations',
    year: 'Academic year start', language: 'Document language', choose: 'Select…', optional: 'Optional',
    specHint: 'Select 1–10 specializations. Only subjects common to all selected specializations are available.',
    noCommon: 'No common subjects. Change the selected specializations.', selectSpec: 'Select at least one specialization first.',
    validation: 'Check the required fields, title (3–200 characters), year (1900–2100) and subject relationships.',
    noEdit: 'Only drafts can be edited. Unpublish or restore the exam first.',
    fileNote: 'PDF upload and removal from this dashboard will be connected in the next stage. Existing files are preserved.',
    files: 'Attached files', none: 'No files attached.', createSuccess: 'Draft created.', updateSuccess: 'Draft saved.',
    success: 'Action completed.', error: 'The request failed. Refresh before retrying a write.',
    forbidden: 'Access denied. Check your administrator session.', rateLimit: 'Too many requests. Try again later.',
    noCatalog: 'The catalog is unavailable or incomplete.', refresh: 'Refresh', previous: 'Previous', next: 'Next',
    actions: 'Actions', save: 'Save draft', back: 'Back to documents', exam: 'Exam', solution: 'Solution',
    invalidId: 'Invalid exam identifier.', selectStatus: 'Filter by status', page: 'Page',
  },
  fr: {
    title: 'Documents', subtitle: 'Gérez les sujets de doctorat.', create: 'Nouveau sujet', edit: 'Modifier le brouillon',
    all: 'Tous', DRAFT: 'Brouillon', PUBLISHED: 'Publié', ARCHIVED: 'Archivé',
    publish: 'Publier', unpublish: 'Dépublier', archive: 'Archiver', restore: 'Restaurer', delete: 'Supprimer définitivement',
    confirm: 'Confirmer cette action ?', confirmDelete: 'Supprimer définitivement ce sujet archivé et ses fichiers ? Cette action est irréversible.',
    missingPdf: 'Un PDF du sujet est nécessaire avant publication.', noData: 'Aucun document trouvé.',
    titleLabel: 'Titre', description: 'Description', university: 'Université', subject: 'Matière', specializations: 'Spécialités',
    year: 'Début de l’année universitaire', language: 'Langue du document', choose: 'Choisir…', optional: 'Facultatif',
    specHint: 'Sélectionnez 1 à 10 spécialités. Seules les matières communes sont proposées.',
    noCommon: 'Aucune matière commune. Modifiez les spécialités.', selectSpec: 'Sélectionnez au moins une spécialité.',
    validation: 'Vérifiez les champs, le titre (3–200 caractères), l’année (1900–2100) et les relations.',
    noEdit: 'Seuls les brouillons sont modifiables. Dépubliez ou restaurez le sujet.',
    fileNote: 'Le dépôt et la suppression des PDF seront intégrés à la prochaine étape. Les fichiers existants sont conservés.',
    files: 'Fichiers joints', none: 'Aucun fichier joint.', createSuccess: 'Brouillon créé.', updateSuccess: 'Brouillon enregistré.',
    success: 'Action effectuée.', error: 'La requête a échoué. Actualisez avant de réessayer.',
    forbidden: 'Accès refusé. Vérifiez votre session administrateur.', rateLimit: 'Trop de requêtes. Réessayez plus tard.',
    noCatalog: 'Catalogue indisponible ou incomplet.', refresh: 'Actualiser', previous: 'Précédent', next: 'Suivant',
    actions: 'Actions', save: 'Enregistrer le brouillon', back: 'Retour aux documents', exam: 'Sujet', solution: 'Corrigé',
    invalidId: 'Identifiant de sujet invalide.', selectStatus: 'Filtrer par statut', page: 'Page',
  },
  ar: {
    title: 'المواضيع', subtitle: 'إدارة سجلات مواضيع الدكتوراه.', create: 'موضوع جديد', edit: 'تعديل المسودة',
    all: 'الكل', DRAFT: 'مسودة', PUBLISHED: 'منشور', ARCHIVED: 'مؤرشف',
    publish: 'نشر', unpublish: 'إلغاء النشر', archive: 'أرشفة', restore: 'استرجاع', delete: 'حذف نهائي',
    confirm: 'هل تريد تأكيد العملية؟', confirmDelete: 'هل تريد حذف الموضوع المؤرشف وملفاته نهائيًا؟ لا يمكن التراجع.',
    missingPdf: 'يجب إرفاق PDF للموضوع قبل النشر.', noData: 'لا توجد مواضيع.',
    titleLabel: 'عنوان الموضوع', description: 'الوصف', university: 'الجامعة', subject: 'المادة', specializations: 'التخصصات',
    year: 'بداية السنة الجامعية', language: 'لغة الوثيقة', choose: 'اختر…', optional: 'اختياري',
    specHint: 'اختر من تخصص واحد إلى 10 تخصصات. تظهر فقط المواد المشتركة بينها.',
    noCommon: 'لا توجد مادة مشتركة. غيّر التخصصات المحددة.', selectSpec: 'اختر تخصصًا واحدًا على الأقل أولًا.',
    validation: 'تحقق من الحقول المطلوبة والعنوان (3–200 حرف) والسنة (1900–2100) وعلاقات المواد.',
    noEdit: 'يمكن تعديل المسودات فقط. ألغِ النشر أو استرجع الموضوع أولًا.',
    fileNote: 'سيُربط رفع وحذف ملفات PDF من هذه اللوحة في المرحلة القادمة. الملفات الحالية محفوظة.',
    files: 'الملفات المرفقة', none: 'لا توجد ملفات.', createSuccess: 'تم إنشاء المسودة.', updateSuccess: 'تم حفظ المسودة.',
    success: 'تمت العملية بنجاح.', error: 'فشل الطلب. حدّث البيانات قبل إعادة محاولة الكتابة.',
    forbidden: 'تم رفض الوصول. تحقق من جلسة المسؤول.', rateLimit: 'طلبات كثيرة. حاول لاحقًا.',
    noCatalog: 'الكتالوج غير متاح أو غير مكتمل.', refresh: 'تحديث', previous: 'السابق', next: 'التالي',
    actions: 'الإجراءات', save: 'حفظ المسودة', back: 'العودة إلى المواضيع', exam: 'الموضوع', solution: 'الحل',
    invalidId: 'معرف الموضوع غير صالح.', selectStatus: 'تصفية حسب الحالة', page: 'الصفحة',
  },
}

export function useDocumentCopy() { return copy[useLang()] }
export type DocumentCopy = ReturnType<typeof useDocumentCopy>

export function documentError(error: unknown, text: DocumentCopy) {
  if (error instanceof ApiError) {
    if ([401, 403].includes(error.status)) return text.forbidden
    if (error.status === 429) return text.rateLimit
    if ([400, 404, 409, 422].includes(error.status)) return error.message
  }
  return text.error
}
