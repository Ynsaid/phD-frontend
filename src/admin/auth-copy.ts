import { useLang } from '@/hooks/useLocale'

const copy = {
  en: {
    invalid: 'Unable to sign in with these credentials or administrator access is unavailable.',
    sessionError: 'Unable to verify your session. Check your connection and try again.',
    loginError: 'Unable to sign in right now. Please try again.',
    rateLimit: 'Too many attempts. Please wait before trying again.',
    logoutError: 'Sign-out could not be confirmed. Please try again.',
    prototypeTitle: 'Admin data integration in progress',
    prototypeBody: 'Authentication is connected to the server. Document and catalog management still use prototype data; changes here are not production changes.',
  },
  fr: {
    invalid: 'Connexion impossible avec ces identifiants ou accès administrateur indisponible.',
    sessionError: 'Impossible de vérifier votre session. Vérifiez votre connexion et réessayez.',
    loginError: 'Connexion impossible pour le moment. Veuillez réessayer.',
    rateLimit: 'Trop de tentatives. Patientez avant de réessayer.',
    logoutError: 'La déconnexion n’a pas pu être confirmée. Veuillez réessayer.',
    prototypeTitle: 'Intégration des données en cours',
    prototypeBody: 'L’authentification est reliée au serveur. La gestion des documents et du catalogue utilise encore des données de démonstration.',
  },
  ar: {
    invalid: 'تعذر تسجيل الدخول بهذه البيانات أو لا تتوفر صلاحية المسؤول.',
    sessionError: 'تعذر التحقق من جلستك. تحقق من الاتصال ثم أعد المحاولة.',
    loginError: 'تعذر تسجيل الدخول حاليًا. حاول مرة أخرى.',
    rateLimit: 'محاولات كثيرة. انتظر قليلًا قبل إعادة المحاولة.',
    logoutError: 'تعذر تأكيد تسجيل الخروج. حاول مرة أخرى.',
    prototypeTitle: 'ربط بيانات الإدارة قيد التطوير',
    prototypeBody: 'تم ربط المصادقة بالخادم. لا تزال إدارة الوثائق والكتالوج تستخدم بيانات تجريبية ولا تؤثر في بيانات الإنتاج.',
  },
}

export function useAuthCopy() {
  return copy[useLang()]
}
