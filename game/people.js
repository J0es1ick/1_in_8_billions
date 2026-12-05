// Localised pools for fictional characters. The seed keeps the same face across scenes.
const pools = [
  [
    "IND BGD NPL LKA BTN",
    "Арав Дев Рохан Арджун Нил",
    "Аша Мира Аника Дия Ниша",
    "Сен Рай Дас Рой Шах",
  ],
  [
    "PAK AFG IRN TJK",
    "Амир Омар Ильяс Фарид",
    "Марьям Лейла Алия Сара",
    "Хан Мир Заиди Саид",
  ],
  [
    "CHN HKG MAC TWN SGP",
    "Вэй Хао Цзюнь Лэй",
    "Мэй Линь Янь Сю",
    "Чэнь Ли Ван Линь Чжао",
  ],
  ["JPN", "Рэн Юто Хару Сора", "Юи Аки Хана Мио", "Сато Ито Мори Аоки"],
  ["KOR PRK", "Минджун Джихо Хёну", "Соён Юна Хаын", "Ким Пак Ли Чхве"],
  [
    "IDN MYS BRN",
    "Ади Бима Арья Ризки",
    "Аю Деви Сари Интан",
    "Виджая Сапутра Утама Путра",
  ],
  [
    "THA VNM KHM LAO MMR MNG",
    "Минь Ан Нам Винь",
    "Линь Май Хань Лан",
    "Чан Нгуен Ле Фам",
  ],
  [
    "PHL",
    "Паоло Марко Хосе Ноэль",
    "Мария Ана Исабель Лиа",
    "Сантос Рейес Крус Мендоса",
  ],
  [
    "RUS BLR UKR KAZ KGZ UZB",
    "Саша Антон Иван Лев",
    "Алина Нина Вера Полина",
    "Коваль Юрко Мельник Ким",
  ],
  [
    "NGA GHA BEN TGO",
    "Кофи Дайо Чиди Кваме",
    "Ама Ада Зури Аби",
    "Менса Окоро Адебайо Балу",
  ],
  [
    "ETH ERI SOM DJI",
    "Абди Давит Теводрос",
    "Сара Селам Хана",
    "Тесфай Али Хасан",
  ],
  [
    "KEN TZA UGA RWA BDI COD COG ZMB ZWE MWI MOZ AGO ZAF BWA NAM",
    "Иману Тендо Самуэль Муса",
    "Амина Нала Грейс Зури",
    "Камба Окело Мойо Банда",
  ],
  [
    "EGY MAR DZA IRQ SAU JOR ARE TUN LBN SYR YEM QAT OMN PSE BHR KWT LBY SDN MRT",
    "Юсуф Омар Адам Самир",
    "Нур Лейла Сара Амира",
    "Мансур Наср Халиль Салим",
  ],
  [
    "TUR AZE",
    "Эмир Дениз Керем Джан",
    "Айлин Элиф Седа Лейла",
    "Демир Кая Айдын Арслан",
  ],
  [
    "BRA PRT CPV",
    "Жуан Педру Мигел Лукас",
    "Ана Жулия Лара Инес",
    "Силва Коста Сантус Лима",
  ],
  [
    "MEX ESP ARG COL PER VEN CHL ECU GTM CUB BOL DOM HND PRY SLV NIC CRI PAN URY PRI",
    "Матео Диего Лео Уго",
    "Лусия Елена София Альба",
    "Ривера Крус Вега Риос",
  ],
  [
    "FRA BEL LUX SEN CIV MLI NER CMR BFA GIN GAB TCD HTI",
    "Габриэль Луи Ноа Поль",
    "Леа Эмма Клэр Адель",
    "Мартен Дюваль Лоран Бернар",
  ],
  [
    "ITA",
    "Лука Марко Энцо Паоло",
    "Джулия Анна Сара Нина",
    "Росси Конти Риччи Риццо",
  ],
  [
    "DEU AUT CHE NLD SWE DNK NOR FIN ISL",
    "Эмиль Леон Эрик Оскар",
    "Эмма Лина Анна Фрида",
    "Майер Линд Бек Фишер",
  ],
  [
    "POL CZE SVK SVN HRV SRB BIH MNE MKD BGR",
    "Адам Марек Ян Милан",
    "Анна Ева Мила Ива",
    "Новак Ковач Горак Сова",
  ],
  [
    "USA CAN GBR AUS NZL IRL JAM TTO",
    "Оливер Алекс Сэм Тео",
    "Майя Эмма Руби Элла",
    "Рид Брукс Кларк Лейн",
  ],
];
const generic = [
  "",
  "Адам Алекс Сэм Лео",
  "Анна Мия Сара Лиа",
  "Ли Рэй Ким Марин",
];
export function familyNames(code) {
  return pools.find(([codes]) => codes.split(" ").includes(code)) ?? generic;
}
export function chooseWord(words, random) {
  const list = words.split(" ");
  return list[Math.floor(random() * list.length)];
}
export const ageText = (n) =>
  `${n} ${n % 10 === 1 && n % 100 !== 11 ? "год" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "года" : "лет"}`;
export const stage = (n) =>
  n < 3
    ? "Младенчество"
    : n < 7
      ? "Раннее детство"
      : n < 13
        ? "Детство"
        : n < 18
          ? "Юность"
          : n < 35
            ? "Молодость"
            : n < 60
              ? "Зрелость"
              : "Старость";
export function chapter(n) {
  if (n < 3) return [1, "Начало пути"];
  if (n < 7) return [2, "Мир становится больше"];
  if (n < 13) return [3, "Свои открытия"];
  if (n < 18) return [4, "Время выбирать"];
  if (n < 35) return [5, "Своя дорога"];
  if (n < 60) return [6, "Время свершений"];
  return [7, "То, что останется"];
}
export const ERAS = {
  past: {
    label: "Прошлое",
    year: 1965,
    caption: "Письма, мастерские и большие перемены.",
    income: 0.48,
    life: -6,
  },
  present: {
    label: "Настоящее",
    year: 2026,
    caption: "Связанный мир и новые возможности.",
    income: 1,
    life: 0,
  },
  future: {
    label: "Будущее",
    year: 2090,
    caption: "Орбитальные города и новая экономика.",
    income: 1.65,
    life: 9,
  },
};
export const HOUSING = {
  family: "С близкими",
  rent: "Съёмное жильё",
  owned: "Свой дом",
  street: "Без жилья",
};
export const CAREERS = {
  none: "Без профессии",
  employee: "Работа по найму",
  trade: "Ремесло",
  business: "Предпринимательство",
  politics: "Политика",
  science: "Наука",
  arts: "Искусство",
};
export const RANKS = [
  "Общественная работа",
  "Муниципальный совет",
  "Парламент",
  "Президент страны",
];
export const FIRMS = [
  "Мастерская",
  "Семейное дело",
  "Компания",
  "Сеть филиалов",
  "Корпорация",
  "Международная группа",
];
