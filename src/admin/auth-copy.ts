import { useLang } from '@/hooks/useLocale'

const copy = {
  en: {
    invalid: 'Unable to sign in with these credentials or administrator access is unavailable.',
    sessionError: 'Unable to verify your session. Check your connection and try again.',
    loginError: 'Unable to sign in right now. Please try again.',
    rateLimit: 'Too many attempts. Please wait before trying again.',
    logoutError: 'Sign-out could not be confirmed. Please try again.',
    prototypeTitle: 'Admin data integration in progress',
    prototypeBody: 'Authentication, overview, documents and PDF management are connected to the server. Catalog management and reports are not yet integrated.',
  },
  fr: {
    invalid: 'Connexion impossible avec ces identifiants ou accès administrateur indisponible.',
    sessionError: 'Impossible de vérifier votre session. Vérifiez votre connexion et réessayez.',
    loginError: 'Connexion impossible pour le moment. Veuillez réessayer.',
    rateLimit: 'Trop de tentatives. Patientez avant de réessayer.',
    logoutError: 'La déconnexion n’a pas pu être confirmée. Veuillez réessayer.',
    prototypeTitle: 'Intégration des données en cours',
    prototypeBody: 'L’authentification, le tableau de bord, les documents et les PDF sont reliés au serveur. Le catalogue et les signalements ne sont pas encore intégrés.',
  },
  ar: {
    invalid: 'تعذر تسجيل الدخول بهذه البيانات أو لا تتوفر صلاحية المسؤول.',
    sessionError: 'تعذر التحقق من جلستك. تحقق من الاتصال ثم أعد المحاولة.',
    loginError: 'تعذر تسجيل الدخول حاليًا. حاول مرة أخرى.',
    rateLimit: 'محاولات كثيرة. انتظر قليلًا قبل إعادة المحاولة.',
    logoutError: 'تعذر تأكيد تسجيل الخروج. حاول مرة أخرى.',
    prototypeTitle: 'ربط بيانات الإدارة قيد التطوير',
    prototypeBody: 'تم ربط المصادقة ولوحة المعلومات والوثائق وملفات PDF بالخادم. لم يتم ربط إدارة الكتالوج والبلاغات بعد.',
  },
}

export function useAuthCopy() {
  return copy[useLang()]
}
