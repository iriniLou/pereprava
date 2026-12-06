/* ===== ЛОГИКА «Переправа» ===== */
"use strict";

const RICON = {
  people: '<circle cx="12" cy="7" r="3.5"/><path d="M5 21c0-4.5 3-7.5 7-7.5s7 3 7 7.5"/>',
  supply: '<path d="M8 6c-2 3-3 6-3 9a7 7 0 0 0 14 0c0-3-1-6-3-9z"/><path d="M8 6h8M9 3h6l-1 3h-4z"/>',
  time:   '<path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/>',
  trust:  '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'
};
const ico = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${RICON[k]}</g></svg>`;

let res = [];      // текущие значения ресурсов
let journal = [];  // выбранные решения
let stage = 0;

const clamp = (v) => Math.max(0, Math.min(DATA.max, v));
const sign = (n) => (n > 0 ? "+" + n : n < 0 ? "−" + Math.abs(n) : "0");
const levelWord = (v) => (v === 0 ? "исчерпано" : v <= 2 ? "мало" : "");

/* ---------- полосы ресурсов ---------- */
function bars(deltas) {
  return h("div", { class: "bars", role: "group", "aria-label": "Ресурсы экспедиции" },
    DATA.resources.map((r, i) => {
      const v = res[i];
      const cells = Array.from({ length: DATA.max }, (_, j) => h("i", { class: j < v ? "f" : "" }));
      const d = deltas ? deltas[i] : 0;
      const lvl = v === 0 ? "zero" : v <= 2 ? "low" : "";
      return h("div", { class: "bar " + lvl, title: r.hint },
        h("span", { class: "b-ico", html: ico(r.key) }),
        h("span", { class: "b-name" }, r.name),
        h("span", { class: "cells", "aria-hidden": "true" }, cells),
        h("span", { class: "b-val", "aria-label": `${r.name}: ${v} из ${DATA.max}${levelWord(v) ? ", " + levelWord(v) : ""}` },
          v, levelWord(v) ? h("small", {}, " " + levelWord(v)) : null),
        d ? h("span", { class: "delta " + (d > 0 ? "up" : "down") }, sign(d)) : null
      );
    })
  );
}

/* ---------- путь через реку (5 этапов) ---------- */
function track(pos) {
  const n = DATA.stages.length;
  const xs = DATA.stages.map((_, i) => 150 + i * 175);
  let marks = "";
  xs.forEach((x, i) => {
    const st = i < pos ? "done" : i === pos ? "cur" : "";
    marks += `<g class="mk ${st}" transform="translate(${x} 52)"><circle r="17"/><text y="6" text-anchor="middle">${i + 1}</text>
      <text class="lbl" y="44" text-anchor="middle">${DATA.stages[i].title}</text></g>`;
  });
  const bx = pos >= n ? 1000 : pos < 0 ? 40 : xs[pos];
  return h("div", { class: "track", "aria-hidden": "true", html: `<svg viewBox="0 0 1040 110">
    <path class="bank" d="M0 0h90v110H0z"/><path class="bank" d="M950 0h90v110h-90z"/>
    <path class="river" d="M90 0h860v110H90z"/>
    <path class="wave" d="M110 22q20-8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0"/>
    <path class="route" d="M40 52H1000"/>
    <text class="bank-t" x="45" y="100" text-anchor="middle">старт</text><text class="bank-t" x="995" y="100" text-anchor="middle">цель</text>
    ${marks}
    <g class="boat" transform="translate(${bx} 30)"><path d="M-26 0h52l-10 13h-32z"/><path d="M0 0v-26l16 20H0" class="sail"/></g>
  </svg>` });
}

function header() {
  document.getElementById("progress").textContent =
    stage < DATA.stages.length ? `Этап ${stage + 1} из ${DATA.stages.length}` : "Итог экспедиции";
}

/* ---------- экраны ---------- */
function startScreen() {
  res = DATA.resources.map(() => DATA.startValue);
  journal = [];
  stage = 0;
  document.getElementById("progress").textContent = "";
  show(h("section", { class: "screen" },
    h("div", { class: "hero" },
      h("h2", {}, DATA.start.heading),
      h("p", { class: "lead" }, DATA.start.text),
      h("div", { class: "res-legend" }, DATA.resources.map((r) =>
        h("div", {}, h("span", { class: "b-ico", html: ico(r.key) }), h("b", {}, r.name), h("span", {}, " — " + r.hint)))),
      h("p", { class: "note" }, DATA.start.note),
      h("div", { class: "actions" }, h("button", { class: "btn big", type: "button", onclick: () => stageScreen(0) }, DATA.start.button + " →"))
    ),
    track(-1)
  ));
}

function stageScreen(i) {
  stage = i;
  header();
  const s = DATA.stages[i];
  const barBox = h("div", {}, bars());
  const fb = h("div", { class: "feedback", "aria-live": "polite" });
  const actions = h("div", { class: "actions" });
  const list = h("ul", { class: "options" });
  const btns = s.options.map((o, j) => {
    const b = h("button", { class: "opt", type: "button", onclick: () => choose(j) },
      h("span", { class: "letter", "aria-hidden": "true" }, LETTERS[j]),
      h("span", { class: "txt" }, h("span", { class: "sr-only" }, LETTERS[j] + ". "), o.t),
      h("span", { class: "mark" }));
    list.append(h("li", {}, b));
    return b;
  });

  function choose(j) {
    const o = s.options[j];
    btns.forEach((b, k) => { b.disabled = true; if (k !== j) b.classList.add("is-dim"); });
    btns[j].classList.add("is-picked");
    btns[j].querySelector(".mark").textContent = "Ваш выбор";
    const real = o.d.map((d, k) => clamp(res[k] + d) - res[k]);
    res = res.map((v, k) => clamp(v + o.d[k]));
    journal.push({ stage: s.title, choice: o.t, cons: o.c, d: o.d });
    barBox.replaceChildren(bars(real));
    fb.className = "feedback info";
    fb.replaceChildren(
      h("div", { class: "fb-title" }, "Последствия решения"),
      h("p", {}, o.c),
      h("div", { class: "chips" }, DATA.resources.map((r, k) =>
        h("span", { class: "chip " + (o.d[k] > 0 ? "up" : o.d[k] < 0 ? "down" : "zero") }, r.name + " " + sign(o.d[k]))))
    );
    announce("Последствия: " + o.c + " " + DATA.resources.map((r, k) => r.name + " " + res[k]).join(", "));
    const failed = res.some((v) => v === 0);
    const last = i === DATA.stages.length - 1;
    if (failed) fb.append(h("p", { class: "warn" }, "⚠ Один из ресурсов исчерпан — продолжать путь небезопасно."));
    actions.append(h("button", { class: "btn", type: "button", onclick: () => (failed || last) ? finalScreen(failed) : stageScreen(i + 1) },
      failed ? "Узнать итог →" : last ? "Завершить путь →" : "Продолжить →"));
    actions.querySelector("button").focus();
  }

  show(h("section", { class: "screen" },
    barBox,
    h("div", { class: "split" },
      figure(s.img, s.alt),
      h("div", { class: "panel" },
        h("p", { class: "kicker" }, `Ситуация ${i + 1} из ${DATA.stages.length}`),
        h("h2", { class: "st-title" }, "«" + s.title + "»"),
        h("p", { class: "st-text" }, s.text),
        list, fb, actions
      )
    ),
    track(i)
  ));
}

function finalScreen(failed) {
  stage = DATA.stages.length;
  header();
  let key = "success";
  if (failed || res.some((v) => v === 0)) key = "fail";
  else if (res.some((v) => v < 3)) key = "hard";
  const e = DATA.endings[key];
  const mark = { success: "✓", hard: "!", fail: "✗" }[key];
  const log = h("ol", { class: "journal", hidden: true },
    journal.map((j) => h("li", {},
      h("b", {}, "«" + j.stage + "»: "), j.choice,
      h("div", { class: "j-cons" }, j.cons, " ",
        h("span", { class: "j-d" }, "(" + DATA.resources.map((r, k) => r.name.split(" ")[0] + " " + sign(j.d[k])).join(", ") + ")")))));
  const toggle = h("button", { class: "btn ghost", type: "button", "aria-expanded": "false",
    onclick: () => { log.hidden = !log.hidden; toggle.setAttribute("aria-expanded", String(!log.hidden)); toggle.textContent = log.hidden ? "Обсудить решения" : "Скрыть журнал решений"; } },
    "Обсудить решения");
  show(h("section", { class: "screen" },
    h("div", { class: "hero" },
      h("div", { class: "ending " + key },
        h("span", { class: "e-mark", "aria-hidden": "true" }, mark),
        h("div", {}, h("h2", {}, e.title), h("p", {}, e.text))),
      bars(),
      h("p", { class: "final-msg" }, "«" + DATA.moral + "»"),
      h("p", { class: "class-q" }, h("b", {}, "Вопрос: "), DATA.question),
      h("div", { class: "actions" }, toggle, restartButton(startScreen, "Попробовать снова")),
      log
    ),
    track(key === "fail" ? journal.length - 1 : DATA.stages.length)
  ));
}

document.getElementById("title").firstChild.textContent = DATA.title;
document.getElementById("subtitle").textContent = DATA.subtitle;
document.getElementById("restart").append(restartButton(startScreen));
startScreen();
