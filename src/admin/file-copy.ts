import { useLang } from '@/hooks/useLocale'

const copy = {
  en: {
    title: 'Manage PDF files', exam: 'Exam paper', solution: 'Solution', none: 'No PDF attached',
    choose: 'Choose PDF', drop: 'Drop one PDF here', limit: 'PDF only, up to 20 MiB', upload: 'Upload',
    remove: 'Remove file', clear: 'Clear selection', cancel: 'Cancel upload', uploading: 'Sending PDF…',
    processing: 'File sent. Waiting for server validation and storage…', removing: 'Removing file…',
    uploaded: 'File uploaded and confirmed by the server.', removed: 'File removed; storage cleanup is handled by the backend.',
    confirm: 'Remove this file? This cannot be undone. To replace it, upload the new PDF afterward.',
    replace: 'To replace a PDF, remove it first and upload the replacement. This is not atomic; keep a local backup.',
    invalid: 'Select a non-empty PDF file no larger than 20 MiB.', signature: 'The selected file does not have a PDF header.',
    uncertain: 'The request was cancelled or interrupted. Refresh to check whether the server received it.',
    saveFirst: 'Save the draft first to attach PDF files.', tooLarge: 'The PDF exceeds the server size limit.',
    pages: 'Pages', refresh: 'Refresh files', draftOnly: 'PDF editing is available for drafts only.',
    refreshFailed: 'The file list could not be refreshed. Retry before another file operation.',
  },
  fr: {
    title: 'Gérer les fichiers PDF', exam: 'Sujet', solution: 'Corrigé', none: 'Aucun PDF joint',
    choose: 'Choisir un PDF', drop: 'Déposez un PDF ici', limit: 'PDF uniquement, 20 Mio maximum', upload: 'Téléverser',
    remove: 'Supprimer le fichier', clear: 'Effacer la sélection', cancel: 'Annuler le dépôt', uploading: 'Envoi du PDF…',
    processing: 'Fichier envoyé. Validation et stockage en cours…', removing: 'Suppression en cours…',
    uploaded: 'Fichier enregistré et confirmé par le serveur.', removed: 'Fichier supprimé ; le serveur gère le nettoyage du stockage.',
    confirm: 'Supprimer ce fichier ? Cette action est irréversible. Déposez ensuite un nouveau PDF pour le remplacer.',
    replace: 'Pour remplacer un PDF, supprimez-le puis déposez le nouveau. Conservez une copie locale.',
    invalid: 'Sélectionnez un PDF non vide de 20 Mio maximum.', signature: 'Le fichier ne possède pas d’en-tête PDF.',
    uncertain: 'Requête interrompue. Actualisez pour vérifier si le serveur a reçu le fichier.',
    saveFirst: 'Enregistrez d’abord le brouillon pour joindre des PDF.', tooLarge: 'Le PDF dépasse la taille autorisée.',
    pages: 'Pages', refresh: 'Actualiser les fichiers', draftOnly: 'Seuls les brouillons permettent de modifier les PDF.',
    refreshFailed: 'Impossible d’actualiser les fichiers. Réessayez avant une nouvelle opération.',
  },
  ar: {
    title: 'إدارة ملفات PDF', exam: 'ملف الموضوع', solution: 'ملف الحل', none: 'لا يوجد PDF مرفق',
    choose: 'اختيار PDF', drop: 'اسحب ملف PDF واحدًا هنا', limit: 'PDF فقط، حتى 20 MiB', upload: 'رفع',
    remove: 'حذف الملف', clear: 'إلغاء الاختيار', cancel: 'إلغاء الرفع', uploading: 'جاري إرسال PDF…',
    processing: 'تم إرسال الملف. في انتظار التحقق والتخزين على الخادم…', removing: 'جاري حذف الملف…',
    uploaded: 'تم رفع الملف وتأكيده من الخادم.', removed: 'تم حذف الملف، ويتولى الخادم تنظيف التخزين.',
    confirm: 'هل تريد حذف الملف؟ لا يمكن التراجع. لاستبداله ارفع ملفًا جديدًا بعد الحذف.',
    replace: 'لاستبدال PDF، احذفه أولًا ثم ارفع البديل. العمليتان ليستا ذريتين؛ احتفظ بنسخة محلية.',
    invalid: 'اختر PDF غير فارغ بحجم لا يتجاوز 20 MiB.', signature: 'الملف المحدد لا يحتوي على ترويسة PDF.',
    uncertain: 'توقف الطلب أو أُلغي. حدّث البيانات للتحقق مما إذا كان الخادم قد استلم الملف.',
    saveFirst: 'احفظ المسودة أولًا لإرفاق ملفات PDF.', tooLarge: 'يتجاوز PDF الحد المسموح على الخادم.',
    pages: 'الصفحات', refresh: 'تحديث الملفات', draftOnly: 'تعديل ملفات PDF متاح للمسودات فقط.',
    refreshFailed: 'تعذر تحديث قائمة الملفات. أعد المحاولة قبل إجراء عملية أخرى.',
  },
}
export function useFileCopy() { return copy[useLang()] }
export type FileCopy = ReturnType<typeof useFileCopy>
