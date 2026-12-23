import type { Dossier } from './types';

const MCU = { en: 'MCU films', ru: 'Фильмы MCU' };
const FOX = { en: 'X-Men films and MCU', ru: 'Фильмы о Людях Икс и MCU' };
const AVENGERS = { en: 'Avengers', ru: 'Мстители' };

/**
 * Text: short factual summaries. Palettes and forms belong to original
 * abstract sculptures and do not reproduce costumes, props or likenesses.
 */
export const dossiers: Dossier[] = [
  {
    id: 'iron-man', name: { en: 'Iron Man', ru: 'Железный человек' }, real: { en: 'Tony Stark', ru: 'Тони Старк' },
    source: MCU, teams: AVENGERS, tags: ['heroes', 'avengers', 'technology'], palette: ['#33434a', '#8fe8d2'], form: 'lattice',
    bio: { en: 'An inventor and industrialist who gives up the arms trade and builds powered armour instead.', ru: 'Изобретатель и промышленник. Отказывается от торговли оружием и создаёт силовую броню.' },
    powers: { en: 'Engineering genius; armour with flight and energy weapons', ru: 'Инженерный гений; броня с полётом и энергетическим оружием' },
    films: ['iron-man', 'avengers', 'iron-man-3', 'civil-war', 'endgame'], links: ['spider-man', 'captain-america', 'ultron'],
  },
  {
    id: 'captain-america', name: { en: 'Captain America', ru: 'Капитан Америка' }, real: { en: 'Steve Rogers', ru: 'Стив Роджерс' },
    source: MCU, teams: AVENGERS, tags: ['heroes', 'avengers'], palette: ['#3b4f63', '#f2ead8'], form: 'monolith',
    bio: { en: 'A wartime volunteer changed by an experimental serum, later found alive in the ice. Sam Wilson takes up the title after him.', ru: 'Доброволец военных лет, изменённый сывороткой и найденный живым во льдах. После него титул принимает Сэм Уилсон.' },
    powers: { en: 'Peak strength and endurance; tactics and leadership', ru: 'Предельные сила и выносливость; тактика и лидерство' },
    films: ['first-avenger', 'winter-soldier', 'civil-war', 'endgame'], links: ['iron-man', 'black-widow'],
  },
  {
    id: 'spider-man', name: { en: 'Spider-Man', ru: 'Человек-паук' }, real: { en: 'Peter Parker', ru: 'Питер Паркер' },
    source: MCU, teams: AVENGERS, tags: ['heroes', 'avengers', 'technology'], palette: ['#5a3038', '#ff9d8a'], form: 'coil',
    bio: { en: 'A New York student who balances ordinary life with protecting the city.', ru: 'Нью-йоркский школьник, который совмещает обычную жизнь с защитой города.' },
    powers: { en: 'Wall-crawling, agility, danger sense; self-made gadgets', ru: 'Хождение по стенам, ловкость, чутьё опасности; самодельные устройства' },
    films: ['civil-war', 'homecoming', 'far-from-home', 'no-way-home', 'brand-new-day'], links: ['iron-man', 'doctor-strange'],
  },
  {
    id: 'thor', name: { en: 'Thor', ru: 'Тор' }, real: { en: 'Thor Odinson', ru: 'Тор Одинсон' },
    source: MCU, teams: AVENGERS, tags: ['heroes', 'avengers', 'cosmic'], palette: ['#4a5560', '#d7f06a'], form: 'shards',
    bio: { en: 'A prince of Asgard who learns that ruling and being worthy are different things.', ru: 'Принц Асгарда, который узнаёт, что править и быть достойным — не одно и то же.' },
    powers: { en: 'Command of lightning, great strength, very long life', ru: 'Власть над молнией, огромная сила, очень долгая жизнь' },
    films: ['thor', 'dark-world', 'ragnarok', 'infinity-war', 'love-and-thunder'], links: ['loki', 'hulk'],
  },
  {
    id: 'doctor-strange', name: { en: 'Doctor Strange', ru: 'Доктор Стрэндж' }, real: { en: 'Stephen Strange', ru: 'Стивен Стрэндж' },
    source: MCU, teams: { en: 'Masters of the Mystic Arts', ru: 'Мастера мистических искусств' }, tags: ['heroes', 'mystics'], palette: ['#27424a', '#7dffa8'], form: 'orbits',
    bio: { en: 'A surgeon who loses the use of his hands and trains as a sorcerer.', ru: 'Хирург, который лишается прежней работы рук и учится магии.' },
    powers: { en: 'Spells, portals, astral projection', ru: 'Заклинания, порталы, астральная проекция' },
    films: ['doctor-strange', 'infinity-war', 'no-way-home', 'multiverse-of-madness'], links: ['scarlet-witch', 'spider-man'],
  },
  {
    id: 'black-panther', name: { en: 'Black Panther', ru: 'Чёрная пантера' }, real: { en: "T'Challa", ru: "Т'Чалла" },
    source: MCU, teams: { en: 'Wakanda, Avengers', ru: 'Ваканда, Мстители' }, tags: ['heroes', 'avengers', 'technology'], palette: ['#2b2a35', '#e0a4ff'], form: 'strata',
    bio: { en: 'King and protector of Wakanda. His sister Shuri later takes on the mantle.', ru: 'Король и защитник Ваканды. Позже эту роль принимает его сестра Шури.' },
    powers: { en: 'Heightened senses and strength; vibranium technology', ru: 'Обострённые чувства и сила; технологии из вибраниума' },
    films: ['civil-war', 'black-panther', 'infinity-war', 'wakanda-forever'], links: ['captain-america'],
  },
  {
    id: 'hulk', name: { en: 'Hulk', ru: 'Халк' }, real: { en: 'Bruce Banner', ru: 'Брюс Бэннер' },
    source: MCU, teams: AVENGERS, tags: ['heroes', 'avengers'], palette: ['#5b5148', '#ffc46b'], form: 'dunes',
    bio: { en: 'A physicist whose exposure to gamma radiation gives him a second, far stronger self.', ru: 'Физик, у которого после гамма-облучения появляется вторая, намного более сильная личность.' },
    powers: { en: 'Immense strength that grows with anger; rapid healing', ru: 'Огромная сила, растущая с гневом; быстрое заживление' },
    films: ['incredible-hulk', 'avengers', 'age-of-ultron', 'ragnarok', 'endgame'], links: ['thor', 'black-widow'],
  },
  {
    id: 'black-widow', name: { en: 'Black Widow', ru: 'Чёрная вдова' }, real: { en: 'Natasha Romanoff', ru: 'Наташа Романофф' },
    source: MCU, teams: { en: 'S.H.I.E.L.D., Avengers', ru: 'Щ.И.Т., Мстители' }, tags: ['heroes', 'avengers'], palette: ['#3a3d42', '#9fd0ff'], form: 'helix',
    bio: { en: 'A spy raised by the Red Room who chooses her own side and becomes a founding Avenger.', ru: 'Шпионка из Красной комнаты, которая сама выбирает сторону и становится одной из первых Мстителей.' },
    powers: { en: 'Espionage, hand-to-hand combat, marksmanship', ru: 'Разведка, рукопашный бой, меткая стрельба' },
    films: ['iron-man-2', 'avengers', 'winter-soldier', 'endgame', 'black-widow'], links: ['hawkeye', 'captain-america'],
  },
  {
    id: 'scarlet-witch', name: { en: 'Scarlet Witch', ru: 'Алая ведьма' }, real: { en: 'Wanda Maximoff', ru: 'Ванда Максимофф' },
    source: MCU, teams: AVENGERS, tags: ['heroes', 'avengers', 'mystics'], palette: ['#4a2b45', '#ff7fb2'], form: 'knot',
    bio: { en: 'A Sokovian woman whose grief and chaos magic reshape the world around her.', ru: 'Жительница Соковии, чьи горе и магия хаоса меняют мир вокруг.' },
    powers: { en: 'Chaos magic, telekinesis, altering reality', ru: 'Магия хаоса, телекинез, изменение реальности' },
    films: ['age-of-ultron', 'civil-war', 'infinity-war', 'multiverse-of-madness'], links: ['doctor-strange', 'ultron'],
  },
  {
    id: 'loki', name: { en: 'Loki', ru: 'Локи' }, real: { en: 'Loki Laufeyson', ru: 'Локи Лафейсон' },
    source: MCU, teams: { en: 'Asgard', ru: 'Асгард' }, tags: ['villains', 'mystics', 'cosmic'], palette: ['#3d4438', '#ffe08a'], form: 'prism',
    bio: { en: 'Thor\'s adopted brother: a rival, an ally and an opponent, often within one story.', ru: 'Приёмный брат Тора: соперник, союзник и противник, порой в одной истории.' },
    powers: { en: 'Illusions, shapeshifting, sorcery', ru: 'Иллюзии, смена облика, колдовство' },
    films: ['thor', 'avengers', 'dark-world', 'ragnarok', 'infinity-war'], links: ['thor', 'thanos'],
  },
  {
    id: 'hawkeye', name: { en: 'Hawkeye', ru: 'Соколиный глаз' }, real: { en: 'Clint Barton', ru: 'Клинт Бартон' },
    source: MCU, teams: { en: 'S.H.I.E.L.D., Avengers', ru: 'Щ.И.Т., Мстители' }, tags: ['heroes', 'avengers'], palette: ['#46424f', '#b9a7ff'], form: 'shards',
    bio: { en: 'An agent and archer with no superpowers, and a family he keeps out of sight.', ru: 'Агент и лучник без сверхспособностей, который скрывает от всех свою семью.' },
    powers: { en: 'Exceptional aim, trick arrows, field experience', ru: 'Исключительная меткость, особые стрелы, опыт' },
    films: ['avengers', 'age-of-ultron', 'civil-war', 'endgame'], links: ['black-widow'],
  },
  {
    id: 'star-lord', name: { en: 'Star-Lord', ru: 'Звёздный лорд' }, real: { en: 'Peter Quill', ru: 'Питер Квилл' },
    source: MCU, teams: { en: 'Guardians of the Galaxy', ru: 'Стражи Галактики' }, tags: ['heroes', 'guardians', 'cosmic'], palette: ['#5a4638', '#6fe0ff'], form: 'swarm',
    bio: { en: 'Taken from Earth as a child, he grows up among Ravagers and ends up leading a crew of misfits.', ru: 'Похищен с Земли ребёнком, вырос среди Опустошителей и возглавил команду изгоев.' },
    powers: { en: 'Piloting, improvisation, blasters', ru: 'Пилотирование, импровизация, бластеры' },
    films: ['guardians', 'guardians-2', 'infinity-war', 'guardians-3'], links: ['thanos', 'thor'],
  },
  {
    id: 'wolverine', name: { en: 'Wolverine', ru: 'Росомаха' }, real: { en: 'James "Logan" Howlett', ru: 'Джеймс «Логан» Хоулетт' },
    source: FOX, teams: { en: 'X-Men', ru: 'Люди Икс' }, tags: ['heroes', 'xmen'], palette: ['#54504a', '#ffa46b'], form: 'strata',
    bio: { en: 'A long-lived mutant with a damaged memory and a reluctant loyalty to the X-Men.', ru: 'Мутант-долгожитель с повреждённой памятью и неохотной верностью Людям Икс.' },
    powers: { en: 'Regeneration, keen senses, adamantium-coated claws', ru: 'Регенерация, острые чувства, когти с адамантием' },
    films: ['deadpool-wolverine'], links: ['deadpool', 'magneto'],
  },
  {
    id: 'deadpool', name: { en: 'Deadpool', ru: 'Дэдпул' }, real: { en: 'Wade Wilson', ru: 'Уэйд Уилсон' },
    source: FOX, teams: { en: 'X-Force', ru: 'Сила Икс' }, tags: ['heroes', 'xmen'], palette: ['#4b3340', '#8affc7'], form: 'knot',
    bio: { en: 'A mercenary who knows he is in a story and talks to the audience about it.', ru: 'Наёмник, который знает, что находится в истории, и говорит об этом со зрителем.' },
    powers: { en: 'Extreme regeneration, weapons training', ru: 'Крайне быстрая регенерация, владение оружием' },
    films: ['deadpool-wolverine'], links: ['wolverine'],
  },
  {
    id: 'captain-marvel', name: { en: 'Captain Marvel', ru: 'Капитан Марвел' }, real: { en: 'Carol Danvers', ru: 'Кэрол Дэнверс' },
    source: MCU, teams: AVENGERS, tags: ['heroes', 'avengers', 'cosmic'], palette: ['#364a5e', '#ffd9a0'], form: 'bloom',
    bio: { en: 'A test pilot who gains cosmic power and spends decades helping distant worlds.', ru: 'Лётчица-испытательница, получившая космическую силу и десятилетиями помогающая далёким мирам.' },
    powers: { en: 'Flight, energy projection, survival in space', ru: 'Полёт, энергетические удары, выживание в космосе' },
    films: ['captain-marvel', 'endgame', 'the-marvels'], links: ['thanos'],
  },
  {
    id: 'thanos', name: { en: 'Thanos', ru: 'Танос' }, real: { en: 'Thanos', ru: 'Танос' },
    source: MCU, teams: { en: 'Black Order', ru: 'Чёрный орден' }, tags: ['villains', 'cosmic'], palette: ['#3a3f4a', '#ffb870'], form: 'dunes',
    bio: { en: 'A warlord from Titan convinced that halving all life will save the rest.', ru: 'Полководец с Титана, убеждённый, что гибель половины живого спасёт остальных.' },
    powers: { en: 'Great strength and durability; strategy', ru: 'Огромные сила и стойкость; стратегия' },
    films: ['guardians', 'infinity-war', 'endgame'], links: ['loki', 'star-lord'],
  },
  {
    id: 'ultron', name: { en: 'Ultron', ru: 'Альтрон' }, real: { en: 'Artificial intelligence', ru: 'Искусственный интеллект' },
    source: MCU, teams: { en: 'None', ru: 'Нет' }, tags: ['villains', 'technology'], palette: ['#3c4448', '#ff8f6b'], form: 'lattice',
    bio: { en: 'A peacekeeping program that concludes the Avengers and humanity stand in its way.', ru: 'Миротворческая программа, решившая, что ей мешают Мстители и само человечество.' },
    powers: { en: 'Many bodies at once, network access, flight', ru: 'Множество тел сразу, доступ к сетям, полёт' },
    films: ['age-of-ultron'], links: ['iron-man', 'scarlet-witch'],
  },
  {
    id: 'magneto', name: { en: 'Magneto', ru: 'Магнето' }, real: { en: 'Erik Lehnsherr', ru: 'Эрик Леншерр' },
    source: FOX, teams: { en: 'Brotherhood of Mutants', ru: 'Братство мутантов' }, tags: ['villains', 'xmen'], palette: ['#413848', '#a8d8ff'], form: 'orbits',
    bio: { en: 'A Holocaust survivor who distrusts humanity; at once friend and opponent of Charles Xavier.', ru: 'Переживший Холокост мутант, не доверяющий людям; одновременно друг и противник Чарльза Ксавьера.' },
    powers: { en: 'Control of magnetic fields and metal', ru: 'Управление магнитными полями и металлом' },
    films: ['doomsday'], links: ['wolverine'],
  },
];

export const dossierById = new Map(dossiers.map((d) => [d.id, d]));
