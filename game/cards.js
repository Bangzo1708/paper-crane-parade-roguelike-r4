// The 32 parade cards and 8 relics. Every card carries a FOLD colour:
// play a card whose fold matches the previous card's fold and the FOLD CHAIN
// grows — chained attacks hit harder, and some cards feed on the chain.
// Effect fields are read by the combat engine in game.js:
//   dmg/hits/aoe  damage (aoe hits every foe)      block   gain Block
//   draw/energy   draw cards / gain energy         heal    restore HP
//   poison/vuln/weak  statuses on the target       str     Strength (battle)
//   thorns        reflect damage (battle)          exhaust leaves the battle
//   chainDmg      +damage per chain level above 1  chainBlock  +Block per level
//   power         a lasting battle effect named by `powerKind`

export const FOLDS = {
  crimson: { label: "Crimson fold", color: "#e0214f", icon: "🔺" },
  teal: { label: "Teal fold", color: "#0e9aa7", icon: "🔷" },
  gold: { label: "Gold fold", color: "#e8a00c", icon: "⭐" },
  violet: { label: "Violet fold", color: "#7b2fbf", icon: "🟣" },
  wild: { label: "Wild fold", color: "#ff7b54", icon: "🌈" },
};

export const CARDS = [
  { id: "paper-dart", name: "Paper Dart", icon: "✈️", fold: "crimson", cost: 1, type: "attack", rarity: "starter", dmg: 6, text: "Deal <b>6</b> damage." },
  { id: "fold-shield", name: "Fold Shield", icon: "🛡️", fold: "teal", cost: 1, type: "skill", rarity: "starter", block: 7, text: "Gain <b>7</b> Block." },
  { id: "crane-kick", name: "Crane Kick", icon: "🦩", fold: "gold", cost: 2, type: "attack", rarity: "starter", dmg: 12, text: "Deal <b>12</b> damage." },
  { id: "confetti-burst", name: "Confetti Burst", icon: "🎊", fold: "violet", cost: 1, type: "attack", rarity: "common", aoe: 4, text: "Deal <b>4</b> damage to ALL foes." },
  { id: "ribbon-slash", name: "Ribbon Slash", icon: "🎀", fold: "crimson", cost: 1, type: "attack", rarity: "common", dmg: 5, vuln: 1, text: "Deal <b>5</b>. Apply <b>1 Vulnerable</b>." },
  { id: "kite-guard", name: "Kite Guard", icon: "🪁", fold: "teal", cost: 1, type: "skill", rarity: "common", block: 5, draw: 1, text: "Gain <b>5</b> Block. Draw <b>1</b>." },
  { id: "golden-crease", name: "Golden Crease", icon: "✨", fold: "gold", cost: 0, type: "skill", rarity: "uncommon", energy: 1, draw: 1, exhaust: true, text: "Gain <b>1 Energy</b>. Draw <b>1</b>. Exhaust." },
  { id: "violet-ink", name: "Violet Ink", icon: "🖋️", fold: "violet", cost: 1, type: "skill", rarity: "common", poison: 5, text: "Apply <b>5 Poison</b>." },
  { id: "double-fold", name: "Double Fold", icon: "🎴", fold: "crimson", cost: 1, type: "attack", rarity: "common", dmg: 4, hits: 2, text: "Deal <b>4</b> damage <b>twice</b>." },
  { id: "paper-wall", name: "Paper Wall", icon: "🧱", fold: "teal", cost: 2, type: "skill", rarity: "common", block: 14, text: "Gain <b>14</b> Block." },
  { id: "sun-fan", name: "Sun Fan", icon: "🌞", fold: "gold", cost: 1, type: "attack", rarity: "uncommon", dmg: 7, chainDmg: 3, text: "Deal <b>7</b>. <b>+3</b> per chain level." },
  { id: "origami-owl", name: "Origami Owl", icon: "🦉", fold: "violet", cost: 1, type: "skill", rarity: "common", draw: 2, text: "Draw <b>2</b> cards." },
  { id: "crane-storm", name: "Crane Storm", icon: "🌪️", fold: "crimson", cost: 2, type: "attack", rarity: "uncommon", aoe: 8, text: "Deal <b>8</b> damage to ALL foes." },
  { id: "turtle-shell", name: "Turtle Shell", icon: "🐢", fold: "teal", cost: 1, type: "skill", rarity: "uncommon", block: 8, thorns: 2, text: "Gain <b>8</b> Block and <b>2 Thorns</b>." },
  { id: "festival-drum", name: "Festival Drum", icon: "🥁", fold: "gold", cost: 1, type: "power", rarity: "uncommon", str: 2, text: "Gain <b>2 Strength</b> this battle." },
  { id: "ink-serpent", name: "Ink Serpent", icon: "🐍", fold: "violet", cost: 2, type: "attack", rarity: "uncommon", dmg: 9, poison: 3, text: "Deal <b>9</b>. Apply <b>3 Poison</b>." },
  { id: "razor-ribbon", name: "Razor Ribbon", icon: "✂️", fold: "crimson", cost: 0, type: "attack", rarity: "common", dmg: 4, text: "Deal <b>4</b> damage. Costs <b>0</b>!" },
  { id: "umbrella-fold", name: "Umbrella Fold", icon: "☂️", fold: "teal", cost: 1, type: "skill", rarity: "common", block: 6, weak: 1, text: "Gain <b>6</b> Block. Apply <b>1 Weak</b>." },
  { id: "lucky-crane", name: "Lucky Crane", icon: "🍀", fold: "gold", cost: 1, type: "skill", rarity: "rare", heal: 6, draw: 1, exhaust: true, text: "Heal <b>6</b> HP. Draw <b>1</b>. Exhaust." },
  { id: "midnight-fold", name: "Midnight Fold", icon: "🌙", fold: "violet", cost: 1, type: "skill", rarity: "uncommon", weak: 2, vuln: 1, text: "Apply <b>2 Weak</b> and <b>1 Vulnerable</b>." },
  { id: "dragon-breath", name: "Dragon Breath", icon: "🐉", fold: "crimson", cost: 3, type: "attack", rarity: "rare", dmg: 21, text: "Deal <b>21</b> damage!" },
  { id: "glacier-paper", name: "Glacier Paper", icon: "🧊", fold: "teal", cost: 2, type: "skill", rarity: "uncommon", block: 10, draw: 2, text: "Gain <b>10</b> Block. Draw <b>2</b>." },
  { id: "parade-banner", name: "Parade Banner", icon: "🚩", fold: "gold", cost: 2, type: "power", rarity: "rare", powerKind: "chainPower", powerAmt: 2, text: "Chain bonus damage <b>+2</b> this battle." },
  { id: "poison-crane", name: "Poison Crane", icon: "☠️", fold: "violet", cost: 1, type: "attack", rarity: "common", dmg: 5, poison: 2, text: "Deal <b>5</b>. Apply <b>2 Poison</b>." },
  { id: "thousand-cranes", name: "Thousand Cranes", icon: "🕊️", fold: "crimson", cost: 2, type: "attack", rarity: "rare", dmg: 4, hits: 3, text: "Deal <b>4</b> damage <b>3 times</b>." },
  { id: "mirror-fold", name: "Mirror Fold", icon: "🪞", fold: "teal", cost: 1, type: "skill", rarity: "uncommon", block: 6, chainBlock: 4, text: "Gain <b>6</b> Block. <b>+4</b> per chain level." },
  { id: "sunbeam-fan", name: "Sunbeam Fan", icon: "🔆", fold: "gold", cost: 1, type: "attack", rarity: "uncommon", aoe: 5, aoeVuln: 1, text: "Deal <b>5</b> to ALL. ALL gain <b>Vulnerable</b>." },
  { id: "dream-fold", name: "Dream Fold", icon: "💭", fold: "violet", cost: 0, type: "skill", rarity: "uncommon", draw: 2, exhaust: true, text: "Draw <b>2</b>. Exhaust. Costs <b>0</b>!" },
  { id: "tiger-pounce", name: "Tiger Pounce", icon: "🐯", fold: "crimson", cost: 2, type: "attack", rarity: "uncommon", dmg: 13, vuln: 2, text: "Deal <b>13</b>. Apply <b>2 Vulnerable</b>." },
  { id: "paper-armor", name: "Paper Armor", icon: "🦺", fold: "teal", cost: 2, type: "power", rarity: "rare", powerKind: "blockPerTurn", powerAmt: 4, text: "Gain <b>4 Block</b> every turn." },
  { id: "grand-finale", name: "Grand Finale", icon: "🎆", fold: "gold", cost: 3, type: "attack", rarity: "rare", aoe: 12, chainDmg: 4, exhaust: true, text: "Deal <b>12</b> to ALL, <b>+4</b> per chain level. Exhaust." },
  { id: "wild-crane", name: "Wild Crane", icon: "🌈", fold: "wild", cost: 1, type: "attack", rarity: "rare", dmg: 8, block: 5, text: "<b>Wild fold:</b> chains with anything. Deal <b>8</b>, +<b>5</b> Block." },
];

export const cardById = (id) => CARDS.find((c) => c.id === id);

export const STARTER_DECK = [
  "paper-dart", "paper-dart", "paper-dart", "paper-dart",
  "fold-shield", "fold-shield", "fold-shield", "fold-shield",
  "crane-kick", "confetti-burst",
];

export const RELICS = [
  { id: "brass-compass", name: "Brass Compass", icon: "🧭", text: "Start each battle with 6 Block." },
  { id: "confetti-pouch", name: "Confetti Pouch", icon: "👝", text: "Gain 25 gold after every battle." },
  { id: "extra-crease", name: "Extra Crease", icon: "🔋", text: "+1 Energy every turn." },
  { id: "paper-heart", name: "Paper Heart", icon: "💗", text: "Heal 4 HP after every battle." },
  { id: "chain-charm", name: "Chain Charm", icon: "🔗", text: "Chain bonus damage +1." },
  { id: "wide-fan", name: "Wide Fan", icon: "🌀", text: "Draw 1 extra card each turn." },
  { id: "thorn-crown", name: "Thorn Crown", icon: "👑", text: "Start each battle with 3 Thorns." },
  { id: "lucky-ribbon", name: "Lucky Ribbon", icon: "🎗️", text: "Shop cards cost 30% less." },
];

export const relicById = (id) => RELICS.find((r) => r.id === id);
