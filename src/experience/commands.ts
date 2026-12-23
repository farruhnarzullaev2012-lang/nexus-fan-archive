import { store } from '../core/StateManager';
import { artifacts } from '../data/artifacts';
import { films } from '../data/films';
import { dossiers } from '../data/heroes';
import { normalise, search } from '../data/search';

export interface TerminalActions {
  go(chapter: string): void;
  dossier(id: string): void;
  artifact(id: string): void;
  film(id: string): void;
  team(tag: string): void;
  theme(id: string): void;
  watchlist(): void;
  protocol(): void;
  demo(): void;
  diagnostic(): void;
}

const say = (en: string, ru: string) => (store.get().lang === 'ru' ? ru : en);
const has = (q: string, ...parts: string[]) => parts.some((p) => q.includes(p));
const FILLER = /^(please |show me |show |find |open |tell me about |who is |what is |go to |the |покажи мне |покажи |найди |открой |расскажи про |расскажи о |кто такои |кто такая |что такое |перейди к )+/;

/** Matches typed text against known commands. There is no eval and no network. */
export function runCommand(input: string, act: TerminalActions): string {
  const q = normalise(input);
  if (!q) return say('Type a command first.', 'Сначала введите команду.');
  if (has(q, 'activate protocol', 'активируи протокол', 'активировать протокол')) { act.protocol(); return say('Protocol accepted. Watch the core of the terminal.', 'Протокол принят. Смотрите на ядро терминала.'); }
  if (has(q, 'diagnostic', 'диагностик')) { act.diagnostic(); return say('Diagnostics toggled.', 'Диагностика переключена.'); }
  if (has(q, 'infinite', 'бесконечн')) { act.demo(); return say('Infinite mode is on.', 'Бесконечный режим включён.'); }
  if (/^(help|помощь|команды|commands)/.test(q)) return say('Try: show Thor, open the Avengers archive, timeline, multiverse, my watchlist, prism mode, diagnostic.', 'Попробуйте: покажи Тора, архив Мстителей, хронология, мультивселенная, мой список, режим призма, диагностика.');
  if (has(q, 'watchlist', 'мои список', 'просмотренн')) { act.watchlist(); return say(`You have marked ${store.get().watched.length} of ${films.length} films.`, `Отмечено фильмов: ${store.get().watched.length} из ${films.length}.`); }
  for (const [id, words] of Object.entries({ forge: ['forge', 'горн'], prism: ['prism', 'призм'], strata: ['strata', 'страт'], aureole: ['aureole', 'cosmic mode', 'ореол', 'космическии режим'], nexus: ['nexus mode', 'режим nexus'] })) {
    if (has(q, ...words)) { act.theme(id); return say('Theme changed.', 'Тема изменена.'); }
  }
  if (has(q, 'archive', 'архив', 'team', 'команд')) {
    for (const [tag, words] of Object.entries({ avengers: ['avenger', 'мстител'], guardians: ['guardian', 'страж'], xmen: ['x men', 'xmen', 'люд'], villains: ['villain', 'злоде'] })) {
      if (has(q, ...words)) { act.team(tag); return say('Archive opened.', 'Архив открыт.'); }
    }
  }
  const places: [string, string[]][] = [['multiverse', ['multiverse', 'portal', 'мультивсел', 'портал']], ['films', ['timeline', 'chronology', 'хронолог', 'таимлаин']], ['vault', ['artifact', 'vault', 'артефакт', 'хранилищ']], ['heroes', ['heroes', 'gallery', 'герои', 'галере']], ['pass', ['pass', 'пропуск']], ['core', ['home', 'начало', 'домои']]];
  const rest = q.replace(FILLER, '').trim();
  // Russian case endings: "покажи Тора" should still find "Тор".
  const stem = rest.split(' ').map((w) => (/[а-я]/.test(w) && w.length > 3 ? w.slice(0, -1) : w)).join(' ');
  const exact = places.find(([, words]) => words.some((w) => rest === w || rest.startsWith(w)));
  if (exact) { act.go(exact[0]); return say('On our way.', 'Переходим.'); }
  const hit = search(rest)[0] ?? search(stem)[0];
  if (hit) {
    if (hit.kind === 'dossier') { act.dossier(hit.id); const d = dossiers.find((x) => x.id === hit.id)!; return d.bio[store.get().lang]; }
    if (hit.kind === 'artifact') { act.artifact(hit.id); return artifacts.find((x) => x.id === hit.id)!.text[store.get().lang]; }
    act.film(hit.id);
    return films.find((x) => x.id === hit.id)!.text[store.get().lang];
  }
  return say(`I do not know "${input.slice(0, 40)}". Type help to see the commands.`, `Не знаю команду «${input.slice(0, 40)}». Введите «помощь», чтобы увидеть список.`);
}
