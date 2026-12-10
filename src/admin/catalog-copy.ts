import { useLang } from '@/hooks/useLocale'
import { ApiError } from '@/api/client'

const copy = {
  en: {
    title:'Academic catalog', subtitle:'Manage academic fields, specializations, subjects and universities.',
    fields:'Fields', specializations:'Specializations', subjects:'Subjects', universities:'Universities',
    name:'Name (default)', nameAr:'Arabic name', nameEn:'English name', slug:'Slug', description:'Description', wilaya:'Wilaya', field:'Academic field',
    create:'Add', edit:'Edit', remove:'Delete', manage:'Manage subjects', save:'Save', cancel:'Cancel', refresh:'Refresh', select:'Select…',
    search:'Search names or slug', empty:'No items found.', loading:'Loading…', success:'Changes saved.', error:'Request failed. Refresh before trying again.',
    forbidden:'Access denied. Check your administrator session.', conflict:'Conflict: the item may be duplicated or referenced.',
    invalid:'Check all required fields and the lowercase slug.', confirmDelete:'Permanently delete this item?', linked:'Linked subjects',
    relationHint:'Saving replaces the entire subject set for this specialization. Removing a subject used by an exam may be rejected.',
    max:'Select at most 100 subjects.', changed:'Relations changed on the server. Close and reopen the editor before saving.',
    immutable:'The field cannot be changed after creation.', confirmLinks:'Save this complete subject selection?',
    references:'References must be removed safely before deletion.', refreshError:'Refresh failed; reload before editing again.',
    optional:'Optional', saving:'Saving…', nothing:'No subjects available.',
  },
  fr: {
    title:'Catalogue académique', subtitle:'Gérez les domaines, spécialités, matières et universités.',
    fields:'Domaines', specializations:'Spécialités', subjects:'Matières', universities:'Universités',
    name:'Nom (par défaut)', nameAr:'Nom arabe', nameEn:'Nom anglais', slug:'Identifiant URL', description:'Description', wilaya:'Wilaya', field:'Domaine',
    create:'Ajouter', edit:'Modifier', remove:'Supprimer', manage:'Gérer les matières', save:'Enregistrer', cancel:'Annuler', refresh:'Actualiser', select:'Sélectionner…',
    search:'Rechercher par nom ou identifiant', empty:'Aucun résultat.', loading:'Chargement…', success:'Modifications enregistrées.', error:'Échec de la requête. Actualisez avant de réessayer.',
    forbidden:'Accès refusé. Vérifiez la session administrateur.', conflict:'Conflit : élément en double ou référencé.',
    invalid:'Vérifiez les champs requis et l’identifiant en minuscules.', confirmDelete:'Supprimer définitivement cet élément ?', linked:'Matières liées',
    relationHint:'L’enregistrement remplace toutes les matières de la spécialité. Le retrait d’une matière utilisée par un sujet peut être refusé.',
    max:'Sélectionnez au maximum 100 matières.', changed:'Les liens ont changé sur le serveur. Fermez et rouvrez le formulaire.',
    immutable:'Le domaine ne peut plus être modifié après la création.', confirmLinks:'Enregistrer cette sélection complète ?',
    references:'Les références doivent être retirées avant la suppression.', refreshError:'Échec de l’actualisation. Rechargez avant toute modification.',
    optional:'Facultatif', saving:'Enregistrement…', nothing:'Aucune matière disponible.',
  },
  ar: {
    title:'الكتالوج الأكاديمي', subtitle:'إدارة المجالات والتخصصات والمواد والجامعات.',
    fields:'المجالات', specializations:'التخصصات', subjects:'المواد', universities:'الجامعات',
    name:'الاسم الأساسي', nameAr:'الاسم بالعربية', nameEn:'الاسم بالإنجليزية', slug:'معرّف الرابط', description:'الوصف', wilaya:'الولاية', field:'المجال الأكاديمي',
    create:'إضافة', edit:'تعديل', remove:'حذف', manage:'إدارة المواد', save:'حفظ', cancel:'إلغاء', refresh:'تحديث', select:'اختر…',
    search:'البحث بالاسم أو معرف الرابط', empty:'لا توجد نتائج.', loading:'جاري التحميل…', success:'تم حفظ التغييرات.', error:'فشل الطلب. حدّث البيانات قبل المحاولة مجددًا.',
    forbidden:'تم رفض الوصول. تحقق من جلسة المسؤول.', conflict:'تعارض: قد يكون العنصر مكررًا أو مرتبطًا ببيانات أخرى.',
    invalid:'تحقق من الحقول المطلوبة ومعرف الرابط بالأحرف اللاتينية الصغيرة.', confirmDelete:'هل تريد حذف هذا العنصر نهائيًا؟', linked:'المواد المرتبطة',
    relationHint:'الحفظ يستبدل قائمة المواد كاملة. قد يرفض الخادم إزالة مادة مرتبطة بموضوع امتحان.',
    max:'اختر 100 مادة على الأكثر.', changed:'تغيرت العلاقات على الخادم. أغلق محرر العلاقات وافتحه مجددًا.',
    immutable:'لا يمكن تغيير المجال بعد إنشاء التخصص.', confirmLinks:'هل تريد حفظ قائمة المواد المحددة بالكامل؟',
    references:'يجب إزالة العلاقات بأمان قبل الحذف.', refreshError:'تعذر التحديث. أعد تحميل البيانات قبل تعديلها.',
    optional:'اختياري', saving:'جاري الحفظ…', nothing:'لا توجد مواد متاحة.',
  },
}
export function useCatalogCopy() { return copy[useLang()] }
export type CatalogCopy = ReturnType<typeof useCatalogCopy>
export function catalogError(error: unknown, c: CatalogCopy) {
  if (error instanceof ApiError) {
    if ([401,403].includes(error.status)) return c.forbidden
    if (error.status === 409) return c.conflict + ' ' + error.message
    if ([400,404,422].includes(error.status)) return error.message
  }
  if (error instanceof Error && error.message === c.changed) return c.changed
  return c.error
}
