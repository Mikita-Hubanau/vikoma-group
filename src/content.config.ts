import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { eventContentIssues } from './lib/events-content.mjs';

// Content remains editable through /admin/. Unknown fields are rejected so
// CMS / schema mismatches cannot silently discard a user's changes.
const BASE = './src/content';
const idFromFileName = ({ entry }: { entry: string }) => entry.split('/').pop()!.replace(/\.[^.]+$/, '');
const idFromFolder = ({ entry }: { entry: string }) => entry.split('/').slice(-2, -1)[0];
const idLocaleAndSlug = ({ entry }: { entry: string }) => entry.replace(/\.[^.]+$/, '').split('/').slice(-2).join('/');
const seo = z.object({ title: z.string().min(1), description: z.string().min(1), ogImage: z.string().optional() }).strict();
const cta = z.object({ label: z.string(), page: z.enum(['home', 'about', 'services', 'events', 'contacts']) }).strict();
const icon = z.enum(['chart', 'store', 'scales', 'card', 'network', 'building', 'globe', 'check']);
const textItems = z.object({ title: z.string(), items: z.array(z.object({ title: z.string(), text: z.string() }).strict()) }).strict();
const featureGrid = z.object({ title: z.string(), items: z.array(z.object({ icon, title: z.string(), text: z.string() }).strict()).refine(items => [4,6].includes(items.length)) }).strict();
const process = z.object({ eyebrow: z.string(), title: z.string(), steps: z.array(z.object({ title: z.string(), text: z.string() }).strict()).min(5).max(6) }).strict();
const sectionTitle = z.object({ title: z.string(), eyebrow: z.string() }).strict();
const blankEmail = z.union([z.literal(''), z.string().email()]).default('');
const httpsLink = z.union([z.literal(''), z.string().url().refine((s) => s.startsWith('https://'), 'Нужна ссылка https://')]).default('');
const partner = z.object({ id: z.enum(['naip','retail']), shortName: z.string(), name: z.string(), icon, description: z.string(), logo: z.string().default(''), href: httpsLink.default('') }).strict();

const settings = defineCollection({
  loader: glob({ pattern: 'settings/*.json', base: BASE, generateId: idFromFileName }),
  schema: z.object({
    company: z.object({ name: z.string(), tagline: z.string() }).strict(),
    email: blankEmail,
    phones: z.array(z.object({ label: z.string(), display: z.string(), tel: z.string().regex(/^\+[0-9]{7,15}$/) }).strict()).default([]),
    // Retained for compatibility with old content. Public contact links now use socials.
    messengers: z.array(z.object({ type: z.enum(['telegram','whatsapp','viber']), label: z.string(), href: z.string() }).strict()).default([]),
    offices: z.array(z.object({ id: z.enum(['italy','belarus']), title: z.string(), city: z.string(), person: z.string(), address: z.string().default(''), note: z.string(), phone: z.string().default(''), tel: z.union([z.literal(''),z.string().regex(/^\+[0-9]{7,15}$/)]).default(''), email: blankEmail }).strict()).length(2),
    legal: z.array(z.object({ label: z.string(), value: z.string() }).strict()).default([]),
    socials: z.array(z.object({ type: z.enum(['linkedin','telegram']), label: z.string(), href: httpsLink }).strict()).length(2),
    partners: z.array(partner).length(2),
  }).strict(),
});
const homePage = defineCollection({
  loader: glob({ pattern: 'pages/*/home.json', base: BASE, generateId: idFromFolder }),
  schema: z.object({
    seo,
    hero: z.object({ eyebrow: z.string(), titleLines: z.array(z.string()), lead: z.string(), cta, secondaryCta: cta, map: z.object({ countries: z.array(z.object({ id: z.enum(['italy','belarus','russia']), label: z.string() }).strict()) }).strict() }).strict(),
    whatWeDo: z.object({ eyebrow: z.string(), title: z.string(), itemsLabel: z.string(), cards: z.array(z.object({ icon, title: z.string(), text: z.string(), anchor: z.string().regex(/^[a-z-]+$/), items: z.array(z.string()).length(3).optional(), partnerId: z.enum(['naip','retail']).optional(), partnerLabel: z.string().optional() }).strict()).min(2).max(4) }).strict(),
    about: z.object({ eyebrow: z.string(), title: z.string(), paragraphs: z.array(z.string()), cta }).strict(),
    seminar: z.object({ eyebrow: z.string(), title: z.string(), archiveTitle: z.string(), text: z.string(), cta, archiveCta: z.string() }).strict(),
    why: featureGrid,
    belarus: featureGrid.extend({ label: z.string() }).strict().or(z.object({ title: z.string(), text: z.string(), label: z.string() }).strict()),
    partners: sectionTitle,
    contact: z.object({ title: z.string(), text: z.string(), label: z.string() }).strict(),
  }).strict(),
});
const aboutPage = defineCollection({
  loader: glob({ pattern: 'pages/*/about.json', base: BASE, generateId: idFromFolder }),
  schema: z.object({ seo, title: z.string(), lead: z.string(),
    mission: z.object({ title: z.string(), text: z.string() }).strict(),
    subtitle: z.string(),
    team: z.object({ title: z.string(), people: z.array(z.object({ name: z.string(), initials: z.string(), role: z.string(), about: z.string(), photo: z.string().default('') }).strict()).length(3) }).strict(),
    experts: z.object({ eyebrow: z.string(), title: z.string(), text: z.string(), people: z.array(z.string()) }).strict(),
    status: z.object({ title: z.string(), text: z.string(), listTitle: z.string(), items: z.array(z.string()), retail: z.string() }).strict(),
    approach: textItems, partners: sectionTitle,
  }).strict(),
});
const servicesPage = defineCollection({
  loader: glob({ pattern: 'pages/*/services.json', base: BASE, generateId: idFromFolder }),
  schema: z.object({ seo, title: z.string(), lead: z.string(), expertSupport: z.object({ eyebrow: z.string(), title: z.string(), paragraphs: z.array(z.string()).min(2).max(4) }).strict(), howWeWork: process }).strict(),
});
const services = defineCollection({
  loader: glob({ pattern: 'services/*/*.md', base: BASE, generateId: idLocaleAndSlug }),
  schema: z.object({ title: z.string(), order: z.number().int().min(1).max(5), anchor: z.string().regex(/^[a-z-]+$/), icon, partner: z.string().default(''), partnerId: z.enum(['','naip','retail']).default(''), archived: z.boolean().default(false), items: z.array(z.string()).min(1) }).strict(),
});
const eventsPage = defineCollection({
  loader: glob({ pattern: 'pages/*/events.json', base: BASE, generateId: idFromFolder }),
  schema: z.object({ seo, title: z.string(), lead: z.string(), eyebrow: z.string(),
    // Подпись к записи семинара. Пока блока нет — страница просто без видео.
    recording: z.object({ caption: z.string().min(1) }).strict().nullish(),
    detailsTitle: z.string(), dateLabel: z.string(), timeLabel: z.string(), timeNote: z.string(),
    formatLabel: z.string(), formatValue: z.string(), languageLabel: z.string(), languageValue: z.string(), languageNote: z.string(), costLabel: z.string(), costValue: z.string(),
    freeLabel: z.string(), audience: z.object({ title: z.string(), paragraphs: z.array(z.string()) }).strict(),
    benefits: featureGrid.extend({ subtitle: z.string().default('') }),
    // The English translation retains its grouped format, without the removed company presentations.
    programGroups: z.array(z.object({ title: z.string(), indices: z.array(z.number().int().min(0).max(6)).min(1) }).strict()).default([]),
    programTitle: z.string(), programNote: z.string(), program: z.array(z.string()).default([]),
    agenda: z.object({
      format: z.string().min(1),
      items: z.array(z.object({ title: z.string().min(1), speaker: z.string(), paragraphs: z.array(z.string().min(1)).min(1) }).strict()).length(6),
      optionalTitle: z.string().min(1), optionalItems: z.array(z.string().min(1)).length(2),
    }).strict().nullish(),
    durationLabel: z.string(), durationValue: z.string(),
    registration: z.object({ title: z.string(), text: z.string(), button: z.string(), externalNote: z.string(), externalButton: z.string(), unavailable: z.string(), closed: z.string(), ended: z.string(), firstName: z.string(), lastName: z.string(), company: z.string(), email: z.string(), phone: z.string(), requiredNote: z.string(), consent: z.string(), privacyLink: z.string(), sending: z.string(), success: z.string(), error: z.string(), uncertain: z.string(), rateLimited: z.string(), validationError: z.string() }).strict(),
  }).strict().superRefine((page, context) => {
    for (const message of eventContentIssues(page)) context.addIssue({ code: 'custom', message });
  }),
});
const contactsPage = defineCollection({
  loader: glob({ pattern: 'pages/*/contacts.json', base: BASE, generateId: idFromFolder }),
  schema: z.object({ seo, title: z.string(), lead: z.string(),
    contactsLabel: z.string(), italy: z.string(), belarus: z.string(), email: z.string(),
    socialTitle: z.string(), socialPending: z.string(), pendingLabel: z.string(),
    form: z.object({ title: z.string(), lead: z.string(), followUp: z.string(), responseNote: z.string(),
      name: z.string(), email: z.string(), phone: z.string(), company: z.string(), service: z.string(),
      servicePlaceholder: z.string(), services: z.array(z.string()).refine(items => [8,16].includes(items.length)), directEmail: z.string(),
      message: z.string(), requiredNote: z.string(), consent: z.string(), privacyLink: z.string(),
      submit: z.string(), sending: z.string(), success: z.string(), error: z.string(), uncertain: z.string(),
      rateLimited: z.string(), validationError: z.string(), unavailable: z.string()
    }).strict(),
    privacy: z.object({
      title: z.string(), text: z.string(), policyLabel: z.string(), policyUrl: httpsLink,
      status: z.enum(['draft', 'published']).default('draft'),
      reviewNote: z.string().default(''),
      sections: z.array(z.object({ title: z.string(), paragraphs: z.array(z.string()) }).strict()).default([]),
    }).strict(),
  }).strict(),
});
// Legacy industry data is retained as a reusable archive, not a menu section.
const industriesPage = defineCollection({
  loader: glob({ pattern: 'pages/*/industries.json', base: BASE, generateId: idFromFolder }),
  schema: z.object({ seo, title: z.string(), lead: z.string() }),
});
// ── Отрасли: по файлу на отрасль ──────────────────────────────
const industries = defineCollection({
  loader: glob({ pattern: 'industries/*/*.md', base: BASE, generateId: idLocaleAndSlug }),
  schema: z.object({
    title: z.string(),
    order: z.number(),
    /** Короткая подпись под заголовком: «станки, линии, комплектующие» */
    summary: z.string(),
    /** Картинка. Пока пусто — рисуется заглушка с подсказкой, что искать. */
    image: z.string().optional(),
    /** Подсказка фотографу/редактору, какое фото сюда нужно */
    imageHint: z.string().optional(),
  }),
});

// ── Каталог блоков (служебная страница, только на русском) ────
const blocksPage = defineCollection({
  loader: glob({ pattern: 'system/blocks.json', base: BASE, generateId: () => 'blocks' }),
  schema: z.object({
    seo,
    title: z.string(),
    lead: z.string(),
    mediaNote: z.string(),
    serviceNote: z.string(),
    /** Ролик для показа блока «Видео с YouTube» */
    youtube: z
      .object({
        videoId: z.string().default(''),
        poster: z.string().default(''),
        title: z.string().default('Видео'),
        caption: z.string().default(''),
      })
      .default({}),
    blocks: z.array(
      z.object({
        /** Совпадает с id блока в коде страницы — по нему подставляется показ */
        id: z.string(),
        name: z.string(),
        when: z.string(),
        needs: z.string().default(''),
        /** Свободная пометка: «берём», «не нужен», «переделать» */
        note: z.string().default(''),
      }),
    ),
  }),
});

// ── Страница «не найдено» (служебная, тексты на трёх языках) ──
const notFoundPage = defineCollection({
  loader: glob({ pattern: 'system/notfound.json', base: BASE, generateId: () => 'notfound' }),
  schema: z.object({
    seo,
    texts: z.array(z.object({ code: z.enum(['ru', 'it', 'en']), text: z.string() })),
  }),
});

export const collections = { settings, homePage, aboutPage, servicesPage, services, eventsPage, contactsPage, industriesPage, industries, blocksPage, notFoundPage };
