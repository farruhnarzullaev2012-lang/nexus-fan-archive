# NEXUS

Неофициальный некоммерческий фан-архив по Marvel: 3D-путешествие в браузере.
Не связан с Marvel и Disney. Вся графика и звук созданы кодом этого проекта; персонажи, костюмы и предметы не изображаются.

Сайт: https://farruhnarzullaev2012-lang.github.io/nexus-fan-archive/

## Запуск

Нужен Node.js 22 или новее.

    npm install
    npm run dev        # разработка
    npm run build      # проверка типов и сборка в dist/
    npm run preview    # готовая сборка: http://127.0.0.1:4173

Открывать `dist/index.html` двойным кликом нельзя: модули работают только через сервер.

## Публикация

Загрузите содержимое `dist/` на любой статический хостинг (Netlify, Cloudflare Pages, GitHub Pages).
Сайт рассчитан на корень домена. Для подпапки соберите так: `npx vite build --base=/имя-папки/`
и поправьте путь к `favicon.svg` в `index.html`.

## Проверки

    node tests/data.test.ts   # данные, связи, поиск
    node tests/e2e.ts         # функции, по готовой сборке, нужен Google Chrome
    node tests/perf.ts        # FPS по главам
    node tests/shots.ts       # снимки глав на трёх экранах

## Арты

`node tools/render-art.ts` заново рендерит 39 постеров (2160×3240) и 18 артов досье (3840×2160) в `public/art/`.
Превью грузятся сразу, 4K только при открытии. Можно перерисовать часть: `node tools/render-art.ts film-thor`.

## Структура

- `src/core` — рендерер, камера, качество графики, состояние
- `src/scenes` — ядро, таймлайн, скульптуры, порталы, пропуск
- `src/experience` — связь прокрутки с миром, команды терминала
- `src/data` — досье, фильмы, артефакты, переводы, поиск
- `src/components`, `src/styles`, `src/shaders`, `src/audio`

## Полезное

- `?flat` в адресе открывает версию без 3D.
- Команды терминала: `help`, `diagnostic`, `activate protocol`, `infinite`.
- Настройки, отметки и имя хранятся только в localStorage браузера.

Шрифты: Sofia Sans Extra Condensed, Golos Text, IBM Plex Mono (SIL OFL 1.1).
