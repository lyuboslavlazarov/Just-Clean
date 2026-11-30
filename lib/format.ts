export const euro = (n: number | string) => '€' + Number(n).toFixed(2);

export const dateBg = (d: string | Date, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  new Date(d).toLocaleDateString('bg-BG', { timeZone: 'Europe/Sofia', ...opts });

export const dateTimeBg = (d: string | Date) =>
  new Date(d).toLocaleString('bg-BG', { timeZone: 'Europe/Sofia', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export const ORDER_STATUS: Record<string, string> = {
  new: 'Нова', confirmed: 'Потвърдена', sent: 'Изпратена', ready: 'Готова за вземане', done: 'Получена', cancelled: 'Отказана',
};
export const FULFILLMENT: Record<string, string> = { delivery: 'Доставка до адрес', pickup: 'Вземане от място' };
export const EVENT_KIND: Record<string, string> = { training: 'Обучение', workshop: 'Уъркшоп', online: 'Онлайн събитие' };
export const CONSULT_STATUS: Record<string, string> = { new: 'Нова', confirmed: 'Потвърдена', declined: 'Отказана' };

/** Днешната дата в България като YYYY-MM-DD */
export const todaySofia = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Sofia' });

/** Превежда грешки от базата и входа на разбираем български. */
export function bgError(msg?: string | null): string {
  const m = (msg || '').toLowerCase();
  if (m.includes('invalid login credentials')) return 'Грешен имейл или парола.';
  if (m.includes('already registered') || m.includes('already exists')) return 'Вече има профил с този имейл.';
  if (m.includes('password should be') || m.includes('weak password')) return 'Паролата трябва да е поне 8 знака.';
  if (m.includes('email not confirmed')) return 'Потвърди имейла си, преди да влезеш.';
  if (m.includes('rate limit')) return 'Твърде много опити. Опитай след малко.';
  if (m.includes('address required')) return 'Попълни адрес за доставка.';
  if (m.includes('name and phone')) return 'Попълни име и телефон.';
  if (m.includes('empty cart')) return 'Количката е празна.';
  if (m.includes('product unavailable')) return 'Някой продукт вече не се предлага. Провери количката.';
  if (m.includes('bad quantity')) return 'Невалидно количество.';
  if (m.includes('row-level security') || m.includes('permission denied') || m.includes('forbidden')) return 'Нямаш права за това.';
  if (m.includes('duplicate key')) return 'Вече е записано.';
  return 'Нещо се обърка. Опитай пак.';
}
