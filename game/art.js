// Folded-paper creature art, drawn as faceted SVG polygons — every foe is a
// sheet of coloured paper creased into an animal, ink-outlined like a sticker.
// No images, no network: the shapes below are the whole bestiary.

const INK = "#241436";
const poly = (pts, fill, extra = "") =>
  `<polygon points="${pts}" fill="${fill}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" ${extra}/>`;
const circ = (cx, cy, r, fill) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="3.5"/>`;
const eye = (cx, cy, r = 5) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` +
  `<circle cx="${cx + 1}" cy="${cy}" r="${r * 0.45}" fill="${INK}"/>`;
const line = (x1, y1, x2, y2, w = 5, color = INK) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;

function craneArt([main, shade, light, accent]) {
  return [
    poly("100,150 58,96 100,74 142,96", main),                    // body diamond
    poly("100,74 58,96 100,150", shade),                         // body fold
    poly("96,84 18,18 66,92", light),                           // left wing up
    poly("104,84 182,18 134,92", light),                        // right wing up
    poly("96,84 40,44 66,92", main),
    poly("104,84 160,44 134,92", main),
    poly("100,78 128,30 140,40 112,84", main),                   // neck
    poly("128,30 158,22 142,44 140,40", light),                  // head
    poly("156,24 182,30 158,38", accent),                        // beak
    poly("100,150 70,172 96,158", shade),                        // tail fold
    line(92, 150, 86, 174), line(110, 150, 116, 174),
    eye(140, 34, 4.5),
  ].join("");
}

function frogArt([main, shade, light, accent]) {
  return [
    poly("34,140 14,164 58,164 52,140", shade),                  // feet
    poly("166,140 186,164 142,164 148,140", shade),
    poly("100,44 162,66 172,124 138,158 62,158 28,124 38,66", main), // body
    poly("100,44 162,66 172,124 100,158", shade),                // fold shade
    poly("62,112 138,112 128,152 72,152", light),                // belly
    circ(64, 48, 19, light), circ(136, 48, 19, light),           // eye bumps
    eye(64, 48, 8), eye(136, 48, 8),
    poly("74,88 126,88 100,104", accent),                        // grin fold
    circ(48, 96, 9, "#ff8fab"), circ(152, 96, 9, "#ff8fab"),     // cheeks
  ].join("");
}

function foxArt([main, shade, light, accent]) {
  return [
    poly("150,96 196,60 188,132 148,148", shade),                // big tail
    poly("188,132 196,60 172,96", accent),
    poly("52,150 66,104 128,104 142,150", main),                 // body
    poly("97,150 66,104 97,104", shade),
    poly("44,26 74,58 40,74", main),                            // left ear
    poly("150,26 120,58 154,74", main),                         // right ear
    poly("50,34 68,56 48,66", accent), poly("144,34 126,56 146,66", accent),
    poly("97,44 148,66 128,118 97,134 66,118 46,66", main),      // head
    poly("97,44 148,66 128,118 97,134", shade),
    poly("72,104 122,104 97,136", light),                        // muzzle
    circ(97, 122, 7, INK),
    eye(72, 82, 6), eye(122, 82, 6),
    line(66, 150, 60, 170), line(128, 150, 134, 170),
  ].join("");
}

function beetleArt([main, shade, light, accent]) {
  return [
    line(46, 108, 16, 128, 7), line(50, 132, 24, 158, 7),
    line(154, 108, 184, 128, 7), line(150, 132, 176, 158, 7),
    line(58, 84, 30, 66, 7), line(142, 84, 170, 66, 7),
    poly("100,34 152,58 162,120 132,160 68,160 38,120 48,58", main), // shell
    poly("100,34 152,58 162,120 132,160 100,160", shade),
    line(100, 40, 100, 158, 4),
    poly("62,76 92,66 92,96 64,104", light),                     // shell facets
    poly("138,76 108,66 108,96 136, 104", accent),
    poly("70,116 92,108 92,134 72,140", accent),
    poly("130,116 108,108 108,134 128,140", light),
    poly("100,36 84,8 100,18 116,8", accent),                    // horn crest
    eye(78, 52, 6), eye(122, 52, 6),
  ].join("");
}

function owlArt([main, shade, light, accent]) {
  return [
    poly("48,58 14,96 44,132", shade),                          // wings
    poly("152,58 186,96 156,132", shade),
    poly("100,26 154,48 162,118 132,162 68,162 38,118 46,48", main),
    poly("100,26 154,48 162,118 132,162 100,162", shade),
    poly("52,30 70,52 44,58", main), poly("148,30 130,52 156,58", main), // ear tufts
    poly("66,104 134,104 124,154 76,154", light),                // belly
    circ(74, 74, 21, "#fff"), circ(126, 74, 21, "#fff"),
    eye(74, 74, 10), eye(126, 74, 10),
    poly("88,92 112,92 100,108", accent),                        // beak
    line(80, 162, 74, 176), line(120, 162, 126, 176),
  ].join("");
}

function turtleArt([main, shade, light, accent]) {
  return [
    poly("30,138 8,158 44,162", shade), poly("170,138 192,158 156,162", shade),
    poly("100,40 164,66 178,124 146,156 54,156 22,124 36,66", main), // shell dome
    poly("100,40 164,66 178,124 146,156 100,156", shade),
    poly("100,58 134,76 126,116 100,130 74,116 66,76", light),   // shell plate
    poly("100,58 134,76 126,116 100,130", accent),
    poly("52,92 66,76 74,116 58,132", light),
    poly("148,92 134,76 126,116 142,132", light),
    circ(100, 30, 20, light),                                    // head
    eye(92, 28, 5), eye(108, 28, 5),
    poly("88,42 112,42 100,52", accent),
  ].join("");
}

function crabArt([main, shade, light, accent]) {
  return [
    line(44, 122, 14, 146, 8, shade), line(48, 140, 26, 166, 8, shade),
    line(156, 122, 186, 146, 8, shade), line(152, 140, 174, 166, 8, shade),
    poly("38,88 8,52 44,34 62,70", main),                       // left claw
    poly("162,88 192,52 156,34 138,70", main),                   // right claw
    poly("24,58 44,40 52,66", accent), poly("176,58 156,40 148,66", accent),
    poly("100,62 156,78 166,128 134,158 66,158 34,128 44,78", main), // body
    poly("100,62 156,78 166,128 134,158 100,158", shade),
    poly("66,104 134,104 122,146 78,146", light),
    line(82, 66, 76, 40, 6), line(118, 66, 124, 40, 6),          // eye stalks
    eye(76, 36, 8), eye(124, 36, 8),
    poly("82,120 118,120 100,134", accent),
  ].join("");
}

function tigerArt([main, shade, light, accent]) {
  return [
    poly("146,110 192,84 186,140 146,152", shade),               // tail
    poly("54,152 68,108 130,108 144,152", main),
    circ(56, 44, 17, main), circ(144, 44, 17, main),             // ears
    circ(56, 44, 8, light), circ(144, 44, 8, light),
    poly("100,34 152,56 156,112 126,146 74,146 44,112 48,56", main), // head
    poly("100,34 152,56 156,112 126,146 100,146", shade),
    poly("70,112 130,112 118,144 82,144", light),                // muzzle
    poly("88,120 112,120 100,134", "#e0214f"),
    eye(74, 86, 7), eye(126, 86, 7),
    line(58, 62, 76, 72, 6, accent), line(142, 62, 124, 72, 6, accent), // stripes
    line(52, 92, 70, 96, 6, accent), line(148, 92, 130, 96, 6, accent),
    line(92, 40, 92, 58, 6, accent), line(108, 40, 108, 58, 6, accent),
    line(68, 152, 62, 172), line(132, 152, 138, 172),
  ].join("");
}

function dragonArt([main, shade, light, accent], big = false) {
  const wing = big ? "96,80 6,6 30,96" : "94,84 22,26 44,100";
  const wing2 = big ? "104,80 194,6 170,96" : "106,84 178,26 156,100";
  return [
    poly(wing, shade), poly(wing2, shade),                       // wings
    poly("94,84 44,52 52,104", light), poly("106,84 156,52 148,104", light),
    poly("62,158 84,104 116,104 138,158 116,170 84,170", main),  // body
    poly("100,104 116,104 138,158 116,170 100,170", shade),
    poly("82,128 118,128 112,162 88,162", light),                // belly plates
    line(84, 140, 116, 140, 3.5), line(87, 152, 113, 152, 3.5),
    poly("100,34 140,52 132,96 100,108 68,96 60,52", main),      // head
    poly("100,34 140,52 132,96 100,108", shade),
    poly("70,44 52,14 84,32", accent), poly("130,44 148,14 116,32", accent), // horns
    poly("78,88 122,88 112,108 88,108", light),                  // jaw
    poly("86,90 94,90 90,102", "#fff"), poly("106,90 114,90 110,102", "#fff"), // fangs
    eye(82, 66, 7), eye(118, 66, 7),
    poly("100,30 88,8 100,16 112,8", accent),                    // crest
    line(72, 150, 52, 168, 8, shade), line(128, 150, 148, 168, 8, shade),
  ].join("");
}

function bossArt(palette) {
  const [main, shade, light, accent] = palette;
  return [
    poly("100,6 78,34 100,26 122,34", accent),                   // crown spikes
    dragonArt(palette, true),
    circ(100, 128, 15, accent),                                  // glowing core
    circ(100, 128, 8, "#fff3d6"),
    poly("30,150 58,128 62,160", shade), poly("170,150 142,128 138,160", shade),
    poly("100,170 84,150 116,150", main),
  ].join("");
}

const SHAPES = {
  crane: craneArt, frog: frogArt, fox: foxArt, beetle: beetleArt,
  owl: owlArt, turtle: turtleArt, crab: crabArt, tiger: tigerArt,
  dragon: (p) => dragonArt(p, false), boss: bossArt,
};

/** One folded-paper creature as an inline SVG string. */
export function creatureSvg(art, palette) {
  const draw = SHAPES[art] ?? craneArt;
  return `<svg viewBox="0 0 200 180" role="img" aria-label="${art}">${draw(palette)}</svg>`;
}

/** The hero: a white crane with a magenta scarf, palette fixed. */
export function heroSvg() {
  return creatureSvg("crane", ["#ffffff", "#ffd9e8", "#fff6e3", "#e0214f"]);
}

/** Confetti + bunting + paper hills for the arena sky. */
export function skyDecor(rng) {
  const colors = ["#e0214f", "#0e9aa7", "#ffd23e", "#7b2fbf", "#57c84b", "#ff7b54"];
  let html = "";
  for (let row = 0; row < 2; row++) {
    const y = row * 30 - 6;
    html += `<svg class="bunting" style="top:${y}px" viewBox="0 0 1080 46" preserveAspectRatio="none">`;
    html += `<path d="M0,2 Q270,44 540,10 T1080,2" fill="none" stroke="#241436" stroke-width="3"/>`;
    for (let i = 0; i < 18; i++) {
      const x = 24 + i * 60;
      const sag = 16 + Math.sin((i / 17) * Math.PI) * 16;
      html += `<polygon points="${x},${sag} ${x + 34},${sag + 2} ${x + 17},${sag + 30}" fill="${colors[(i + row * 3) % colors.length]}" stroke="#241436" stroke-width="2.5"/>`;
    }
    html += "</svg>";
  }
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(rng() * 98);
    const y = Math.floor(rng() * 62);
    const s = 5 + Math.floor(rng() * 7);
    const rot = Math.floor(rng() * 180);
    html += `<span class="confetti" style="left:${x}%;top:${y}%;width:${s}px;height:${s * 0.55}px;background:${colors[i % colors.length]};transform:rotate(${rot}deg)"></span>`;
  }
  html += `<div class="hill back"></div><div class="hill"></div>`;
  return html;
}
