// The parade route: 15 stops of branching paper streets, from the first
// battle at the bottom to THE GRAND UNFOLDING at the top. Node types:
// battle ⚔, elite ★, event ?, shop 🛒, rest ☕, boss 👑. The player picks a
// glowing reachable stop; every path ends at the boss, so the run always ends.

export const NODE_STYLE = {
  battle: { icon: "⚔️", fill: "#ff8fab", label: "Battle" },
  elite: { icon: "★", fill: "#ffd23e", label: "Elite" },
  event: { icon: "?", fill: "#c9a5ff", label: "Event" },
  shop: { icon: "🛒", fill: "#7bf0b2", label: "Shop" },
  rest: { icon: "☕", fill: "#8fe3ff", label: "Rest" },
  boss: { icon: "👑", fill: "#e0214f", label: "BOSS" },
};

const LAYER_SIZES = [1, 2, 2, 3, 2, 3, 2, 2, 3, 2, 2, 3, 2, 1, 1];

/** Build a fresh 15-stop route. `rng` is the run's seeded random source. */
export function buildRoute(rng) {
  const layers = [];
  let id = 0;
  for (let layer = 0; layer < LAYER_SIZES.length; layer++) {
    const size = LAYER_SIZES[layer];
    const nodes = [];
    for (let col = 0; col < size; col++) {
      nodes.push({
        id: id++,
        layer,
        col,
        cols: size,
        type: nodeTypeFor(layer, rng),
        next: [],
        visited: false,
      });
    }
    layers.push(nodes);
  }
  // Guarantee the interesting stops exist on every route.
  forceType(layers, 4, "shop", rng);
  forceType(layers, 6, "elite", rng);
  forceType(layers, 9, "event", rng);
  forceType(layers, 11, "elite", rng);
  layers[13][0].type = "rest";
  layers[14][0].type = "boss";
  // Connect each stop to the nearest one or two stops on the next street.
  for (let layer = 0; layer < layers.length - 1; layer++) {
    const here = layers[layer];
    const above = layers[layer + 1];
    for (const node of here) {
      const x = nodeX(node);
      const sorted = [...above].sort((a, b) => Math.abs(nodeX(a) - x) - Math.abs(nodeX(b) - x));
      node.next = [sorted[0].id];
      if (sorted[1] && rng() < 0.55) node.next.push(sorted[1].id);
    }
    // No orphan stops: every node above must be reachable from somewhere.
    for (const up of above) {
      if (!here.some((n) => n.next.includes(up.id))) {
        const nearest = [...here].sort(
          (a, b) => Math.abs(nodeX(a) - nodeX(up)) - Math.abs(nodeX(b) - nodeX(up)),
        )[0];
        nearest.next.push(up.id);
      }
    }
  }
  return layers;
}

function nodeTypeFor(layer, rng) {
  if (layer === 0) return "battle";
  if (layer >= 13) return layer === 14 ? "boss" : "rest";
  const roll = rng();
  if (layer >= 5 && roll < 0.1) return "elite";
  if (roll < 0.2) return "event";
  if (roll < 0.3) return "shop";
  if (roll < 0.4) return "rest";
  return "battle";
}

function forceType(layers, layer, type, rng) {
  const nodes = layers[layer];
  if (!nodes.some((n) => n.type === type)) {
    nodes[Math.floor(rng() * nodes.length)].type = type;
  }
}

/** Horizontal position of a node in a 180-wide viewBox. */
export function nodeX(node) {
  if (node.cols === 1) return 90;
  if (node.cols === 2) return node.col === 0 ? 48 : 132;
  return [30, 90, 150][node.col];
}

/** Vertical position: stop 1 at the bottom, the boss at the top. */
export function nodeY(node) {
  return 446 - node.layer * 29.5;
}

export function allNodes(layers) {
  return layers.flat();
}

export function nodeById(layers, id) {
  return allNodes(layers).find((n) => n.id === id);
}

/**
 * The route as SVG. `currentId` is where the crane stands (-1 before stop 1);
 * `reachable` is a Set of node ids the player may click next.
 */
export function routeSvg(layers, currentId, reachable, big = false) {
  const nodes = allNodes(layers);
  let svg = `<svg viewBox="0 0 180 462" ${big ? 'class="route-big"' : ""} role="img" aria-label="Parade route map">`;
  for (const node of nodes) {
    for (const nextId of node.next) {
      const up = nodeById(layers, nextId);
      const walked = node.visited && up.visited;
      const open = node.id === currentId && reachable.has(up.id);
      svg += `<line x1="${nodeX(node)}" y1="${nodeY(node)}" x2="${nodeX(up)}" y2="${nodeY(up)}" ` +
        `stroke="${open ? "#e8490f" : walked ? "#7b1e8f" : "#c9a5c9"}" ` +
        `stroke-width="${open ? 4.5 : 3}" stroke-dasharray="${walked || open ? "0" : "5 5"}" stroke-linecap="round"/>`;
    }
  }
  for (const node of nodes) {
    const style = NODE_STYLE[node.type];
    const isCurrent = node.id === currentId;
    const canGo = reachable.has(node.id);
    const r = node.type === "boss" ? 17 : node.type === "elite" ? 14.5 : 13;
    svg += `<g class="route-node${canGo ? " reachable" : ""}" data-node="${node.id}">`;
    if (isCurrent) {
      svg += `<circle cx="${nodeX(node)}" cy="${nodeY(node)}" r="${r + 6}" fill="none" stroke="#e0214f" stroke-width="3.5" stroke-dasharray="6 4"/>`;
    }
    svg += `<circle cx="${nodeX(node)}" cy="${nodeY(node)}" r="${r}" ` +
      `fill="${node.visited && !isCurrent ? "#d8cfc0" : style.fill}" ` +
      `stroke="#241436" stroke-width="3"/>`;
    svg += `<text x="${nodeX(node)}" y="${nodeY(node) + (node.type === "boss" ? 6 : 5)}" ` +
      `text-anchor="middle" font-size="${node.type === "boss" ? 16 : 13}" font-weight="900" ` +
      `fill="#241436">${node.visited && !isCurrent ? "✓" : style.icon}</text>`;
    if (node.type === "boss") {
      svg += `<text x="${nodeX(node)}" y="${nodeY(node) - 24}" text-anchor="middle" ` +
        `font-size="13" font-weight="900" fill="#c2182e">BOSS</text>`;
    }
    if (isCurrent && node.type !== "boss") {
      svg += `<text x="${nodeX(node)}" y="${nodeY(node) - r - 9}" text-anchor="middle" ` +
        `font-size="12" font-weight="900" fill="#c2187a">YOU</text>`;
    }
    svg += `</g>`;
  }
  svg += "</svg>";
  return svg;
}
