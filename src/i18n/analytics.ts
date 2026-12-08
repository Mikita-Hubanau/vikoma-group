import type { Locale } from './config';
export const analyticsText: Record<Locale, { title: string; text: string; accept: string; reject: string }> = {
 ru: { title:'Разрешить аналитику?', text:'С вашего согласия мы используем Google Analytics, чтобы понимать, как посещают сайт. Без согласия аналитика не загружается. Изменить выбор можно внизу страницы.', accept:'Разрешить аналитику', reject:'Без аналитики' },
 it: { title:'Consentire l’analisi delle visite?', text:'Con il vostro consenso utilizziamo Google Analytics per capire come viene visitato il sito. Senza consenso il servizio non viene caricato. Potete modificare la scelta in fondo alla pagina.', accept:'Consenti l’analisi', reject:'Senza analisi' },
 en: { title:'Allow analytics?', text:'With your consent, we use Google Analytics to understand how visitors use this website. Analytics does not load without consent. You can change your choice at the bottom of the page.', accept:'Allow analytics', reject:'Without analytics' },
};
