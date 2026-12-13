// Ten origami foes of the parade, from paper frog to the Grand Unfolding.
// Each foe telegraphs its next move as an INTENT (icon + number) so the player
// plans around it: ⚔ attack, 🛡 defend, 💪 buff, 🌀 debuff, ⚔×N multi-hit.
// `art` names the folded-paper shape drawn by art.js; `palette` is
// [main, shade, highlight, accent]. Elites and the boss hit harder and the
// boss UNFOLDS into a second phase at half health.

export const FOES = [
  {
    id: "paper-frog", name: "Paper Frog", art: "frog", hp: [24, 30], tier: 1,
    palette: ["#57c84b", "#2f8f3a", "#b8f09a", "#ffd23e"],
    moves: [
      { kind: "attack", amt: 7, weight: 3 },
      { kind: "attack", amt: 4, hits: 2, weight: 2 },
      { kind: "defend", amt: 6, weight: 1 },
    ],
  },
  {
    id: "ribbon-fox", name: "Ribbon Fox", art: "fox", hp: [30, 38], tier: 1,
    palette: ["#f2762e", "#c2501a", "#ffc38a", "#fff3d6"],
    moves: [
      { kind: "attack", amt: 9, weight: 3 },
      { kind: "buff", amt: 2, weight: 1 },
      { kind: "attack", amt: 6, weight: 2 },
    ],
  },
  {
    id: "ink-beetle", name: "Ink Beetle", art: "beetle", hp: [34, 42], tier: 1,
    palette: ["#3a4fd8", "#24308f", "#8fa2ff", "#40e0d0"],
    moves: [
      { kind: "attack", amt: 8, weight: 2 },
      { kind: "defend", amt: 9, weight: 2 },
      { kind: "debuff", amt: 1, weight: 1 },
    ],
  },
  {
    id: "lantern-owl", name: "Parade Owl", art: "owl", hp: [36, 44], tier: 2,
    palette: ["#8a4fd8", "#5b2a86", "#c9a5ff", "#ffd23e"],
    moves: [
      { kind: "attack", amt: 11, weight: 3 },
      { kind: "debuff", amt: 2, weight: 1 },
      { kind: "attack", amt: 5, hits: 2, weight: 2 },
    ],
  },
  {
    id: "kite-turtle", name: "Kite Turtle", art: "turtle", hp: [48, 58], tier: 2,
    palette: ["#0e9aa7", "#076b75", "#7fe7f2", "#ff7b54"],
    moves: [
      { kind: "defend", amt: 12, weight: 2 },
      { kind: "attack", amt: 10, weight: 3 },
      { kind: "buff", amt: 2, weight: 1 },
    ],
  },
  {
    id: "confetti-crab", name: "Confetti Crab", art: "crab", hp: [42, 52], tier: 2,
    palette: ["#e0214f", "#a31236", "#ff8fab", "#ffd23e"],
    moves: [
      { kind: "attack", amt: 6, hits: 3, weight: 2 },
      { kind: "attack", amt: 13, weight: 2 },
      { kind: "defend", amt: 8, weight: 1 },
    ],
  },
  {
    id: "paper-tiger", name: "Paper Tiger", art: "tiger", hp: [56, 66], tier: 3,
    palette: ["#f5a623", "#c4740a", "#ffd98a", "#241436"],
    moves: [
      { kind: "attack", amt: 15, weight: 3 },
      { kind: "attack", amt: 8, hits: 2, weight: 2 },
      { kind: "buff", amt: 3, weight: 1 },
    ],
  },
  {
    id: "crane-duelist", name: "Crane Duelist", art: "crane", hp: [52, 62], tier: 3,
    palette: ["#f2f6ff", "#b9c8e8", "#ffffff", "#e0214f"],
    moves: [
      { kind: "attack", amt: 12, weight: 3 },
      { kind: "defend", amt: 10, weight: 1 },
      { kind: "attack", amt: 7, hits: 2, weight: 2 },
    ],
  },
  {
    id: "origami-dragon", name: "Origami Dragon", art: "dragon", hp: [78, 92], tier: 4, elite: true,
    palette: ["#12b76a", "#0a7a45", "#7bf0b2", "#ffd23e"],
    moves: [
      { kind: "attack", amt: 17, weight: 3 },
      { kind: "attack", amt: 9, hits: 2, weight: 2 },
      { kind: "buff", amt: 3, weight: 1 },
      { kind: "defend", amt: 12, weight: 1 },
    ],
  },
  {
    id: "grand-unfolding", name: "THE GRAND UNFOLDING", art: "boss", hp: [150, 150], tier: 5, boss: true,
    palette: ["#c2187a", "#7b1e8f", "#ff8fab", "#ffd23e"],
    moves: [
      { kind: "attack", amt: 16, weight: 3 },
      { kind: "attack", amt: 8, hits: 3, weight: 2 },
      { kind: "debuff", amt: 2, weight: 1 },
      { kind: "defend", amt: 14, weight: 1 },
    ],
    phase2Moves: [
      { kind: "attack", amt: 21, weight: 3 },
      { kind: "attack", amt: 10, hits: 3, weight: 2 },
      { kind: "buff", amt: 3, weight: 1 },
    ],
  },
];

export const foeById = (id) => FOES.find((f) => f.id === id);

/** Encounter table by parade depth: which foes can appear, and how many. */
export function encounterFor(depth, elite, rng) {
  if (elite) return ["origami-dragon"];
  const pool = FOES.filter((f) => !f.elite && !f.boss && f.tier <= 1 + Math.floor(depth / 4));
  const pick = () => pool[Math.floor(rng() * pool.length)].id;
  const count = depth < 2 ? 2 : rng() < 0.45 ? 3 : 2;
  return Array.from({ length: count }, pick);
}

export function intentLabel(move, strength) {
  const amt = move.amt + (move.kind === "attack" ? strength : 0);
  if (move.kind === "attack") return move.hits > 1 ? `⚔️ ${amt}×${move.hits} dmg` : `⚔️ ${amt} dmg`;
  if (move.kind === "defend") return `🛡 ${amt} block`;
  if (move.kind === "buff") return `💪 +${amt} STR`;
  return `🌀 Weak ${amt}`;
}

export function intentClass(move) {
  if (move.kind === "attack") return "intent";
  if (move.kind === "buff") return "intent buff";
  return "intent calm";
}
