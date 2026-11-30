import { cache } from 'react';
import { createAnonClient } from './supabase/server';

/** Всички текстове на сайта с текста по подразбиране. Админът ги променя в „Съдържание“. */
export const CONTENT_DEFAULTS = {
  hero_kicker: { label: 'Начало: надпис над заглавието', value: 'Осмели се да почистиш' },
  hero_title: { label: 'Начало: заглавие (нов ред = Enter)', value: 'Еко почистване.\nПросто и истински.' },
  hero_lead: { label: 'Начало: текст под заглавието', value: 'Обучения, уъркшопи, онлайн събития и консултации — и подбрани продукти без агресивна химия.' },
  hero_btn_primary: { label: 'Начало: основен бутон', value: 'Запази консултация' },
  hero_btn_secondary: { label: 'Начало: втори бутон', value: 'Към магазина' },
  family_text: { label: 'Текст „Част от семейството на“', value: 'Част от семейството на' },
  family_name: { label: 'Име на семейството', value: 'Kings Level' },

  statement: { label: 'Начало: голямото изречение под първия екран', value: 'Чистият дом не бива да струва здравето ни.' },

  shatter_kicker: { label: 'Черната секция (камъкът се пръска): надпис', value: 'Без агресивна химия' },
  shatter_title: { label: 'Черната секция: заглавие', value: 'Под мръсотията е чистотата.' },
  shatter_sub: { label: 'Черната секция: текст', value: 'Натурални препарати, които почистват дома ти, без да вредят на хората в него.' },

  about_kicker: { label: 'За мен: надпис', value: 'За мен' },
  about_title: { label: 'За мен: заглавие', value: 'Здравей, аз съм Любослав.' },
  about_p1: { label: 'За мен: първи абзац', value: 'Създадох Just Clean, защото вярвам, че чистият дом не бива да струва здравето ни. Екологичното почистване е основата на всичко, което правя.' },
  about_p2: { label: 'За мен: втори абзац', value: 'Чрез обучения, практически уъркшопи и лични консултации ти показвам система, която работи — с правилните продукти и без излишна химия.' },
  about_full: { label: 'Страница „За мен“: пълен текст (празен ред = нов абзац)', value: '' },
  about_photo: { label: 'Снимка „За мен“ (качва се отдолу)', value: '' },
  stat1_value: { label: 'Число 1 (примерно — провери)', value: '500+' },
  stat1_label: { label: 'Число 1: надпис', value: 'обучени клиенти' },
  stat2_value: { label: 'Число 2 (примерно — провери)', value: '40+' },
  stat2_label: { label: 'Число 2: надпис', value: 'уъркшопа' },
  stat3_value: { label: 'Число 3', value: '100%' },
  stat3_label: { label: 'Число 3: надпис', value: 'еко продукти' },

  services_kicker: { label: 'Услуги: надпис', value: 'Услуги' },
  services_title: { label: 'Услуги: заглавие', value: 'Как мога да ти помогна.' },
  services_sub: { label: 'Услуги: подзаглавие', value: 'Избери формата, който ти пасва — на живо, онлайн или лично.' },

  prices_kicker: { label: 'Цени: надпис', value: 'Ценова листа' },
  prices_title: { label: 'Цени: заглавие', value: 'Ясни цени.' },
  prices_sub: { label: 'Цени: подзаглавие', value: 'Без скрити такси. Плащане при получаване или на място.' },

  mvv_kicker: { label: 'Ценности: надпис', value: 'В какво вярвам' },
  mvv_title: { label: 'Ценности: заглавие', value: 'Мисия. Визия. Ценности.' },
  mvv_sub: { label: 'Ценности: подзаглавие', value: 'Принципите, на които стъпва всичко в Just Clean.' },
  mission: { label: 'Мисия', value: 'Да покажа на всеки дом, че истинската чистота е безопасна за хората, за децата и за природата.' },
  vision: { label: 'Визия', value: 'България, в която екологичното почистване е нормата, а не изключението.' },
  values: { label: 'Ценности (разделени със запетая)', value: 'Здраве, Честност, Устойчивост, Простота, Общност' },

  shop_kicker: { label: 'Магазин: надпис', value: 'Онлайн магазин' },
  shop_title: { label: 'Магазин: заглавие', value: 'Подбрани еко продукти.' },
  shop_sub: { label: 'Магазин: подзаглавие', value: 'Продукти на Tierra Verde, които използвам и препоръчвам.' },
  cod_bold: { label: 'Лента плащане: удебелен текст', value: 'Без онлайн плащане' },
  cod_text: { label: 'Лента плащане: текст', value: '— поръчваш сега, плащаш при получаване.' },

  cta_title: { label: 'Финален призив: заглавие', value: 'Осмели се да почистиш.' },
  cta_lead: { label: 'Финален призив: текст', value: 'Започни с една консултация — ще видим заедно от какво има нужда домът ти.' },
  cta_btn: { label: 'Финален призив: бутон', value: 'Запази консултация' },

  footer_links: { label: 'Футър: връзки и контакт', value: 'Facebook · Instagram' },

  page_obucheniya: { label: 'Страница „Обучения“: описание', value: '' },
  page_uorkshopi: { label: 'Страница „Уъркшопи“: описание', value: '' },
  page_sabitiya: { label: 'Страница „Онлайн събития“: описание', value: '' },
  page_konsultacii: { label: 'Страница „Онлайн консултации“: описание', value: '' },
} as const;

export type ContentKey = keyof typeof CONTENT_DEFAULTS;
export type Content = Record<ContentKey, string>;

export const getContent = cache(async (): Promise<Content> => {
  const out = Object.fromEntries(Object.entries(CONTENT_DEFAULTS).map(([k, v]) => [k, v.value])) as Content;
  const { data } = await createAnonClient().from('content').select('key, value');
  for (const row of data ?? []) if (row.key in out) out[row.key as ContentKey] = row.value;
  return out;
});
