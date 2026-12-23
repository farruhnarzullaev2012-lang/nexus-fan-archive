import type { L10n } from './types';
import { store } from '../core/StateManager';

const T = {
  skip: { en: 'Skip to content', ru: 'К содержанию' },
  skipIntro: { en: 'Skip intro', ru: 'Пропустить' },
  loading: { en: 'Initializing Nexus', ru: 'Запуск Nexus' },
  home: { en: 'Home', ru: 'Начало' }, heroes: { en: 'Heroes', ru: 'Герои' }, artifacts: { en: 'Artifacts', ru: 'Артефакты' },
  timeline: { en: 'Timeline', ru: 'Хронология' }, multiverse: { en: 'Multiverse', ru: 'Мультивселенная' },
  terminal: { en: 'Terminal', ru: 'Терминал' }, pass: { en: 'Pass', ru: 'Пропуск' },
  search: { en: 'Search', ru: 'Поиск' }, settings: { en: 'Settings', ru: 'Настройки' }, menu: { en: 'Menu', ru: 'Меню' }, close: { en: 'Close', ru: 'Закрыть' },
  soundOn: { en: 'Sound on', ru: 'Звук включён' }, soundOff: { en: 'Sound off', ru: 'Звук выключен' },
  h1a: { en: 'Every universe.', ru: 'Все вселенные.' }, h1b: { en: 'Every possibility.', ru: 'Все возможности.' },
  lead: { en: 'An interactive journey through heroes, timelines and infinite realities.', ru: 'Интерактивное путешествие сквозь героев, линии времени и бесконечные реальности.' },
  enter: { en: 'Enter the multiverse', ru: 'Войти в мультивселенную' }, explore: { en: 'Explore the archive', ru: 'Открыть архив' },
  hintDrag: { en: 'Drag to rotate, click to open', ru: 'Тяните, чтобы вращать. Нажмите, чтобы раскрыть' },
  hintTouch: { en: 'Swipe sideways to rotate, tap to open', ru: 'Ведите вбок, чтобы вращать. Коснитесь, чтобы раскрыть' },
  heroesTitle: { en: 'Legends across realities', ru: 'Легенды разных реальностей' },
  openDossier: { en: 'Open dossier', ru: 'Открыть досье' }, prev: { en: 'Previous', ru: 'Назад' }, next: { en: 'Next', ru: 'Дальше' },
  source: { en: 'Source', ru: 'Источник' }, team: { en: 'Team', ru: 'Команда' }, powers: { en: 'Abilities', ru: 'Способности' },
  films: { en: 'Key films', ru: 'Основные фильмы' }, links: { en: 'Connected dossiers', ru: 'Связанные досье' },
  favourite: { en: 'Choose as favourite', ru: 'Выбрать любимым' }, favourited: { en: 'Your favourite', ru: 'Ваш любимый герой' },
  sculptureNote: { en: 'The sculpture is an original abstract study, not a likeness.', ru: 'Скульптура — оригинальная абстракция, а не изображение персонажа.' },
  vaultTitle: { en: 'Vault of artifacts', ru: 'Хранилище артефактов' },
  inspect: { en: 'Inspect', ru: 'Осмотреть' }, rotate: { en: 'Auto-rotate', ru: 'Автовращение' }, reset: { en: 'Reset view', ru: 'Сбросить вид' },
  release: { en: 'Release order', ru: 'По выходу' }, story: { en: 'Story chronology', ru: 'По сюжету' },
  storyNote: { en: 'Story order is approximate: some films overlap.', ru: 'Порядок событий приблизительный: часть фильмов пересекается.' },
  phase: { en: 'Phase', ru: 'Фаза' }, minutes: { en: 'min', ru: 'мин' },
  watched: { en: 'Watched', ru: 'Просмотрено' }, markWatched: { en: 'Mark as watched', ru: 'Отметить просмотренным' },
  watchlist: { en: 'My watchlist', ru: 'Мой список' }, all: { en: 'All', ru: 'Все' }, unseen: { en: 'Not watched', ru: 'Не просмотрено' },
  resetProgress: { en: 'Reset progress', ru: 'Сбросить прогресс' }, resetSure: { en: 'Press again to erase every mark', ru: 'Нажмите ещё раз, чтобы стереть все отметки' },
  emptyList: { en: 'No films here yet.', ru: 'Здесь пока нет фильмов.' },
  art: { en: 'Open 4K art', ru: 'Открыть арт в 4K' }, saveArt: { en: 'Download 4K', ru: 'Скачать 4K' }, trailer: { en: 'Find trailer on YouTube', ru: 'Трейлер на YouTube' }, artNote: { en: 'Original abstract art made for this archive, not an official poster.', ru: 'Оригинальный абстрактный арт для этого архива, не официальный постер.' },
  bulk: { en: 'My pictures', ru: 'Мои картинки' }, bulkFolder: { en: 'Load a folder', ru: 'Загрузить папку' }, bulkFiles: { en: 'Choose files', ru: 'Выбрать файлы' }, bulkNote: { en: 'Name files after films and heroes. They stay in this browser.', ru: 'Назовите файлы по фильмам и героям. Они останутся в этом браузере.' }, bulkBusy: { en: 'Adding pictures…', ru: 'Добавляю картинки…' }, bulkDone: { en: 'Pictures added:', ru: 'Добавлено картинок:' }, bulkMissed: { en: 'Not recognised:', ru: 'Не распознано:' },
  own: { en: 'Use my picture', ru: 'Своя картинка' }, ownRemove: { en: 'Remove my picture', ru: 'Убрать мою картинку' }, ownNote: { en: 'Your picture. Only this browser can see it.', ru: 'Ваша картинка. Её видно только в этом браузере.' }, ownFail: { en: 'Could not save it. Use JPG, PNG, WebP or AVIF up to 40 MB.', ru: 'Не удалось сохранить. Нужен JPG, PNG, WebP или AVIF до 40 МБ.' },
  spoilers: { en: 'Show spoilers', ru: 'Показывать спойлеры' },
  multiTitle: { en: 'Four doors out of one universe', ru: 'Четыре выхода из одной вселенной' },
  multiLead: { en: 'Choose a portal. Each leads to an original world built for this archive.', ru: 'Выберите портал. За каждым — оригинальный мир, созданный для этого архива.' },
  back: { en: 'Return to Nexus', ru: 'Вернуться в Nexus' },
  termTitle: { en: 'Ask Vesper', ru: 'Спросите Vesper' },
  termNote: { en: 'Vesper is a local command processor, not an AI. Nothing you type leaves this page.', ru: 'Vesper — локальный обработчик команд, а не ИИ. Введённый текст не покидает страницу.' },
  termPlaceholder: { en: 'Try: show me Thor', ru: 'Например: покажи Тора' }, send: { en: 'Run', ru: 'Выполнить' },
  voice: { en: 'Voice input', ru: 'Голосовой ввод' }, speak: { en: 'Read replies aloud', ru: 'Озвучивать ответы' },
  voiceNote: { en: 'Your browser may send the recording to its own speech service.', ru: 'Браузер может отправить запись в свой сервис распознавания речи.' },
  finalTitle: { en: 'The story never ends.', ru: 'История не кончается.' },
  finalLead: { en: 'Every choice opens a new reality.', ru: 'Каждый выбор открывает новую реальность.' },
  create: { en: 'Create my Nexus pass', ru: 'Создать мой пропуск' }, again: { en: 'Explore again', ru: 'Пройти ещё раз' },
  share: { en: 'Share the site', ru: 'Поделиться сайтом' }, copied: { en: 'Link copied', ru: 'Ссылка скопирована' }, copyFail: { en: 'Copy the address from the browser bar', ru: 'Скопируйте адрес из строки браузера' },
  passName: { en: 'Name on the pass', ru: 'Имя на пропуске' }, favHero: { en: 'Favourite hero', ru: 'Любимый герой' }, universe: { en: 'Universe', ru: 'Вселенная' },
  none: { en: 'Not chosen', ru: 'Не выбран' }, guest: { en: 'Explorer', ru: 'Исследователь' }, role: { en: 'Multiverse explorer', ru: 'Исследователь мультивселенной' },
  download: { en: 'Download PNG', ru: 'Скачать PNG' }, downloaded: { en: 'Pass saved', ru: 'Пропуск сохранён' }, passNote: { en: 'Unofficial fan project', ru: 'Неофициальный фан-проект' },
  localOnly: { en: 'The name stays in this browser.', ru: 'Имя хранится только в этом браузере.' },
  sound: { en: 'Sound', ru: 'Звук' }, motion: { en: 'Motion', ru: 'Анимация' }, graphics: { en: 'Graphics', ru: 'Графика' }, cursor: { en: 'Custom cursor', ru: 'Особый курсор' }, language: { en: 'Language', ru: 'Язык' }, theme: { en: 'Theme', ru: 'Тема' },
  on: { en: 'On', ru: 'Вкл' }, off: { en: 'Off', ru: 'Выкл' }, full: { en: 'Full', ru: 'Полная' }, reduced: { en: 'Reduced', ru: 'Меньше' },
  low: { en: 'Low', ru: 'Низкая' }, medium: { en: 'Medium', ru: 'Средняя' }, high: { en: 'High', ru: 'Высокая' }, auto: { en: 'Auto', ru: 'Авто' },
  demo: { en: 'Infinite mode', ru: 'Бесконечный режим' }, demoExit: { en: 'Press any key or click to leave', ru: 'Нажмите любую клавишу или кликните, чтобы выйти' },
  searchPlaceholder: { en: 'Hero, real name, team, film or artifact', ru: 'Герой, имя, команда, фильм или артефакт' }, noHits: { en: 'Nothing found. Try another name.', ru: 'Ничего не найдено. Попробуйте другое имя.' },
  variant: { en: 'Hidden variant found: this branch was never recorded.', ru: 'Найден скрытый вариант: эта ветвь нигде не записана.' },
  disclaimer: { en: 'Unofficial, non-commercial fan project. Not affiliated with or endorsed by Marvel or Disney. Names belong to their owners. All visuals and sound are original.', ru: 'Неофициальный некоммерческий фан-проект. Не связан с Marvel и Disney и не одобрен ими. Названия принадлежат правообладателям. Вся графика и звук оригинальные.' },
  flat: { en: '3D is unavailable in this browser, so you are seeing the simplified version.', ru: '3D в этом браузере недоступно, поэтому открыта упрощённая версия.' },
} satisfies Record<string, L10n>;

export type Key = keyof typeof T;
export const t = (key: Key): string => T[key][store.get().lang];
export const pick = (text: L10n): string => text[store.get().lang];

export const TAGS: Record<string, L10n> = {
  heroes: { en: 'Heroes', ru: 'Герои' }, villains: { en: 'Villains', ru: 'Злодеи' }, avengers: { en: 'Avengers', ru: 'Мстители' }, guardians: { en: 'Guardians', ru: 'Стражи' },
  xmen: { en: 'X-Men', ru: 'Люди Икс' }, mystics: { en: 'Mystics', ru: 'Мистики' }, cosmic: { en: 'Cosmic', ru: 'Космос' }, technology: { en: 'Technology', ru: 'Технологии' },
};
export const THEMES: Record<string, L10n> = {
  nexus: { en: 'Nexus', ru: 'Nexus' }, forge: { en: 'Forge', ru: 'Горн' }, prism: { en: 'Prism', ru: 'Призма' }, strata: { en: 'Strata', ru: 'Страта' }, aureole: { en: 'Aureole', ru: 'Ореол' },
};
export const WORLD_TEXT: Record<string, L10n> = {
  forge: { en: 'Machines that kept working after everyone left.', ru: 'Машины, которые работают и после того, как все ушли.' },
  prism: { en: 'A corridor where every frame bends the next one.', ru: 'Коридор, где каждая рама искривляет следующую.' },
  strata: { en: 'A city grown from mineral columns.', ru: 'Город, выросший из минеральных колонн.' },
  aureole: { en: 'A slow planet inside a wreath of light.', ru: 'Медленная планета в световом венце.' },
};
