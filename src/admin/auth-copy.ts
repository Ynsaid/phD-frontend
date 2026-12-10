import { useLang } from '@/hooks/useLocale'

const copy = {
  en: {
    invalid: 'Unable to sign in with these credentials or administrator access is unavailable.',
    sessionError: 'Unable to verify your session. Check your connection and try again.',
    loginError: 'Unable to sign in right now. Please try again.',
    rateLimit: 'Too many attempts. Please wait before trying again.',
    logoutError: 'Sign-out could not be confirmed. Please try again.',
    prototypeTitle: 'Admin data integration in progress',
    prototypeBody: 'Authentication, overview, documents, PDFs and catalog management are connected to the server. Only reports remain unintegrated.',
  },
  fr: {
    invalid: 'Connexion impossible avec ces identifiants ou accès administrateur indisponible.',
    sessionError: 'Impossible de vérifier votre session. Vérifiez votre connexion et réessayez.',
    loginError: 'Connexion impossible pour le moment. Veuillez réessayer.',
    rateLimit: 'Trop de tentatives. Patientez avant de réessayer.',
    logoutError: 'La déconnexion n’a pas pu être confirmée. Veuillez réessayer.',
    prototypeTitle: 'Intégration des données en cours',
    prototypeBody: 'L’authentification, le tableau de bord, les documents, les PDF et le catalogue sont reliés au serveur. Seuls les signalements restent à intégrer.',
  },
  ar: {
    invalid: 'تعذر تسجيل الدخول بهذه البيانات أو لا تتوفر صلاحية المسؤول.',
    sessionError: 'تعذر التحقق من جلستك. تحقق من الاتصال ثم أعد المحاولة.',
    loginError: 'تعذر تسجيل الدخول حاليًا. حاول مرة أخرى.',
    rateLimit: 'محاولات كثيرة. انتظر قليلًا قبل إعادة المحاولة.',
    logoutError: 'تعذر تأكيد تسجيل الخروج. حاول مرة أخرى.',
    prototypeTitle: 'ربط بيانات الإدارة قيد التطوير',
    prototypeBody: 'تم ربط المصادقة ولوحة المعلومات والوثائق وملفات PDF والكتالوج بالخادم. تبقى إدارة البلاغات.',
  },
}

export function useAuthCopy() {
  return copy[useLang()]
}
