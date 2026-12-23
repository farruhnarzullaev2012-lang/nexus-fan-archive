import type { Artifact } from './types';

const MCU = { en: 'MCU films', ru: 'Фильмы MCU' };

/** Facts are about the fiction; the 3D exhibits are original abstract studies. */
export const artifacts: Artifact[] = [
  {
    id: 'arc-reactor', name: { en: 'Arc Reactor', ru: 'Дуговой реактор' }, source: MCU,
    text: {
      en: 'A compact power source. Tony Stark builds the first miniature version in captivity, and it keeps shrapnel away from his heart.',
      ru: 'Компактный источник энергии. Первую миниатюрную версию Тони Старк собирает в плену, и она не даёт осколкам дойти до сердца.',
    },
    palette: ['#2b3a42', '#8fe8d2'], form: 'orbits', keywords: 'stark iron man energy старк',
  },
  {
    id: 'infinity-stones', name: { en: 'Infinity Stones', ru: 'Камни Бесконечности' }, source: MCU,
    text: {
      en: 'Six stones, each tied to one aspect of existence: Space, Mind, Reality, Power, Time and Soul.',
      ru: 'Шесть камней, каждый связан с одной стороной бытия: Пространство, Разум, Реальность, Сила, Время и Душа.',
    },
    palette: ['#3a2f4d', '#ffb870'], form: 'swarm', keywords: 'thanos танос',
  },
  {
    id: 'mjolnir', name: { en: 'Mjolnir', ru: 'Мьёльнир' }, source: MCU,
    text: {
      en: 'Thor\'s hammer. Odin\'s enchantment lets only someone worthy lift it.',
      ru: 'Молот Тора. По заклятию Одина поднять его может только достойный.',
    },
    palette: ['#4a5560', '#d7f06a'], form: 'monolith', keywords: 'thor hammer тор молот',
  },
  {
    id: 'vibranium', name: { en: 'Vibranium', ru: 'Вибраниум' }, source: MCU,
    text: {
      en: 'A rare metal that absorbs vibration and kinetic energy. The largest known deposit lies in Wakanda.',
      ru: 'Редкий металл, поглощающий вибрацию и кинетическую энергию. Крупнейшее известное месторождение находится в Ваканде.',
    },
    palette: ['#23262e', '#c07bff'], form: 'strata', keywords: 'wakanda black panther ваканда',
  },
  {
    id: 'tesseract', name: { en: 'Tesseract', ru: 'Тессеракт' }, source: MCU,
    text: {
      en: 'The vessel of the Space Stone. It can open passages between distant points.',
      ru: 'Вместилище Камня Пространства. Способен открывать проходы между далёкими точками.',
    },
    palette: ['#1d3350', '#6fb7ff'], form: 'lattice', keywords: 'space stone loki локи',
  },
  {
    id: 'eye-of-agamotto', name: { en: 'Eye of Agamotto', ru: 'Глаз Агамотто' }, source: MCU,
    text: {
      en: 'A relic of the Masters of the Mystic Arts. In the films it holds the Time Stone.',
      ru: 'Реликвия Мастеров мистических искусств. В фильмах хранит Камень Времени.',
    },
    palette: ['#4b3a22', '#7dffa8'], form: 'bloom', keywords: 'doctor strange time стрэндж время',
  },
  {
    id: 'shield', name: { en: "Captain America's Shield", ru: 'Щит Капитана Америка' }, source: MCU,
    text: {
      en: 'A vibranium shield made by Howard Stark. Steve Rogers later passes it to Sam Wilson.',
      ru: 'Щит из вибраниума, созданный Говардом Старком. Позже Стив Роджерс передаёт его Сэму Уилсону.',
    },
    palette: ['#3b4f63', '#f2ead8'], form: 'dunes', keywords: 'steve rogers sam wilson роджерс',
  },
  {
    id: 'web-shooters', name: { en: 'Web Shooters', ru: 'Веб-шутеры' }, source: MCU,
    text: {
      en: 'Wrist devices designed by Peter Parker. They fire a strong synthetic fluid that he mixes himself.',
      ru: 'Наручные устройства Питера Паркера. Выпускают прочный синтетический состав, который он делает сам.',
    },
    palette: ['#5a3038', '#ff9d8a'], form: 'coil', keywords: 'spider-man peter parker паук паркер',
  },
  {
    id: 'quantum-tech', name: { en: 'Quantum Technology', ru: 'Квантовые технологии' }, source: MCU,
    text: {
      en: 'Research into the Quantum Realm, begun by Hank Pym and Janet van Dyne. The Avengers later use it to travel through time.',
      ru: 'Исследования квантового мира, начатые Хэнком Пимом и Джанет ван Дайн. Позже Мстители применяют их для путешествий во времени.',
    },
    palette: ['#2a2350', '#ff7fd0'], form: 'helix', keywords: 'ant-man time travel человек-муравей',
  },
];
