import { age, player, relationship, addLog } from "./simulation.js";
import { practice } from "./employment.js";

export function closePeople(s) {
  const me = player(s),
    all = Object.values(s.people).filter(
      (p) => p.id !== me.id && p.died === null && p.born <= s.year,
    );
  const parents = all.filter((p) => me.parents.includes(p.id));
  const grandparents = all.filter((p) =>
    me.parents.some((id) => s.people[id]?.parents?.includes(p.id)),
  );
  const kids = all.filter((p) => p.parents.includes(me.id));
  const grandkids = all.filter((p) =>
    p.parents.some((id) => s.people[id]?.parents?.includes(me.id)),
  );
  return {
    parents,
    grandparents,
    kids,
    grandkids,
    siblings: all.filter((p) =>
      p.parents.some((id) => me.parents.includes(id)),
    ),
    partner: all.filter((p) => p.id === me.partner),
    friends: all.filter((p) => me.friends?.includes(p.id)),
    mentors: all.filter((p) => me.studyContacts?.mentor === p.id),
  };
}
const branch = (label, result, gains, follow) => ({
  label,
  result,
  gains,
  follow,
});
const stories = {
  balance: {
    group: "trusted",
    min: 18,
    max: 115,
    scene: "tea",
    fact: "connection",
    title: "Ты опять пропускаешь ужин",
    prompt:
      "% замечает, что встречи срываются всё чаще. За столом впервые находится время поговорить о нагрузке.",
    choices: [
      branch(
        "Попросить помощи и освободить вечера",
        "% соглашается регулярно выходить на связь. В расписании впервые остаётся время без рабочих звонков.",
        { bond: 5, joy: 2, relief: 2 },
        "Вы снова встречаетесь в условленный вечер. % спрашивает, удаётся ли придерживаться договорённости.",
      ),
      branch(
        "Объяснить, что происходит",
        "% выслушивает историю до конца. Вместе проще назвать то, что раньше оставалось невысказанным.",
        { bond: 3, relief: 1 },
      ),
    ],
    quiet: [
      "Звонок в конце смены",
      "% напоминает о совместных планах. Рабочий разговор сегодня заканчивается немного раньше.",
    ],
  },
  bedtime: {
    group: "parents",
    min: 0,
    max: 6,
    scene: "storytime",
    fact: "play",
    title: "Сказка с продолжением",
    prompt:
      "% останавливается посреди сказки и ждёт, что герой придумает дальше.",
    choices: [
      branch(
        "Показать продолжение жестами",
        "% отвечает таким же жестом. У вас появляется собственная игра.",
        { bond: 4, joy: 2 },
      ),
      branch(
        "Послушать ещё раз",
        "Вы устраиваетесь рядом. Знакомый голос превращает чтение в вечерний ритуал.",
        { bond: 3, edu: 2 },
      ),
    ],
    quiet: [
      "Знакомая считалка",
      "% делает паузу перед последним словом. Герой узнаёт ритм и подхватывает его.",
    ],
  },
  recipe: {
    group: "grandparents",
    min: 5,
    max: 45,
    scene: "cooking",
    fact: "stories",
    title: "Рецепт без записей",
    prompt:
      "% помнит семейный рецепт наизусть. Осталось решить, как передать его дальше.",
    choices: [
      branch(
        "Приготовить вместе",
        "% даёт герою самому замесить тесто. Первую порцию вы пробуете вдвоём.",
        { bond: 5, craft: 2 },
        "Через год % предлагает повторить рецепт. На этот раз герой сам отмеряет всё на глаз.",
      ),
      branch(
        "Записать рецепт и его историю",
        "В тетради остались и пропорции, и рассказ о том, кто впервые приготовил это блюдо.",
        { bond: 3, edu: 3 },
      ),
    ],
    quiet: [
      "За кухонным столом",
      "% вынимает старую тетрадь с рецептами. На полях обнаружился рисунок из детства.",
    ],
  },
  siblings: {
    group: "siblings",
    min: 5,
    max: 22,
    scene: "kite",
    title: "Один змей на двоих",
    prompt:
      "% собирает воздушного змея. Бумаги хватает только на одного, а запустить его хочется обоим.",
    choices: [
      branch(
        "Договориться о двух запусках",
        "% держит катушку, пока герой ловит ветер. Потом вы меняетесь.",
        { bond: 5, joy: 3 },
      ),
      branch(
        "Заняться каркасом",
        "% берётся за запуск. Герой учится подбирать лёгкие рейки и крепить хвост.",
        { craft: 3, bond: 2 },
      ),
    ],
    quiet: [
      "Ветер во дворе",
      "% разматывает катушку. Бумажный змей наконец поднимается выше деревьев.",
    ],
  },
  books: {
    group: "friends",
    min: 8,
    max: 35,
    scene: "bookclub",
    fact: "library",
    title: "Книга на двоих",
    prompt:
      "% приносит книгу из библиотеки. Самое интересное начинается там, где ваши мнения расходятся.",
    choices: [
      branch(
        "Устроить книжные встречи",
        "% берётся выбирать первую книгу, герой — место для встречи.",
        { edu: 3, bond: 4 },
        "Вы снова встречаетесь. % приносит книгу с закладками у самых спорных глав.",
      ),
      branch(
        "Поспорить о концовке",
        "За разговором вы находите две подсказки, которые каждый в одиночку пропустил.",
        { edu: 2, joy: 3 },
      ),
    ],
    quiet: [
      "Книга с закладкой",
      "% оставляет герою книгу с короткой запиской. Вечером находится время прочесть первую главу.",
    ],
  },
  repair: {
    group: "mentors",
    min: 12,
    max: 45,
    scene: "repair",
    fact: "craft",
    title: "Верстак наставника",
    prompt:
      "% доверяет герою старый инструмент. Придётся решить, какую часть ремонта взять на себя.",
    choices: [
      branch(
        "Самому подогнать детали",
        "% проверяет соединение и показывает, как исправить перекос.",
        { craft: 4, bond: 2 },
      ),
      branch(
        "Рисовать и записывать приёмы",
        "В тетради появляется порядок сборки. % просит копию для следующего ученика.",
        { edu: 3, bond: 3 },
      ),
    ],
    quiet: [
      "Запасная деталь",
      "% показывает, как сделать замену из обрезка. Теперь инструмент снова в работе.",
    ],
  },
  friends: {
    group: "friends",
    min: 14,
    max: 110,
    scene: "postcard",
    fact: "connection",
    title: "Письмо после долгой паузы",
    prompt:
      "% присылает весточку. Уже давно вы обмениваетесь только короткими поздравлениями.",
    choices: [
      branch(
        "Написать о том, что тревожит",
        "% отвечает на откровенное письмо. Разговор продолжается ещё несколько недель.",
        { bond: 6, joy: 2 },
        "В почте — очередное письмо. % вспоминает тот разговор и спрашивает, что изменилось.",
      ),
      branch(
        "Послать рисунок из своей жизни",
        "Теперь у друга есть маленькая зарисовка знакомой герою улицы.",
        { arts: 3, bond: 2 },
      ),
    ],
    quiet: [
      "Весточка издалека",
      "% присылает смешную историю. Герой откладывает письмо, чтобы вечером перечитать.",
    ],
  },
  partner: {
    group: "partner",
    min: 18,
    max: 110,
    scene: "cooking",
    fact: "care",
    title: "Кто сегодня готовит?",
    prompt:
      "% предлагает пересмотреть привычный распорядок. На готовку и уборку уходит весь свободный вечер.",
    choices: [
      branch(
        "Разделить дела по дням",
        "У каждого появился свободный вечер, а в расписании — понятные обязанности.",
        { bond: 5, organize: 2 },
      ),
      branch(
        "Выделить вечер и готовить вместе",
        "% выбирает блюдо. За ужином остаётся время поговорить о прошедшей неделе.",
        { bond: 4, joy: 3 },
        "Общий ужин прижился. На этот раз % предлагает испробовать новый рецепт.",
      ),
    ],
    quiet: [
      "Ужин после долгого дня",
      "% ставит на стол ещё одну тарелку. Вы наконец спокойно рассказываете друг другу новости.",
    ],
  },
  concert: {
    group: "kids",
    targetAge: [5, 17],
    min: 18,
    max: 110,
    scene: "recital",
    title: "Место в первом ряду",
    prompt:
      "% репетирует школьное выступление. Приглашение на него уже лежит на столе.",
    choices: [
      branch(
        "Прийти на выступление",
        "% находит героя глазами в первом ряду и смелее начинает следующий куплет.",
        { bond: 6, joy: 4 },
      ),
      branch(
        "Помочь с репетицией",
        "% пробует ещё раз. Герой отбивает ритм, пока сложный переход не получается.",
        { arts: 3, bond: 3 },
      ),
    ],
    quiet: [
      "Домашняя репетиция",
      "% играет несколько тактов подряд. Герой первым слышит мелодию целиком.",
    ],
  },
  support: {
    group: "parents",
    targetAge: [60, 115],
    min: 22,
    max: 110,
    scene: "tea",
    fact: "care",
    title: "Время для родителя",
    prompt: "% признаётся, что ездить по делам в одиночку стало утомительно.",
    choices: [
      branch(
        "Выделить один день в неделю",
        "Вы вместе составляете список дел. Теперь % знает, в какой день ждать помощи.",
        { bond: 6, organize: 2 },
        "Список на этот раз короткий. Оставшийся час вы с удовольствием проводите за чаем.",
      ),
      branch(
        "Помочь наладить доставку и связь",
        "Герой помогает с заказами и оставляет удобный способ связаться. % сохраняет самостоятельность.",
        { bond: 3, edu: 2 },
      ),
    ],
    quiet: [
      "Чай после хлопот",
      "% рассказывает о соседях. На этот раз разговор продолжается и после того, как чай остыл.",
    ],
  },
  archive: {
    group: "grandkids",
    targetAge: [4, 99],
    min: 35,
    max: 115,
    scene: "album",
    fact: "stories",
    title: "Люди на старой фотографии",
    prompt:
      "% находит семейную фотографию. На обороте сохранился год, но никто не подписал имена.",
    choices: [
      branch(
        "Подписать снимки вместе",
        "% выводит имена под диктовку. У семейного альбома появляется история.",
        { bond: 5, edu: 2 },
        "В альбоме появилась новая страница. % помнит имена и теперь сам рассказывает историю фотографии.",
      ),
      branch(
        "Рассказать, что было за кадром",
        "Разговор неожиданно сворачивает к смешному случаю. % просит рассказать его снова.",
        { bond: 3, joy: 4 },
      ),
    ],
    quiet: [
      "Коробка фотографий",
      "% садится рядом и выбирает снимок. На этот раз герою вспоминается имя давнего соседа.",
    ],
  },
  reunion: {
    group: "kids",
    targetAge: [18, 115],
    min: 35,
    max: 115,
    scene: "tea",
    title: "Вечер без спешки",
    prompt:
      "% предлагает на вечер отложить дела. Взрослым детям и родителям всё труднее подобрать общий день.",
    choices: [
      branch(
        "Собрать всех за столом",
        "% помогает накрыть стол. Истории затягиваются до позднего вечера.",
        { bond: 4, joy: 4 },
      ),
      branch(
        "Поговорить вдвоём",
        "% решается рассказать о важном выборе. Вместе вы находите время его обдумать.",
        { bond: 6, edu: 1 },
      ),
    ],
    quiet: [
      "Свободный вечер",
      "% предлагает прогуляться. Впервые за долгое время можно идти куда глаза глядят.",
    ],
  },
};
const printed = (p, line) => line.replaceAll("%", p.name);
function invitations(s) {
  const groups = closePeople(s),
    years = age(s);
  return Object.entries(stories).flatMap(([key, e]) => {
    if (years < e.min || years > e.max) return [];
    if (
      key === "balance" &&
      !(player(s).habits?.load >= 2 || player(s).habits?.struggling)
    )
      return [];
    const candidates =
      e.group === "trusted"
        ? [
            ...groups.partner,
            ...groups.friends,
            ...groups.parents,
            ...groups.kids,
          ].filter((p) => p.bond >= 55 && age(s, p) >= 18)
        : groups[e.group];
    const pool = candidates.filter(
      (p) =>
        !e.targetAge ||
        (age(s, p) >= e.targetAge[0] && age(s, p) <= e.targetAge[1]),
    );
    if (!pool.length) return [];
    const p = pool[(player(s).seed + s.year) % pool.length];
    return [{ key, e, p }];
  });
}
const statNames = {
  bond: "Отношения",
  edu: "Знания",
  joy: "Счастье",
  craft: "Ремесло",
  arts: "Творческий навык",
  organize: "Организация",
  relief: "Нагрузка",
};
export function familyInvitations(s) {
  return invitations(s)
    .filter(
      ({ key }) => s.year - (s.eventYears?.["kin-" + key] ?? -Infinity) >= 4,
    )
    .map(({ key, e, p }) => ({
      id: "kin-" + key,
      title: e.title,
      text: relationship(s, p) + " · " + p.name + ". " + printed(p, e.prompt),
      fact: e.fact,
      person: p.id,
      choices: e.choices.map((o, i) => ({
        effect: "kin:" + i,
        label: o.label,
        preview:
          Object.entries(o.gains)
            .map(([k, v]) => statNames[k] + (k === "relief" ? " −" : " +") + v)
            .join(" · ") +
          (o.follow ? ". В следующем году история продолжится." : ""),
      })),
    }));
}
function remember(s, e, p, title, line, fact, major) {
  addLog(s, title, printed(p, line), "family", e.scene, major, p);
  if (fact) s.log[0].fact = fact;
}
export function resolveFamilyChoice(s, event, index) {
  const key = event.id?.slice(4),
    e = stories[key],
    p = s.people[event.person],
    o = e?.choices[index];
  if (!o || event.owner !== s.active || event.resolved || p?.died !== null)
    return false;
  for (const [stat, gain] of Object.entries(o.gains)) {
    if (stat === "relief") {
      const h = player(s).habits;
      h.load = Math.max(0, (h.load ?? 0) - gain);
      h.familySupportUntil = s.year + 2;
    } else if (stat === "bond") p.bond = Math.min(100, p.bond + gain);
    else if (stat === "edu" || stat === "joy")
      s[stat] = Math.min(100, s[stat] + gain);
    else practice(s, stat, gain);
  }
  if (o.follow)
    (player(s).familyPlans ??= []).push({
      key,
      person: p.id,
      index,
      due: s.year + 1,
    });
  remember(s, e, p, event.title, o.label + ". " + o.result, null, true);
  event.resolved = true;
  return true;
}
export function familyMonth(s, seed) {
  const me = player(s),
    due = (me.familyPlans ?? []).filter((f) => f.due <= s.year);
  if (due.length) {
    me.familyPlans = me.familyPlans.filter((f) => f.due > s.year);
    for (const f of due) {
      const e = stories[f.key],
        p = s.people[f.person],
        line = e?.choices[f.index]?.follow;
      if (p?.died !== null || !line) continue;
      p.bond = Math.min(100, p.bond + 2);
      remember(s, e, p, "Год спустя · " + e.title, line, null, false);
    }
    if (due.some((f) => s.people[f.person]?.died === null)) return true;
  }
  if (seed % 100 >= 48) return false;
  const opts = invitations(s).filter(
    ({ key }) => s.year - (me.familyVisits?.[key] ?? -Infinity) >= 4,
  );
  if (!opts.length) return false;
  const { key, e, p } = opts[Math.floor(seed / 100) % opts.length];
  (me.familyVisits ??= {})[key] = s.year;
  p.bond = Math.min(100, p.bond + 1);
  remember(s, e, p, e.quiet[0], e.quiet[1], e.fact, false);
  return true;
}
