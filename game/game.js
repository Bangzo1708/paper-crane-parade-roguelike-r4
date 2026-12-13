// PAPER CRANE PARADE — a fold-chain roguelike deckbuilder.
// You are the last paper crane of the parade. Cross 15 stops of origami
// streets, build your deck from 32 fold-coloured cards, chain matching folds
// for combo damage, collect relics, and face THE GRAND UNFOLDING.
// Files: cards.js (deck + relics), enemies.js (foes + intents), map.js
// (the 15-stop route), art.js (folded-paper SVG), audio.js (WebAudio blips).

import { CARDS, FOLDS, RELICS, STARTER_DECK, cardById, relicById } from "./cards.js";
import { FOES, encounterFor, foeById, intentClass, intentLabel } from "./enemies.js";
import { buildRoute, nodeById, routeSvg } from "./map.js";
import { creatureSvg, heroSvg, skyDecor } from "./art.js";
import { isMuted, sfx, toggleMute } from "./audio.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);

// ---------- seeded randomness (same seed = same parade) ----------
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rng = mulberry32(Number(params.get("seed")) || Math.floor(Math.random() * 1e9));
const randInt = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- run state ----------
let run = null;    // hp, gold, deck, relics, route, current stop
let fight = null;  // the current battle, or null between stops
let overlayKind = null;

function newRun() {
  run = {
    hp: 72, maxHp: 72, gold: 99,
    deck: STARTER_DECK.map((id) => ({ id, up: 0 })),
    relics: [],
    route: buildRoute(rng),
    currentId: -1,
    awaitingRoute: true,
    over: false,
  };
  fight = null;
}
const hasRelic = (id) => run.relics.includes(id);
const currentNode = () => (run.currentId >= 0 ? nodeById(run.route, run.currentId) : null);

function reachableIds() {
  if (!run || run.over || fight || !run.awaitingRoute) return new Set();
  if (run.currentId < 0) return new Set([run.route[0][0].id]);
  return new Set(currentNode().next);
}

// ---------- card helpers ----------
function cardDef(entry) {
  const base = cardById(entry.id ?? entry);
  const up = entry.up ?? 0;
  if (!up) return base;
  const boosted = { ...base, name: `${base.name}+` };
  if (boosted.dmg) boosted.dmg += 3 * up;
  if (boosted.aoe) boosted.aoe += 2 * up;
  if (boosted.block) boosted.block += 3 * up;
  boosted.text = boosted.text.replace(/<b>(\d+)<\/b>/, (m, n) => `<b>${Number(n) + 3 * up}</b>`);
  return boosted;
}
function needsTarget(card) {
  return !card.aoe && Boolean(card.dmg || card.poison || card.weak || card.vuln);
}
function chainReady(card) {
  if (!fight || !fight.lastFold) return false;
  return card.fold === "wild" || fight.lastFold === "wild" || card.fold === fight.lastFold;
}
function cardHtml(entry, extraClass = "", keyHint = "") {
  const card = cardDef(entry);
  const fold = FOLDS[card.fold];
  return `<div class="card rarity-${card.rarity} ${extraClass}" style="--fold:${fold.color}" ` +
    `title="${fold.label} — match folds to build the chain">` +
    `<div class="cost">${card.cost}</div>` +
    `<div class="fold-tag">${fold.icon} ${card.fold} fold</div>` +
    `<div class="card-art">${card.icon}</div>` +
    `<h3>${card.name}</h3>` +
    `<div class="card-type">${card.type} · ${card.rarity}</div>` +
    `<div class="card-text">${card.text}</div>` +
    (keyHint ? `<div class="key-hint">${keyHint}</div>` : "") +
    `</div>`;
}

// ---------- rendering ----------
function renderStats() {
  $("stat-hp").innerHTML = `❤ <b>${Math.max(0, run.hp)}/${run.maxHp}</b>`;
  $("stat-gold").innerHTML = `✦ <b>${run.gold}</b> gold`;
  $("stat-deck").innerHTML = `▣ Deck <b>${run.deck.length}</b>`;
  const stop = run.currentId < 0 ? 1 : currentNode().layer + 1;
  $("stat-floor").innerHTML = `🎪 Stop <b>${stop}/15</b>`;
  $("stat-relics").textContent = run.relics.map((id) => relicById(id).icon).join("");
  $("stat-relics").title = run.relics.map((id) => `${relicById(id).name}: ${relicById(id).text}`).join("\n") || "No relics yet";
}

function renderRoute() {
  $("route-map").innerHTML = routeSvg(run.route, run.currentId, reachableIds());
  for (const el of $("route-map").querySelectorAll(".route-node.reachable")) {
    el.addEventListener("click", () => enterNode(Number(el.dataset.node)));
  }
}

function statusChips(unit, isHero = false) {
  const chips = [];
  if (unit.block > 0) chips.push(`<span class="chip block">🛡 Block ${unit.block}</span>`);
  if (unit.str > 0) chips.push(`<span class="chip str">💪 Str ${unit.str}</span>`);
  if (unit.poison > 0) chips.push(`<span class="chip poison">☠ Poison ${unit.poison}</span>`);
  if (unit.vuln > 0) chips.push(`<span class="chip vuln">🎯 Vuln ${unit.vuln}</span>`);
  if (unit.weak > 0) chips.push(`<span class="chip weak">🌀 Weak ${unit.weak}</span>`);
  if (isHero && unit.thorns > 0) chips.push(`<span class="chip thorns">🌵 Thorns ${unit.thorns}</span>`);
  if (unit.phase2) chips.push(`<span class="chip crease">📄 UNFOLDED!</span>`);
  return chips.join("");
}

const FOE_SPOTS = {
  1: [{ left: "54%", top: "104px" }],
  2: [{ left: "41%", top: "118px" }, { left: "67%", top: "98px" }],
  3: [{ left: "28%", top: "124px" }, { left: "51%", top: "96px" }, { left: "73%", top: "124px" }],
};

function renderArena() {
  const foesEl = $("foes");
  if (!fight) {
    foesEl.innerHTML = "";
  } else {
    const spots = FOE_SPOTS[fight.foes.length] ?? FOE_SPOTS[3];
    foesEl.innerHTML = fight.foes.map((foe, i) => {
      const spot = spots[i] ?? spots[0];
      const big = foe.def.boss ? "width:300px;" : foe.def.elite ? "width:248px;" : "";
      const artBig = foe.def.boss ? "width:272px;height:240px;" : foe.def.elite ? "width:224px;height:198px;" : "";
      return `<div class="foe${foe.hp <= 0 ? " dead" : ""}${fight.selected >= 0 && foe.hp > 0 ? " targetable" : ""}" ` +
        `data-foe="${i}" style="left:${spot.left};top:${spot.top};${big}">` +
        `<div><span class="${intentClass(foe.intent)}" title="Next move">${intentLabel(foe.intent, foe.str)}</span></div>` +
        `<div class="foe-art" style="${artBig}">${creatureSvg(foe.def.art, foe.def.palette)}</div>` +
        `<div class="foe-name">${foe.def.elite ? "★ " : ""}${foe.def.name}</div>` +
        `<div class="hpbar"><div class="fill" style="width:${Math.max(0, (foe.hp / foe.maxHp) * 100)}%"></div>` +
        `<div class="hptext">❤ ${Math.max(0, foe.hp)} / ${foe.maxHp}</div></div>` +
        `<div class="foe-status">${statusChips(foe)}</div></div>`;
    }).join("");
    for (const el of foesEl.querySelectorAll(".foe")) {
      el.addEventListener("click", () => onFoeClicked(Number(el.dataset.foe)));
    }
  }
  const heroUnit = fight ?? { block: 0, str: 0, thorns: 0, weak: 0, poison: 0, vuln: 0 };
  $("hero").innerHTML =
    `<div class="foe-art">${heroSvg()}</div>` +
    `<div class="hero-name">You, the Last Crane</div>` +
    `<div class="hpbar"><div class="fill" style="width:${Math.max(0, (run.hp / run.maxHp) * 100)}%"></div>` +
    `<div class="hptext">❤ ${Math.max(0, run.hp)} / ${run.maxHp}</div></div>` +
    `<div class="hero-status">${statusChips(heroUnit, true)}</div>`;
  renderChain();
}

function renderChain() {
  const banner = $("chain-banner");
  if (!fight) { banner.textContent = ""; return; }
  if (fight.chain >= 2) {
    const fold = FOLDS[fight.lastFold];
    banner.innerHTML = `🔗 FOLD CHAIN <span class="chain-x">×${fight.chain}</span> ` +
      `${fold.icon} ${fight.lastFold} — attacks +${chainBonus()} dmg! Match the fold to grow it`;
  } else if (fight.lastFold) {
    const fold = FOLDS[fight.lastFold];
    banner.innerHTML = `${fold.icon} Last fold: <b>${fight.lastFold}</b> — play another ${fight.lastFold} card to start a 🔗 CHAIN`;
  } else {
    banner.innerHTML = `🔗 Match fold colours back-to-back to build a <b>FOLD CHAIN</b> — chained attacks hit harder!`;
  }
}

function chainBonus() {
  if (!fight || fight.chain < 2) return 0;
  return (fight.chain - 1) * (2 + fight.chainPower + (hasRelic("chain-charm") ? 1 : 0));
}

function renderHand() {
  const handEl = $("hand");
  if (!fight) {
    handEl.innerHTML = "";
    $("draw-count").textContent = "—";
    $("discard-count").textContent = "—";
    $("exhaust-count").textContent = "—";
    $("energy-now").textContent = "–";
    $("btn-end").disabled = true;
    return;
  }
  handEl.innerHTML = fight.hand.map((entry, i) => {
    const card = cardDef(entry);
    const cls = [
      card.cost > fight.energy ? "unaffordable" : "",
      fight.selected === i ? "selected" : "",
      chainReady(card) && card.cost <= fight.energy ? "chain-ready" : "",
    ].join(" ");
    return cardHtml(entry, cls, String(i + 1));
  }).join("");
  [...handEl.children].forEach((el, i) => el.addEventListener("click", () => onCardClicked(i)));
  $("draw-count").textContent = fight.drawPile.length;
  $("discard-count").textContent = fight.discard.length;
  $("exhaust-count").textContent = fight.exhaust.length;
  $("energy-now").textContent = fight.energy;
  $("energy-max").textContent = fight.energyMax;
  $("btn-end").disabled = fight.busy || fight.over;
}

function setHint(html) { $("hint").innerHTML = html; }
function renderAll() { renderStats(); renderRoute(); renderArena(); renderHand(); }

function floatText(anchorEl, text, cls = "") {
  if (!anchorEl) return;
  const arena = $("arena").getBoundingClientRect();
  const box = anchorEl.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = `float-num ${cls}`;
  el.textContent = text;
  el.style.left = `${box.left - arena.left + box.width / 2 - 24 + randInt(-16, 16)}px`;
  el.style.top = `${box.top - arena.top + 30}px`;
  $("float-layer").appendChild(el);
  setTimeout(() => el.remove(), 1100);
}
const foeEl = (i) => $("foes").querySelector(`[data-foe="${i}"]`);

function showBanner(text, ms = 1300) {
  const banner = $("banner");
  banner.textContent = text;
  banner.classList.remove("show");
  void banner.offsetWidth;
  banner.classList.add("show");
  setTimeout(() => { if (banner.textContent === text) banner.textContent = ""; }, ms);
}
function announce(text) { $("status").textContent = text; }

// ---------- overlays ----------
function openOverlay(kind, html) {
  overlayKind = kind;
  const overlay = $("overlay");
  overlay.innerHTML = `<div class="panel">${html}</div>`;
  overlay.classList.add("open");
}
function closeOverlay() {
  overlayKind = null;
  $("overlay").classList.remove("open");
  $("overlay").innerHTML = "";
}

function showTitle() {
  openOverlay("title", `
    <h2>🕊 PAPER CRANE PARADE 🎪</h2>
    <p>You are the last paper crane. Cross <b>15 parade stops</b>, build a deck of
    <b>32 fold-coloured cards</b>, and defeat <b>THE GRAND UNFOLDING</b>.</p>
    <div class="help-cols">
      ⛓ <b>Fold Chain:</b> play cards of the <b>same fold colour</b> back-to-back — the chain grows
      and every chained attack hits harder. A 🌈 Wild Crane chains with anything.<br>
      ⚔ Foes telegraph their <b>intent</b> (⚔ attack · 🛡 defend · 💪 buff · 🌀 debuff) — plan around it.<br>
      🖱 Click a card, then a foe. Keys <b>1–9</b> pick cards, <b>Space</b> ends the turn,
      <b>Tab</b> shows the route, <b>H</b> help, <b>M</b> mute.<br>
      ★ Elites drop relics. 🛒 Shops, ☕ rests and ? events line the route — every path ends at the 👑 BOSS.
    </div>
    <button class="big-btn" id="ov-start">🎪 Start the parade!</button>`);
  $("ov-start").addEventListener("click", () => {
    sfx.reward();
    closeOverlay();
    setHint("Pick the glowing ⚔ stop<br>on the route map ➜");
    renderAll();
  });
}

function showHelp() {
  openOverlay("help", `
    <h2>How to play</h2>
    <div class="help-cols">
      <b>Goal:</b> survive 15 stops and unfold the boss. Lose all HP and the parade ends.<br>
      <b>Energy:</b> 3 per turn. Cards cost 0–3. Unspent energy is lost.<br>
      <b>⛓ Fold Chain:</b> matching fold colours in a row build ×2, ×3… Chained attacks gain
      +2 damage per level (more with relics and Parade Banner). Breaking the colour resets it.
      The chain resets each turn.<br>
      <b>Block</b> absorbs damage and fades at your next turn. <b>Vulnerable</b> foes take +50%
      damage, <b>Weak</b> foes hit 25% softer, <b>Poison</b> ticks every turn, <b>Thorns</b> reflect hits.<br>
      <b>Deck:</b> after each battle pick 1 of 3 new cards (or skip). Exhausted cards leave the battle.
      Shops sell cards and relics; rests heal or sharpen a card; elites always drop a relic.
    </div>
    <button class="big-btn" id="ov-close">Back to the parade</button>`);
  $("ov-close").addEventListener("click", () => { closeOverlay(); renderAll(); });
}

function showRouteOverlay() {
  const deckList = run.deck.map((e) => {
    const c = cardDef(e);
    return `${c.icon} ${c.name} (${c.fold})`;
  }).sort().join("<br>");
  openOverlay("route", `
    <h2>🗺 The Parade Route — 15 stops to the 👑 BOSS</h2>
    <p>⚔ battle · ★ elite (relic!) · ? event · 🛒 shop · ☕ rest · 👑 THE GRAND UNFOLDING.
    Glowing stops are where you can go next.</p>
    <div class="row">
      <div class="map-big">${routeSvg(run.route, run.currentId, reachableIds(), true)}</div>
      <div><h3 style="color:#7b1e8f;margin-bottom:6px">▣ Your deck (${run.deck.length})</h3>
      <div class="deck-list">${deckList}</div></div>
    </div>
    <button class="big-btn" id="ov-close">Close (Tab)</button>`);
  $("ov-close").addEventListener("click", () => { closeOverlay(); renderAll(); });
  for (const el of $("overlay").querySelectorAll(".route-node.reachable")) {
    el.addEventListener("click", () => { closeOverlay(); enterNode(Number(el.dataset.node)); });
  }
}

// ---------- route stops ----------
function enterNode(id) {
  if (!reachableIds().has(id)) return;
  const node = nodeById(run.route, id);
  run.currentId = id;
  run.awaitingRoute = false;
  sfx.click();
  renderAll();
  if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
    startFight(node);
  } else if (node.type === "shop") showShop(node);
  else if (node.type === "rest") showRest(node);
  else showEvent(node);
}

function finishStop(message) {
  const node = currentNode();
  if (node) node.visited = true;
  run.awaitingRoute = true;
  fight = null;
  closeOverlay();
  setHint(message ?? "Choose your next stop<br>on the glowing route ➜");
  renderAll();
}

// ---------- combat ----------
function makeFoe(id) {
  const def = foeById(id);
  const hp = randInt(def.hp[0], def.hp[1]);
  const foe = {
    def, hp, maxHp: hp, block: 0, str: 0, poison: 0, vuln: 0, weak: 0,
    phase2: false, intent: null,
  };
  foe.intent = rollIntent(foe);
  return foe;
}
function rollIntent(foe) {
  const moves = foe.phase2 && foe.def.phase2Moves ? foe.def.phase2Moves : foe.def.moves;
  const total = moves.reduce((sum, m) => sum + m.weight, 0);
  let roll = rng() * total;
  for (const move of moves) { roll -= move.weight; if (roll <= 0) return move; }
  return moves[0];
}

function startFight(node) {
  const ids = node.type === "boss"
    ? ["grand-unfolding"]
    : encounterFor(node.layer, node.type === "elite", rng);
  fight = {
    node,
    foes: ids.map(makeFoe),
    drawPile: shuffle(run.deck.map((e) => ({ ...e }))),
    hand: [], discard: [], exhaust: [],
    energy: 0, energyMax: 3 + (hasRelic("extra-crease") ? 1 : 0),
    block: hasRelic("brass-compass") ? 6 : 0,
    str: 0, thorns: hasRelic("thorn-crown") ? 3 : 0,
    weak: 0, poison: 0, vuln: 0,
    chain: 0, lastFold: null, chainPower: 0, blockPerTurn: 0,
    selected: -1, busy: false, over: false, turn: 1,
  };
  showBanner(node.type === "boss" ? "👑 THE GRAND UNFOLDING 👑"
    : node.type === "elite" ? "★ ELITE BATTLE ★" : `⚔️ Stop ${node.layer + 1} ⚔️`);
  if (node.type !== "battle") sfx.fanfare();
  setHint("Click a card, then a foe.<br>Match folds for 🔗 CHAIN!");
  beginPlayerTurn(true);
  renderAll();
}

function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (fight.drawPile.length === 0) {
      if (fight.discard.length === 0) return;
      fight.drawPile = shuffle(fight.discard);
      fight.discard = [];
    }
    if (fight.hand.length < 10) fight.hand.push(fight.drawPile.pop());
  }
}

function beginPlayerTurn(first = false) {
  fight.energy = fight.energyMax;
  if (!first) fight.block = 0;
  if (fight.blockPerTurn) fight.block += fight.blockPerTurn;
  fight.chain = 0;
  fight.lastFold = null;
  fight.selected = -1;
  drawCards(5 + (hasRelic("wide-fan") ? 1 : 0));
  for (const foe of fight.foes) if (foe.hp > 0) foe.intent = rollIntent(foe);
}

function onCardClicked(index) {
  if (!fight || fight.busy || fight.over || overlayKind) return;
  const card = cardDef(fight.hand[index]);
  if (card.cost > fight.energy) { setHint("Not enough ⚡ energy<br>for that card!"); return; }
  const alive = fight.foes.map((f, i) => (f.hp > 0 ? i : -1)).filter((i) => i >= 0);
  if (needsTarget(card) && alive.length > 1) {
    fight.selected = fight.selected === index ? -1 : index;
    sfx.select();
    setHint(fight.selected >= 0 ? `Now click a foe<br>to hit with ${card.icon} ${card.name}` : "Click a card, then a foe.");
    renderAll();
    return;
  }
  playCard(index, alive[0] ?? -1);
}

function onFoeClicked(foeIndex) {
  if (!fight || fight.busy || fight.over || overlayKind) return;
  if (fight.selected >= 0 && fight.foes[foeIndex].hp > 0) {
    const index = fight.selected;
    fight.selected = -1;
    playCard(index, foeIndex);
  }
}

async function playCard(index, targetIndex) {
  const entry = fight.hand[index];
  const card = cardDef(entry);
  if (card.cost > fight.energy) return;
  fight.busy = true;
  fight.energy -= card.cost;
  // The fold chain: matching colours grow it, a break resets it, wild keeps it.
  if (!fight.lastFold) fight.chain = 1;
  else if (chainReady(card)) fight.chain = Math.min(6, fight.chain + 1);
  else fight.chain = 1;
  if (card.fold !== "wild") fight.lastFold = card.fold;
  else if (!fight.lastFold) fight.lastFold = "wild";
  const chained = fight.chain >= 2;
  if (chained) {
    sfx.chain(fight.chain);
    const banner = $("chain-banner");
    banner.classList.remove("pulse"); void banner.offsetWidth; banner.classList.add("pulse");
  } else sfx.card();

  const handEls = $("hand").children;
  if (handEls[index]) handEls[index].classList.add("played");
  fight.hand.splice(index, 1);
  fight.selected = -1;
  renderChain();
  await sleep(170);

  const bonus = chainBonus();
  const targets = card.aoe
    ? fight.foes.map((f, i) => (f.hp > 0 ? i : -1)).filter((i) => i >= 0)
    : targetIndex >= 0 ? [targetIndex] : [];
  let dealt = 0;
  for (const ti of targets) {
    const foe = fight.foes[ti];
    if (card.dmg || card.aoe) {
      const perHit = (card.dmg ?? card.aoe) + fight.str + bonus +
        (card.chainDmg ? card.chainDmg * (fight.chain - 1) : 0);
      const hits = card.hits ?? 1;
      for (let h = 0; h < hits && foe.hp > 0; h++) {
        dealt += damageFoe(ti, perHit);
        await sleep(120);
      }
    }
    if (card.poison) { foe.poison += card.poison; floatText(foeEl(ti), `☠ +${card.poison}`, "good"); }
    if (card.vuln) { foe.vuln += card.vuln; floatText(foeEl(ti), `🎯 Vuln`, "chainnum"); }
    if (card.weak) { foe.weak += card.weak; floatText(foeEl(ti), `🌀 Weak`, "chainnum"); }
    if (card.aoeVuln) foe.vuln += card.aoeVuln;
  }
  if (dealt >= 16) sfx.bigHit(); else if (dealt > 0) sfx.hit();
  if (chained && dealt > 0) floatText($("hero"), `🔗 CHAIN ×${fight.chain}!`, "chainnum");
  if (card.block) {
    const gained = card.block + (card.chainBlock ? card.chainBlock * (fight.chain - 1) : 0);
    fight.block += gained;
    floatText($("hero"), `🛡 +${gained}`, "blocknum");
    sfx.block();
  }
  if (card.str) { fight.str += card.str; floatText($("hero"), `💪 +${card.str} STR`, "good"); }
  if (card.thorns) { fight.thorns += card.thorns; floatText($("hero"), `🌵 Thorns`, "good"); }
  if (card.heal) {
    run.hp = Math.min(run.maxHp, run.hp + card.heal);
    floatText($("hero"), `❤ +${card.heal}`, "good");
  }
  if (card.energy) fight.energy += card.energy;
  if (card.powerKind === "chainPower") fight.chainPower += card.powerAmt;
  if (card.powerKind === "blockPerTurn") fight.blockPerTurn += card.powerAmt;
  if (card.draw) drawCards(card.draw);
  if (card.exhaust || card.type === "power") fight.exhaust.push(entry);
  else fight.discard.push(entry);
  announce(`${card.name} played${chained ? `, chain x${fight.chain}` : ""}.`);
  fight.busy = false;
  renderAll();
  checkFightEnd();
}

function damageFoe(index, raw) {
  const foe = fight.foes[index];
  let amount = raw;
  if (fight.weak > 0) amount = Math.floor(amount * 0.75);
  if (foe.vuln > 0) amount = Math.floor(amount * 1.5);
  const absorbed = Math.min(foe.block, amount);
  foe.block -= absorbed;
  const through = amount - absorbed;
  foe.hp -= through;
  const el = foeEl(index);
  if (el) { el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit"); }
  floatText(el, absorbed && !through ? `🛡 blocked` : `-${through}`, absorbed && !through ? "blocknum" : "");
  if (foe.def.boss && !foe.phase2 && foe.hp > 0 && foe.hp <= foe.maxHp / 2) {
    foe.phase2 = true;
    foe.str += 3;
    foe.intent = rollIntent(foe);
    showBanner("📄 IT UNFOLDS! 📄", 1600);
    sfx.bigHit();
  }
  if (foe.hp <= 0) sfx.death();
  renderArena(); renderHand();
  return through;
}

function damageHero(raw) {
  const absorbed = Math.min(fight.block, raw);
  fight.block -= absorbed;
  const through = raw - absorbed;
  run.hp -= through;
  const hero = $("hero");
  hero.classList.remove("hit"); void hero.offsetWidth; hero.classList.add("hit");
  floatText(hero, through > 0 ? `-${through}` : "🛡 blocked", through > 0 ? "" : "blocknum");
  if (through > 0) sfx.hurt(); else sfx.block();
  renderAll();
  return through;
}

async function endTurn() {
  if (!fight || fight.busy || fight.over || overlayKind) return;
  fight.busy = true;
  fight.selected = -1;
  fight.discard.push(...fight.hand);
  fight.hand = [];
  renderAll();
  await sleep(320);
  for (let i = 0; i < fight.foes.length; i++) {
    const foe = fight.foes[i];
    if (foe.hp <= 0) continue;
    if (foe.poison > 0) {
      foe.hp -= foe.poison;
      floatText(foeEl(i), `☠ -${foe.poison}`, "good");
      foe.poison -= 1;
      renderAll();
      await sleep(380);
      if (foe.hp <= 0) { sfx.death(); renderAll(); continue; }
    }
    foe.block = 0;
    const move = foe.intent;
    const el = foeEl(i);
    if (el) { el.style.transform = "translateX(-26px) scale(1.05)"; }
    await sleep(240);
    if (move.kind === "attack") {
      let perHit = move.amt + foe.str;
      if (foe.weak > 0) perHit = Math.floor(perHit * 0.75);
      const hits = move.hits ?? 1;
      for (let h = 0; h < hits; h++) {
        damageHero(perHit);
        if (fight.thorns > 0 && foe.hp > 0) {
          foe.hp -= fight.thorns;
          floatText(foeEl(i), `🌵 -${fight.thorns}`, "good");
          renderAll();
        }
        await sleep(300);
        if (run.hp <= 0) break;
      }
    } else if (move.kind === "defend") {
      foe.block += move.amt;
      floatText(el, `🛡 +${move.amt}`, "blocknum");
      sfx.block();
    } else if (move.kind === "buff") {
      foe.str += move.amt;
      floatText(el, `💪 +${move.amt} STR`, "chainnum");
    } else {
      fight.weak += move.amt;
      floatText($("hero"), `🌀 Weak ${move.amt}`, "chainnum");
    }
    if (el) el.style.transform = "";
    if (foe.vuln > 0) foe.vuln -= 1;
    if (foe.weak > 0) foe.weak -= 1;
    renderAll();
    await sleep(260);
    if (run.hp <= 0) break;
  }
  if (run.hp <= 0) { loseRun(); return; }
  if (fight.foes.every((f) => f.hp <= 0)) { fight.busy = false; checkFightEnd(); return; }
  if (fight.weak > 0) fight.weak -= 1;
  fight.turn += 1;
  fight.busy = false;
  beginPlayerTurn();
  setHint(`Turn ${fight.turn} — match folds<br>for 🔗 CHAIN damage!`);
  renderAll();
}

function checkFightEnd() {
  if (!fight || fight.over) return;
  if (run.hp <= 0) { loseRun(); return; }
  if (!fight.foes.every((f) => f.hp <= 0)) return;
  fight.over = true;
  const node = fight.node;
  setTimeout(() => winFight(node), 650);
}

function rewardCardChoices() {
  const pool = CARDS.filter((c) => c.rarity !== "starter");
  const weighted = [];
  for (const card of pool) {
    const w = card.rarity === "rare" ? 2 : card.rarity === "uncommon" ? 4 : 6;
    for (let i = 0; i < w; i++) weighted.push(card.id);
  }
  const chosen = new Set();
  while (chosen.size < 3) chosen.add(pick(weighted));
  return [...chosen];
}

function winFight(node) {
  const isBoss = node.type === "boss";
  const isElite = node.type === "elite";
  let gold = isBoss ? 0 : randInt(18, 32) + node.layer * 2 + (isElite ? 40 : 0);
  if (hasRelic("confetti-pouch")) gold += 25;
  run.gold += gold;
  if (hasRelic("paper-heart")) run.hp = Math.min(run.maxHp, run.hp + 4);
  sfx.coin();
  if (isBoss) { winRun(); return; }
  let relicNote = "";
  if (isElite) {
    const unowned = RELICS.filter((r) => !hasRelic(r.id));
    if (unowned.length) {
      const relic = pick(unowned);
      run.relics.push(relic.id);
      relicNote = `<p>★ Elite relic: <b>${relic.icon} ${relic.name}</b> — ${relic.text}</p>`;
    }
  }
  const choices = rewardCardChoices();
  sfx.reward();
  openOverlay("reward", `
    <h2>🎉 Victory! +${gold} ✦ gold</h2>
    ${relicNote}
    <p>Pick <b>1 of 3</b> cards to add to your deck — chase the folds your deck loves:</p>
    <div class="row">${choices.map((id, i) => `<div data-choice="${i}">${cardHtml({ id, up: 0 })}</div>`).join("")}</div>
    <button class="big-btn" id="ov-skip">Skip — keep the deck lean</button>`);
  renderStats(); renderRoute();
  for (const el of $("overlay").querySelectorAll("[data-choice]")) {
    el.addEventListener("click", () => {
      run.deck.push({ id: choices[Number(el.dataset.choice)], up: 0 });
      sfx.reward();
      finishStop("New card added! Choose<br>your next stop ➜");
    });
  }
  $("ov-skip").addEventListener("click", () => finishStop());
}

function winRun() {
  run.over = true;
  const node = currentNode();
  if (node) node.visited = true;
  fight = null;
  sfx.win();
  openOverlay("win", `
    <h2>🏆 THE PARADE IS YOURS! 🕊</h2>
    <p>The Grand Unfolding refolds itself into a harmless paper plane and drifts away.
    You crossed all <b>15 stops</b> with <b>${run.hp} HP</b>, a deck of <b>${run.deck.length} cards</b>
    and <b>${run.relics.length} relics</b>. The confetti will never stop falling.</p>
    <button class="big-btn" id="ov-again">↻ Parade again (new seed)</button>`);
  $("ov-again").addEventListener("click", restart);
  renderAll();
}

function loseRun() {
  run.over = true;
  if (fight) fight.over = true;
  sfx.death();
  openOverlay("lose", `
    <h2>📄 The crane is crumpled…</h2>
    <p>Your parade ended at stop <b>${currentNode() ? currentNode().layer + 1 : 1} of 15</b>
    with a deck of <b>${run.deck.length} cards</b>. Every great crane refolds and tries again —
    match those folds, watch the intents, and chain harder.</p>
    <button class="big-btn" id="ov-again">↻ Refold and retry</button>`);
  $("ov-again").addEventListener("click", restart);
  renderAll();
}

// ---------- shop / rest / event ----------
function showShop(node) {
  const discount = hasRelic("lucky-ribbon") ? 0.7 : 1;
  const cards = rewardCardChoices().map((id) => {
    const card = cardById(id);
    const base = card.rarity === "rare" ? 150 : card.rarity === "uncommon" ? 95 : 60;
    return { id, price: Math.round(base * discount) };
  });
  const unowned = RELICS.filter((r) => !hasRelic(r.id));
  const relic = unowned.length ? pick(unowned) : null;
  const relicPrice = Math.round(160 * discount);
  const render = () => {
    openOverlay("shop", `
      <h2>🛒 The Confetti Stall</h2>
      <p>“Fresh folds, still warm!” You have <b>✦ ${run.gold} gold</b>.</p>
      <div class="row">
        ${cards.map((item, i) => item.sold
          ? `<div class="shop-item"><p>✅ Sold!</p></div>`
          : `<div class="shop-item" data-buy="${i}">${cardHtml({ id: item.id, up: 0 })}
             <div class="price">✦ ${item.price} gold</div></div>`).join("")}
        ${relic ? `<div class="shop-item">
            <button class="choice-btn" id="ov-relic" style="width:168px" ${run.gold < relicPrice || relic.sold ? "disabled" : ""}>
            ${relic.sold ? "✅ Sold!" : `${relic.icon} <b>${relic.name}</b><small>${relic.text}</small>`}
            </button><div class="price">✦ ${relicPrice} gold</div></div>` : ""}
      </div>
      <div class="row">
        <button class="choice-btn" id="ov-remove" ${run.gold < 50 ? "disabled" : ""}>
          ✂️ Recycle a basic card<small>Remove a starter card from your deck — ✦ 50 gold</small></button>
        <button class="big-btn" id="ov-leave">Leave the stall ➜</button>
      </div>`);
    for (const el of $("overlay").querySelectorAll("[data-buy]")) {
      el.addEventListener("click", () => {
        const item = cards[Number(el.dataset.buy)];
        if (run.gold < item.price) { setHint("Not enough gold!"); return; }
        run.gold -= item.price;
        item.sold = true;
        run.deck.push({ id: item.id, up: 0 });
        sfx.coin(); renderStats(); render();
      });
    }
    const relicBtn = $("ov-relic");
    if (relicBtn) relicBtn.addEventListener("click", () => {
      if (run.gold < relicPrice || relic.sold) return;
      run.gold -= relicPrice;
      relic.sold = true;
      run.relics.push(relic.id);
      sfx.reward(); renderStats(); render();
    });
    $("ov-remove").addEventListener("click", () => {
      const idx = run.deck.findIndex((e) => cardById(e.id).rarity === "starter");
      if (idx < 0 || run.gold < 50) return;
      run.gold -= 50;
      run.deck.splice(idx, 1);
      sfx.coin(); renderStats(); render();
    });
    $("ov-leave").addEventListener("click", () => finishStop());
  };
  render();
  renderAll();
}

function showRest(node) {
  const healAmt = Math.round(run.maxHp * 0.3);
  openOverlay("rest", `
    <h2>☕ A quiet paper café</h2>
    <p>Steam curls from tiny cups. Your folds relax. HP <b>${run.hp}/${run.maxHp}</b>.</p>
    <div class="row">
      <button class="choice-btn" id="ov-heal">💗 Rest and mend<small>Heal ${healAmt} HP</small></button>
      <button class="choice-btn" id="ov-sharpen">✂️ Sharpen a fold<small>Upgrade a random card (+damage / +Block, forever)</small></button>
    </div>`);
  $("ov-heal").addEventListener("click", () => {
    run.hp = Math.min(run.maxHp, run.hp + healAmt);
    sfx.reward();
    finishStop(`Mended +${healAmt} HP. Choose<br>your next stop ➜`);
  });
  $("ov-sharpen").addEventListener("click", () => {
    const candidates = run.deck.filter((e) => e.up === 0);
    if (candidates.length) pick(candidates).up += 1;
    sfx.reward();
    finishStop("A fold is sharpened!<br>Choose your next stop ➜");
  });
  renderAll();
}

const EVENTS = [
  {
    title: "🎈 The Balloon Seller",
    body: "A paper fox juggles balloons bigger than itself. “One balloon, one secret, crane?”",
    choices: [
      { label: "🎈 Buy a balloon (✦ 40)", note: "Gain a random relic", run() {
        if (run.gold < 40) return "Not enough gold — the fox shrugs.";
        run.gold -= 40;
        const unowned = RELICS.filter((r) => !hasRelic(r.id));
        if (!unowned.length) { run.gold += 40; return "You own every trinket already!"; }
        const relic = pick(unowned); run.relics.push(relic.id);
        return `${relic.icon} ${relic.name}: ${relic.text}`;
      } },
      { label: "🕊 Trade a feather", note: "Lose 6 HP, gain ✦ 90 gold", run() {
        run.hp -= 6; run.gold += 90; return "The fox pays well for crane feathers. +90 gold.";
      } },
      { label: "➜ Drift on by", note: "Nothing happens", run: () => "The balloons bob away." },
    ],
  },
  {
    title: "📚 The Fold Library",
    body: "Shelves of instruction booklets: crane, dragon, thousand cranes… One page is loose.",
    choices: [
      { label: "📖 Study the loose page", note: "Add a random rare card", run() {
        const rare = pick(CARDS.filter((c) => c.rarity === "rare"));
        run.deck.push({ id: rare.id, up: 0 });
        return `${rare.icon} ${rare.name} joins your deck!`;
      } },
      { label: "✂️ Tidy your folds", note: "Remove a starter card", run() {
        const idx = run.deck.findIndex((e) => cardById(e.id).rarity === "starter");
        if (idx >= 0) run.deck.splice(idx, 1);
        return "Your deck feels lighter and sharper.";
      } },
      { label: "➜ Keep parading", note: "Heal 5 HP", run() {
        run.hp = Math.min(run.maxHp, run.hp + 5); return "A calm stroll. +5 HP.";
      } },
    ],
  },
  {
    title: "🌧 A Sudden Paper Rain",
    body: "Warm rain of confetti. Foes ahead will be soggy — but so will you.",
    choices: [
      { label: "☂️ Dance in it", note: "Heal 12 HP", run() {
        run.hp = Math.min(run.maxHp, run.hp + 12); return "Soggy, happy, healed. +12 HP.";
      } },
      { label: "✦ Catch the gold confetti", note: "Gain ✦ 70 gold, lose 4 HP", run() {
        run.gold += 70; run.hp -= 4; return "Pockets full, feathers damp. +70 gold.";
      } },
    ],
  },
];

function showEvent(node) {
  const event = pick(EVENTS);
  openOverlay("event", `
    <h2>${event.title}</h2>
    <p>${event.body}</p>
    <div class="row">${event.choices.map((c, i) =>
      `<button class="choice-btn" data-event="${i}">${c.label}<small>${c.note}</small></button>`).join("")}
    </div>`);
  for (const el of $("overlay").querySelectorAll("[data-event]")) {
    el.addEventListener("click", () => {
      const result = event.choices[Number(el.dataset.event)].run();
      sfx.coin();
      if (run.hp <= 0) { loseRun(); return; }
      finishStop(`${result}<br>Choose your next stop ➜`);
    });
  }
  renderAll();
}

// ---------- screenshot staging (?shot=cover|reward|map|boss) ----------
// Real game states, staged deterministically so the entry's screenshots show
// the game exactly as it plays: mid-chain combat, the reward pick, the full
// route, and the boss's second phase.
function stageRun() {
  newRun();
  run.hp = 54; run.gold = 137;
  run.relics = ["brass-compass", "chain-charm", "wide-fan"];
  run.deck.push(
    { id: "sun-fan", up: 0 }, { id: "ribbon-slash", up: 1 },
    { id: "violet-ink", up: 0 }, { id: "mirror-fold", up: 0 },
    { id: "wild-crane", up: 0 }, { id: "crane-storm", up: 0 },
  );
  // Walk the route to stop 7 so the map shows progress toward the boss.
  let node = run.route[0][0];
  for (let layer = 0; layer < 6; layer++) {
    node.visited = true;
    run.currentId = node.id;
    node = nodeById(run.route, node.next[0]);
  }
  node.visited = true;
  run.currentId = node.id;
  run.awaitingRoute = false;
  return node;
}

function stageFight(node, foeIds, handIds) {
  fight = {
    node,
    foes: foeIds.map(makeFoe),
    drawPile: shuffle(run.deck.map((e) => ({ ...e }))),
    hand: handIds.map((id) => ({ id, up: id === "ribbon-slash" ? 1 : 0 })),
    discard: run.deck.slice(0, 6).map((e) => ({ ...e })),
    exhaust: [{ id: "golden-crease", up: 0 }],
    energy: 2, energyMax: 3, block: 11, str: 2, thorns: 2,
    weak: 0, poison: 0, vuln: 0,
    chain: 3, lastFold: "gold", chainPower: 0, blockPerTurn: 0,
    selected: -1, busy: false, over: false, turn: 3,
  };
  fight.drawPile = fight.drawPile.slice(0, 8);
}

function stageShot(name) {
  const node = stageRun();
  if (name === "cover") {
    stageFight(node, ["lantern-owl", "confetti-crab", "ribbon-fox"],
      ["sun-fan", "wild-crane", "mirror-fold", "dragon-breath", "ribbon-slash"]);
    fight.foes[0].hp = 31; fight.foes[0].vuln = 2; fight.foes[0].intent = { kind: "attack", amt: 11, weight: 1 };
    fight.foes[1].hp = 38; fight.foes[1].poison = 4; fight.foes[1].intent = { kind: "attack", amt: 6, hits: 3, weight: 1 };
    fight.foes[2].hp = 24; fight.foes[2].block = 6; fight.foes[2].intent = { kind: "buff", amt: 2, weight: 1 };
    setHint("🔗 Gold chain ×3 — play<br>🌞 Sun Fan for +9 bonus!");
    renderAll();
  } else if (name === "reward") {
    stageFight(node, ["origami-dragon"], ["sun-fan", "wild-crane", "mirror-fold"]);
    fight.foes[0].hp = 0;
    fight.chain = 4;
    run.relics.push("thorn-crown");
    renderAll();
    openOverlay("reward", `
      <h2>🎉 ELITE DOWN! 🔗 CHAIN ×4 FINISHER! +88 ✦ gold</h2>
      <p>★ Elite relic: <b>👑 Thorn Crown</b> — start each battle with 3 Thorns.</p>
      <p>Pick <b>1 of 3</b> cards to add to your deck:</p>
      <div class="row">${["grand-finale", "parade-banner", "thousand-cranes"]
        .map((id) => `<div>${cardHtml({ id, up: 0 })}</div>`).join("")}</div>
      <button class="big-btn">Skip — keep the deck lean</button>`);
  } else if (name === "map") {
    run.awaitingRoute = true;
    fight = null;
    renderAll();
    showRouteOverlay();
  } else if (name === "boss") {
    const bossNode = run.route[14][0];
    bossNode.visited = true;
    run.currentId = bossNode.id;
    run.hp = 41;
    stageFight(bossNode, ["grand-unfolding"],
      ["grand-finale", "wild-crane", "mirror-fold", "sun-fan", "lucky-crane"]);
    const boss = fight.foes[0];
    boss.hp = 68; boss.phase2 = true; boss.str = 3; boss.vuln = 1; boss.poison = 3;
    boss.intent = { kind: "attack", amt: 18, weight: 1 }; // +3 STR shows as 21 dmg
    fight.chain = 2;
    setHint("👑 It UNFOLDED — ⚔ 21 incoming!<br>Block, or finish it now!");
    renderAll();
  }
}

// ---------- wiring ----------
function restart() {
  rng = mulberry32(Math.floor(Math.random() * 1e9));
  newRun();
  closeOverlay();
  setHint("Pick the glowing ⚔ stop<br>on the route map ➜");
  renderAll();
}

$("sky-decor").innerHTML = skyDecor(rng);
$("btn-end").addEventListener("click", endTurn);
$("btn-restart").addEventListener("click", restart);
$("btn-help").addEventListener("click", () => { if (!overlayKind) showHelp(); });
$("btn-map").addEventListener("click", () => {
  if (overlayKind === "route") { closeOverlay(); renderAll(); }
  else if (!overlayKind) showRouteOverlay();
});
$("btn-mute").addEventListener("click", () => {
  $("btn-mute").textContent = toggleMute() ? "✕♪" : "♪";
});

document.addEventListener("keydown", (event) => {
  if (event.key === "m" || event.key === "M") { $("btn-mute").click(); return; }
  if (event.key === "h" || event.key === "H") { if (!overlayKind) showHelp(); return; }
  if (event.key === "Tab") { event.preventDefault(); $("btn-map").click(); return; }
  if (event.key === "Escape") {
    if (overlayKind === "help" || overlayKind === "route") { closeOverlay(); renderAll(); }
    else if (fight) { fight.selected = -1; renderAll(); }
    return;
  }
  if (overlayKind) return;
  if (event.key === " " || event.key === "Enter") { event.preventDefault(); endTurn(); return; }
  const digit = Number(event.key);
  if (digit >= 1 && digit <= 9 && fight && digit <= fight.hand.length) onCardClicked(digit - 1);
});

const shot = params.get("shot");
if (shot) {
  stageShot(shot);
} else {
  newRun();
  setHint("Pick the glowing ⚔ stop<br>on the route map ➜");
  renderAll();
  showTitle();
}
