import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { validateIntegrations, validateSeminar } from '../src/lib/config-validation.mjs';
import { locales } from '../locales.config.mjs';
import { eventContentIssues, eventSharedFields } from '../src/lib/events-content.mjs';

const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const problems = [];
const missing = [];
const assert = (ok, text) => { if (!ok) problems.push(text); };
const pageNames = ['home','about','services','events','contacts'];
const requiredPartners = ['naip','retail'];

const routes = {
 ru:['ru/index','ru/o-kompanii','ru/uslugi','ru/meropriyatiya','ru/kontakty'],
 it:['index','azienda','servizi','eventi','contatti'],
 en:['en/index','en/about','en/services','en/events','en/contacts'],
};
const keys = (value, prefix='') => Object.entries(value).flatMap(([key,v]) => {
  if (key === 'ogImage') return [];
  const full = `${prefix}${key}`;
  if (Array.isArray(v)) return v.length && typeof v[0] === 'object' ? [full,...keys(v[0],`${full}[].`)] : [full];
  if (v && typeof v === 'object') return [full,...keys(v,`${full}.`)];
  return [full];
}).sort().join('|');
let integrations;
try {
 const base = json('src/content/system/integrations.json');
 integrations = validateIntegrations({
   googleAnalyticsId:process.env.PUBLIC_GOOGLE_ANALYTICS_ID || base.googleAnalyticsId,
   contactFormEndpoint:process.env.PUBLIC_CONTACT_FORM_ENDPOINT || base.contactFormEndpoint,
   registrationUrl:process.env.PUBLIC_REGISTRATION_URL || base.registrationUrl,
   registrationFormEndpoint:process.env.PUBLIC_REGISTRATION_FORM_ENDPOINT || base.registrationFormEndpoint,
 });
 validateSeminar(json('src/content/system/seminar.json'));
 for (const key of ['googleAnalyticsId', 'contactFormEndpoint']) if (!integrations[key]) missing.push(key);
 if (!integrations.registrationFormEndpoint && !integrations.contactFormEndpoint) missing.push('registrationFormEndpoint (or contactFormEndpoint)');
 const design=json('src/content/system/design.json');
 assert(design.defaultDesign==='balance','Единственный макет должен быть Balance');
 assert(design.showSwitcher===false,'Переключатель макетов должен быть отключён');
} catch(error) { problems.push(error.message); }
for (const locale of locales) {
 const ru = locale === 'ru';
 const requiredServices = ru ? ['economics','italian-business','belarusian-business','institutional'] : ['market-research','retail'];
 for (let i=0;i<pageNames.length;i++) {
  const name=pageNames[i], file=`src/content/pages/${locale}/${name}.json`;
  assert(existsSync(file),`Нет файла: ${file}`);
  assert(existsSync(`src/pages/${routes[locale][i]}.astro`),`Нет маршрута: ${routes[locale][i]}`);
  if (!existsSync(file)) continue;
  const data=json(file), reference=json(`src/content/pages/${name==='home' && !ru ? 'it' : 'ru'}/${name}.json`);
  const sharedData=name==='events'?eventSharedFields(data):data;
  const sharedReference=name==='events'?eventSharedFields(reference):reference;
  assert(keys(sharedData)===keys(sharedReference),`Структура перевода расходится: ${file}`);
  assert(Boolean(data.seo?.title && data.seo?.description),`Пустой SEO-блок: ${file}`);
  assert(!/Vikoma|vikoma\.by|Vikub Group|Young Platform|UniCredit|BPER|Sondrio|Planix|11:00|000-00-00|60 реализованных/i.test(JSON.stringify(data)),`Старая заглушка в ${file}`);
  if (name==='home') {
   assert(!/под ключ|chiavi in mano|turnkey|from start to finish/i.test(data.hero.titleLines.join(' ')),`${locale}: в hero осталось старое обещание`);
   assert(data.whatWeDo.cards.length===requiredServices.length,`${locale}: на главной неверное число услуг`);
   assert(data.why.items.length===(ru?6:4),`${locale}: неверное число преимуществ`);
   assert(data.hero.cta.page===(ru?'contacts':'services') && data.hero.secondaryCta.page===(ru?'services':'events'),`${locale}: неверные кнопки первого экрана`);
   assert(data.whatWeDo.cards.every((card,i)=>requiredServices[i]===card.anchor),`${locale}: неизвестные ссылки на услуги`);
  }
  if (name==='about') assert(data.team.people.length===3,`${locale}: в ТЗ 3 участника команды`);
  if (name==='events') {
   assert(Boolean(data.registration.unavailable),`${locale}: статус регистрации пуст`);
   for (const issue of eventContentIssues(data)) problems.push(`${locale}: ${issue}`);
  }
  if (name==='services') assert(data.howWeWork.steps.length===(ru?6:5),`${locale}: неверное число шагов`);
 }
 const settings=json(`src/content/settings/${locale}.json`);
 assert(settings.company.name==='VIKUB',`${locale}: неправильное название компании`);
 assert(settings.company.tagline==='Italy meets Eurasia',`${locale}: неверный слоган`);
 assert(settings.partners.map(p=>p.id).join('|')===requiredPartners.join('|'),`${locale}: неправильный состав партнёров`);
 assert(settings.offices.map(o=>o.id).join('|')==='italy|belarus',`${locale}: порядок офисов отличается от ТЗ`);
 for (const office of settings.offices) {
  assert(Boolean(office.phone)===Boolean(office.tel),`${locale}/${office.id}: заполните оба поля телефона или оставьте оба пустыми`);
  if (office.tel) assert(/^\+[0-9]{7,15}$/.test(office.tel),`${locale}/${office.id}: неверный телефон`);

 }
 for (const social of settings.socials) {
  if (social.href) {
   try {
    const url=new URL(social.href);
    assert(url.protocol==='https:' && !url.username && !url.password,`${locale}: недопустимая ссылка соцсети`);
    const hosts=social.type==='linkedin'?['linkedin.com','www.linkedin.com']:['t.me','telegram.me'];
    assert(hosts.includes(url.hostname),`${locale}: ссылка ${social.type} ведёт не на эту соцсеть`);
   } catch { problems.push(`${locale}: неверная ссылка ${social.type}`); }
  } else if (locale==='ru') missing.push(`social.${social.type}`);
 }
 for (const partner of settings.partners) {
  if (partner.logo) assert(existsSync(partner.logo.replace(/^\/media\//,'src/assets/media/')),`${locale}: логотип не найден: ${partner.logo}`);
 }
 const privacy=json(`src/content/pages/${locale}/contacts.json`).privacy;
 if(privacy.status!=='published' || !privacy.sections?.length) missing.push(`${locale}: privacy — требуется юридическое завершение текста`);
 for (const person of json(`src/content/pages/${locale}/about.json`).team.people) {
  if (person.photo) assert(existsSync(person.photo.replace(/^\/media\//,'src/assets/media/')),`${locale}: фото не найдено: ${person.photo}`);
 }
 const files=readdirSync(`src/content/services/${locale}`).filter(f=>f.endsWith('.md')).sort();
 const active=files.filter(file=>!/^archived:\s*true\s*$/m.test(readFileSync(`src/content/services/${locale}/${file}`,'utf8')));
 assert(active.length===requiredServices.length,`${locale}: неверное число активных услуг`);
 const anchors=active.map(file=>readFileSync(`src/content/services/${locale}/${file}`,'utf8').match(/^anchor:\s*(.+)$/m)?.[1]?.trim());
 assert(anchors.join('|')===requiredServices.join('|'),`${locale}: нарушены порядок или якоря услуг`);
}
if (problems.length) {
 console.error('Ошибки сайта:\n'+problems.map(p=>`  • ${p}`).join('\n'));
 process.exit(1);
}
console.log(`✓ Структура сайта: ${pageNames.length * locales.length + 1} языковых страниц, 8 активных услуг, ссылки и настройки согласованы.`);
if (missing.length) {
 const text=[...new Set(missing)].map(p=>`  · ${p}`).join('\n');
 if (process.argv.includes('--launch')) { console.error('Перед публичным запуском заполните:\n'+text);process.exit(1); }
 console.warn('Не заполнены реальные подключения / материалы (не мешает сборке):\n'+text);
}
