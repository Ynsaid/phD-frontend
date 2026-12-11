import { useLang } from '@/hooks/useLocale'
import { ApiError } from '@/api/client'

const copy = {
  en: {
    title:'Reports', subtitle:'Review issues reported by students.', action:'Report an issue',
    dialogTitle:'Report an issue', dialogDescription:'Help improve the archive. No account or contact information is required.',
    reason:'Reason', choose:'Choose a reason', message:'Description', optional:'Optional', privateHint:'Do not include personal or sensitive information.',
    send:'Send report', sending:'Sending…', cancel:'Cancel', close:'Close', sent:'Thank you. Your report was received.',
    required:'Choose a reason. A description is required for Other.', tooLong:'The description cannot exceed 1000 characters.',
    WRONG_EXAM:'Wrong exam', CORRUPT_PDF:'Corrupt PDF', WRONG_SOLUTION:'Incorrect solution', WRONG_CLASSIFICATION:'Wrong classification', DOWNLOAD_ISSUE:'Download issue', OTHER:'Other',
    OPEN:'Open', RESOLVED:'Resolved', DISMISSED:'Dismissed', all:'All statuses', status:'Status',
    openCount:'Open reports', exam:'Exam', created:'Submitted', reviewed:'Reviewed', noMessage:'No description', actions:'Actions',
    resolve:'Resolve', dismiss:'Dismiss', reopen:'Reopen', confirm:'Change the report status?',
    refresh:'Refresh', retry:'Retry', empty:'No reports match these filters.', previous:'Previous', next:'Next', page:'Page',
    filterExam:'Filter this exam', clearExam:'Clear exam filter', publicPage:'View published exam', unpublished:'Not published',
    saved:'Status updated.', error:'Request failed. Check your connection before trying again.',
    uncertain:'The result could not be confirmed. Wait before retrying; the report may already have been received.',
    forbidden:'Access denied. Check your administrator session.', missing:'The record is no longer available.',
    conflict:'The report status changed. The list has been refreshed; review the current status.',
    rateLimit:'Too many requests. Wait at least one minute before trying again.',
    refreshFailed:'The record could have changed. Refresh the list before editing again.',
  },
  fr: {
    title:'Signalements', subtitle:'Consultez les problèmes signalés par les étudiants.', action:'Signaler un problème',
    dialogTitle:'Signaler un problème', dialogDescription:'Aidez à améliorer les archives. Aucun compte ni contact requis.',
    reason:'Motif', choose:'Choisir un motif', message:'Description', optional:'Facultatif', privateHint:'N’incluez aucune information personnelle ou sensible.',
    send:'Envoyer', sending:'Envoi…', cancel:'Annuler', close:'Fermer', sent:'Merci. Votre signalement a été reçu.',
    required:'Choisissez un motif. Une description est requise pour Autre.', tooLong:'La description est limitée à 1000 caractères.',
    WRONG_EXAM:'Sujet incorrect', CORRUPT_PDF:'PDF corrompu', WRONG_SOLUTION:'Corrigé incorrect', WRONG_CLASSIFICATION:'Mauvais classement', DOWNLOAD_ISSUE:'Problème de téléchargement', OTHER:'Autre',
    OPEN:'Ouvert', RESOLVED:'Résolu', DISMISSED:'Rejeté', all:'Tous les statuts', status:'Statut',
    openCount:'Signalements ouverts', exam:'Sujet', created:'Envoyé', reviewed:'Traité', noMessage:'Aucune description', actions:'Actions',
    resolve:'Résoudre', dismiss:'Rejeter', reopen:'Rouvrir', confirm:'Modifier le statut du signalement ?',
    refresh:'Actualiser', retry:'Réessayer', empty:'Aucun signalement correspondant.', previous:'Précédent', next:'Suivant', page:'Page',
    filterExam:'Filtrer ce sujet', clearExam:'Effacer le filtre sujet', publicPage:'Voir le sujet publié', unpublished:'Non publié',
    saved:'Statut mis à jour.', error:'Échec de la requête. Vérifiez votre connexion.',
    uncertain:'Le résultat n’a pas été confirmé. Patientez avant de réessayer ; le signalement a peut-être été reçu.',
    forbidden:'Accès refusé. Vérifiez la session administrateur.', missing:'Cet enregistrement n’est plus disponible.',
    conflict:'Le statut a changé. Vérifiez le statut actuel dans la liste actualisée.',
    rateLimit:'Trop de requêtes. Attendez au moins une minute.',
    refreshFailed:'Les données ont peut-être changé. Actualisez la liste avant toute modification.',
  },
  ar: {
    title:'البلاغات', subtitle:'مراجعة المشاكل التي أبلغ عنها الطلاب.', action:'الإبلاغ عن مشكلة',
    dialogTitle:'الإبلاغ عن مشكلة', dialogDescription:'ساعدنا في تحسين الأرشيف. لا يلزم إنشاء حساب أو تقديم معلومات اتصال.',
    reason:'السبب', choose:'اختر السبب', message:'وصف المشكلة', optional:'اختياري', privateHint:'لا تضع معلومات شخصية أو حساسة.',
    send:'إرسال البلاغ', sending:'جاري الإرسال…', cancel:'إلغاء', close:'إغلاق', sent:'شكرًا لك، تم استلام بلاغك.',
    required:'اختر السبب، وأضف وصفًا عند اختيار سبب آخر.', tooLong:'لا يمكن تجاوز 1000 حرف في الوصف.',
    WRONG_EXAM:'موضوع غير صحيح', CORRUPT_PDF:'ملف PDF تالف', WRONG_SOLUTION:'حل غير صحيح', WRONG_CLASSIFICATION:'تصنيف غير مناسب', DOWNLOAD_ISSUE:'مشكلة في التحميل', OTHER:'سبب آخر',
    OPEN:'مفتوح', RESOLVED:'تمت المعالجة', DISMISSED:'مرفوض', all:'كل الحالات', status:'الحالة',
    openCount:'البلاغات المفتوحة', exam:'الموضوع', created:'تاريخ الإرسال', reviewed:'تاريخ المراجعة', noMessage:'لا يوجد وصف', actions:'الإجراءات',
    resolve:'معالجة', dismiss:'رفض', reopen:'إعادة فتح', confirm:'هل تريد تغيير حالة البلاغ؟',
    refresh:'تحديث', retry:'إعادة المحاولة', empty:'لا توجد بلاغات تطابق التصفية.', previous:'السابق', next:'التالي', page:'الصفحة',
    filterExam:'بلاغات هذا الموضوع', clearExam:'إلغاء تصفية الموضوع', publicPage:'عرض الموضوع المنشور', unpublished:'غير منشور',
    saved:'تم تحديث الحالة.', error:'فشل الطلب. تحقق من الاتصال قبل المحاولة مجددًا.',
    uncertain:'تعذر تأكيد النتيجة. انتظر قبل إعادة المحاولة، فقد يكون الخادم قد استلم البلاغ.',
    forbidden:'تم رفض الوصول. تحقق من جلسة المسؤول.', missing:'لم يعد السجل متاحًا.',
    conflict:'تغيرت حالة البلاغ. راجع الحالة الحالية بعد تحديث القائمة.',
    rateLimit:'طلبات كثيرة. انتظر دقيقة على الأقل قبل المحاولة مجددًا.',
    refreshFailed:'ربما تغيرت البيانات. حدّث القائمة قبل تنفيذ تعديل آخر.',
  },
}
export function useReportsCopy() { return copy[useLang()] }
export type ReportsCopy = ReturnType<typeof useReportsCopy>
export function reportError(error: unknown, c: ReportsCopy, publicSubmission = false) {
  if (error instanceof ApiError) {
    if ([401,403].includes(error.status)) return c.forbidden
    if (error.status === 404) return c.missing
    if (error.status === 409) return c.conflict
    if (error.status === 429) return c.rateLimit
    if (publicSubmission && error.status === 400) return c.required
    if (publicSubmission && (error.status === 0 || error.status >= 500)) return c.uncertain
  }
  return publicSubmission ? c.uncertain : c.error
}
