import { icon, pixel } from "./icons.js";

const emblems = new Map([
  ["Новая жизнь", "sprout"], ["Где вы родитесь?", "globe"], ["Страна рождения", "globe"],
  ["birth", "sprout"], ["hero", "sprout"], ["decision", "spark"], ["wallet", "wallet"],
  ["archive", "book"], ["record", "book"], ["journal", "book"], ["map", "globe"],
  ["dynasty", "people"], ["peers", "globe"], ["survival", "heart"], ["atlas", "globe"],
  ["Траты и образ жизни", "coin"], ["Вывести деньги", "coin"], ["Мемориал", "candle"],
  ["Куда переехать?", "flag"], ["Развитие героя", "sprout"], ["Статистика мира", "globe"],
]);
function emblem(key) {
  if (key === "Настройки") return icon("settings", 22);
  return pixel(emblems.get(key) ?? (key.startsWith("person-") ? "people" : "spark"), 23);
}

// A single native dialog keeps the game inert. Suspended views retain inputs, canvases and scroll.
export function dialogNavigator(dialog, onDepthChange, revision = () => 0) {
  let frames = [],
    opener = null;
  const current = () => frames.at(-1);
  function bookmark(element) {
    if (!element) return null;
    const selector =
      element.getAttribute("aria-label") && element.dataset.do
        ? '[data-do="' +
          CSS.escape(element.dataset.do) +
          '"][aria-label="' +
          CSS.escape(element.getAttribute("aria-label")) +
          '"]'
        : element.id
          ? "#" + CSS.escape(element.id)
          : element.dataset.do
            ? '[data-do="' +
              CSS.escape(element.dataset.do) +
              '"][data-value="' +
              CSS.escape(element.dataset.value ?? "") +
              '"]'
            : element.dataset.change
              ? '[data-change="' + CSS.escape(element.dataset.change) + '"]'
              : element.dataset.plan
                ? '[data-plan="' + CSS.escape(element.dataset.plan) + '"]'
                : null;
    return { element, selector };
  }
  function focus(saved, root) {
    const el =
      saved?.element?.isConnected && root.contains(saved.element)
        ? saved.element
        : saved?.selector && root.querySelector(saved.selector);
    if (el) el.focus({ preventScroll: true });
    else if (root === dialog)
      dialog.querySelector("#dialog-title")?.focus({ preventScroll: true });
  }
  function remember(frame) {
    frame.focus = bookmark(document.activeElement);
    frame.scroll = dialog.querySelector(".dialog-body")?.scrollTop ?? 0;
    frame.positions = Array.from(
      dialog.querySelectorAll("[data-scroll-history],.life-history"),
    ).map((el) => el.scrollTop);
  }
  function restore(frame) {
    const body = dialog.querySelector(".dialog-body");
    if (body) body.scrollTop = frame.scroll ?? 0;
    dialog
      .querySelectorAll("[data-scroll-history],.life-history")
      .forEach((el, i) => (el.scrollTop = frame.positions?.[i] ?? 0));
    focus(frame.focus, dialog);
  }
  function open(key, title, html, wide) {
    const old = current(),
      same = old?.key === key;
    if (old) remember(old);
    else opener = bookmark(document.activeElement);
    if (old) dialog.querySelector(".sheet-toast")?.classList.remove("show");
    if (!same) {
      const prior = frames.findIndex((f) => f.key === key);
      if (prior >= 0) frames = frames.slice(0, prior + 1);
      else {
        if (old) {
          old.fragment = document.createDocumentFragment();
          old.className = dialog.className;
          old.fragment.append(...dialog.childNodes);
        }
        frames.push({ key });
      }
    }
    const frame = current();
    frame.fragment = null;
    frame.revision = revision();
    dialog.dataset.view = key;
    dialog.dataset.motion = same ? "steady" : "enter";
    dialog.className = wide ? "wide-modal" : "";
    const back =
      frames.length > 1
        ? '<button class="sheet-back" data-do="back" aria-label="Назад" title="Назад">' + icon("left", 20) + "</button>"
        : "";
    dialog.innerHTML =
      '<div class="dialog-head">' +
      back +
      emblem(key) +
      '<h2 id="dialog-title" tabindex="-1">' +
      title +
      '</h2><button class="square" aria-label="Закрыть" title="Закрыть" data-do="close">' +
      icon("x", 19) +
      '</button></div><div class="dialog-body">' +
      html +
      '</div><div class="sheet-toast" role="status" aria-live="polite"></div>';
    dialog.setAttribute("aria-labelledby", "dialog-title");
    if (!dialog.open) dialog.showModal();
    restore(frame);
    onDepthChange();
  }
  function dismiss() {
    if (!frames.length && !dialog.open) return;
    frames = [];
    delete dialog.dataset.view;
    if (dialog.open) dialog.close();
    focus(opener, document);
    opener = null;
    onDepthChange();
  }
  function back() {
    if (frames.length < 2) {
      dismiss();
      return;
    }
    frames.pop();
    const frame = current();
    dialog.className = frame.className;
    dialog.dataset.view = frame.key;
    dialog.dataset.motion = "back";
    dialog.replaceChildren(frame.fragment);
    frame.fragment = null;
    restore(frame);
    onDepthChange();
    return frame.revision !== revision();
  }
  return {
    open,
    back,
    dismiss,
    key: () => current()?.key,
    contains: (key) => frames.some((f) => f.key === key),
  };
}
