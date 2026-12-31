/* All artwork is drawn here as SVG. Each shape is centred on 0,0. */
(function () {
  const ring = (n, f) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${i * 360 / n})">${f(i)}</g>`).join('');
  const petal = (rx, ry, cy, fill) => `<ellipse cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
  const stem = '<path d="M0 8 Q6 70 0 135" stroke="#5c7143" stroke-width="4" fill="none" stroke-linecap="round"/>';

  const flower = {
    rose: () => ring(6, () => petal(17, 19, -16, '#b3263e')) + ring(5, () => petal(12, 14, -9, '#cf3f55')) +
      '<circle r="11" fill="#e0606f"/><path d="M-6 1c0-9 13-9 12 0c-1 7-10 6-8 0c1-3 5-2 4 1" fill="none" stroke="#8e1c30" stroke-width="2" stroke-linecap="round"/>',
    marigold: () => ring(16, () => petal(7, 11, -23, '#e8860c')) + ring(13, () => petal(7, 10, -15, '#f4a21a')) + ring(9, () => petal(6, 8, -8, '#ffbe2e')) + '<circle r="7" fill="#d9760a"/>',
    lotus: () => [-72, 72, -48, 48, -24, 24, 0].map(a => `<path transform="rotate(${a})" d="M0 8C-19-8-13-32 0-44C13-32 19-8 0 8Z" fill="${Math.abs(a) > 30 ? '#e58aac' : '#f6b8cc'}" stroke="#c9648a" stroke-width="1"/>`).join('') + '<ellipse cy="8" rx="12" ry="6" fill="#f2c14e"/>',
    daisy: () => ring(14, () => petal(6, 17, -20, '#fffaf0').replace('/>', ' stroke="#d8cdb4"/>')) + '<circle r="11" fill="#f0b323"/>',
    tulip: () => '<path d="M-26-22Q-30 16 0 18Q30 16 26-22L13-8L0-34L-13-8Z" fill="#d9486e"/><path d="M0-34Q-20-6 0 18Q20-6 0-34Z" fill="#ec6c8c"/>',
    jasmine: () => [[-16, -8], [14, -15], [2, 10], [-4, -28], [20, 9]].map(([x, y]) => `<g transform="translate(${x} ${y})">${ring(5, () => petal(5, 9, -8, '#fffdf6').replace('/>', ' stroke="#d9d2bd"/>'))}<circle r="3" fill="#e9c94a"/></g>`).join(''),
    sunflower: () => ring(18, () => '<path d="M0-12Q-8-28 0-42Q8-28 0-12Z" fill="#f6b800"/>') + '<circle r="18" fill="#5d3a1a"/><circle r="12" fill="#412710"/>',
    lavender: () => '<path d="M0 10V-46" stroke="#5c7143" stroke-width="3"/>' + Array.from({ length: 8 }, (_, i) => `<ellipse cx="${(i % 2 ? 6 : -6) * (1 - i / 12)}" cy="${6 - i * 7}" rx="${8 - i * .5}" ry="6" fill="${i % 2 ? '#8b6fb3' : '#a68bcb'}"/>`).join('')
  };

  const leafShape = (w, h, fill) => `<path d="M0 ${h}C${-w} ${h / 2} ${-w} ${-h / 2} 0 ${-h}C${w} ${-h / 2} ${w} ${h / 2} 0 ${h}Z" fill="${fill}"/><path d="M0 ${h}V${-h * .7}" stroke="#ffffff66" stroke-width="1.5" fill="none"/>`;
  const leaf = {
    mango: () => leafShape(30, 62, '#4f7a3a'),
    fern: () => '<path d="M0 65Q4 0 0-65" stroke="#4d6b35" stroke-width="3" fill="none"/>' + Array.from({ length: 9 }, (_, i) => { const y = 45 - i * 13, l = 27 - i * 2; return `<path d="M0 ${y}q${-l * .6} -2 ${-l} -14q${l * .7} 0 ${l} 8M0 ${y}q${l * .6} -2 ${l} -14q${-l * .7} 0 ${-l} 8" fill="#678c45"/>`; }).join(''),
    eucalyptus: () => '<path d="M0 65Q-6 0 2-62" stroke="#6f7d6a" stroke-width="3" fill="none"/>' + Array.from({ length: 8 }, (_, i) => `<circle cx="${i % 2 ? 12 : -13}" cy="${44 - i * 15}" r="${13 - i * .7}" fill="#8aa89a"/>`).join(''),
    monstera: () => '<path d="M0 55C-55 40-55-35 0-55C55-35 55 40 0 55Z" fill="#2f5d45"/><path d="M0 55V-42M0 20L-30 5M0 20L30 5M0-10L-26-24M0-10L26-24" stroke="#cfe0c3" stroke-width="2.5" fill="none"/>'
  };

  const PAPER = { kraft: ['#c49a6c', '#b0855a'], newsprint: ['#e6e0d1', '#d3ccbb'], blush: ['#ebb9b4', '#dba29d'], indigo: ['#3d4a75', '#303b60'], sage: ['#a8b89a', '#93a584'] };
  const RIBBON = { red: '#a92f34', mustard: '#d49a1f', ivory: '#f3ead6', teal: '#2f7371', jute: '#8d6b45' };

  // back sheet and front fold are separate so stems sit between them
  const paperBack = k => `<path d="M-132-105L-70-78L0-112L70-78L132-105L45 130H-45Z" fill="${PAPER[k][1]}"/>`;
  const paperFront = k => {
    let print = '';
    if (k === 'newsprint') print = Array.from({ length: 10 }, (_, i) => `<path d="M${-58 + i * 2} ${-8 + i * 13}H${58 - i * 2}" stroke="#8a8373" stroke-width="3" stroke-dasharray="14 4 8 4 20 5"/>`).join('');
    return `<path d="M-112-55Q-30 5 30 0Q75-8 112-55L42 135Q0 145-42 135Z" fill="${PAPER[k][0]}"/>${print}<path d="M-112-55Q-30 5 30 0L-42 135Z" fill="#00000014"/>`;
  };
  const ribbon = k => { const c = RIBBON[k]; return `<g stroke="#00000033" fill="${c}"><path d="M-48-7Q0 6 48-7V8Q0 21-48 8Z"/><path d="M-5 8L-30 62L-18 58L-13 69L5 10Z"/><path d="M5 8L24 66L31 56L42 60L14 8Z"/><path d="M0 5C-20-28-52-18-40 2C-32 16-12 12 0 5Z"/><path d="M0 5C20-28 52-18 40 2C32 16 12 12 0 5Z"/><ellipse cy="5" rx="9" ry="10"/></g>`; };

  const layer = (kind, i, o, inner) => `<g class="layer" data-kind="${kind}" data-i="${i}" transform="translate(${o.x} ${o.y}) rotate(${o.r || 0}) scale(${o.s || 1})"><g class="bloom" style="--d:${(Math.max(i, 0) % 8) * .07}s">${inner}</g></g>`;

  function bouquet(b) {
    const p = b.paper !== 'none', r = b.ribbon !== 'none';
    const empty = !p && !r && !b.flowers.length && !b.leaves.length;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 420" width="360" height="420">` +
      (p ? layer('paper', 0, b.paperAt, paperBack(b.paper)) : '') +
      b.leaves.map((l, i) => layer('leaves', i, l, leaf[l.type]())).join('') +
      b.flowers.map((f, i) => layer('flowers', i, f, stem + flower[f.type]())).join('') +
      (p ? layer('paper', 1, b.paperAt, paperFront(b.paper)) : '') +
      (r ? layer('ribbon', 0, b.ribbonAt, ribbon(b.ribbon)) : '') +
      (empty ? '<text x="180" y="200" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="17" fill="#7a6650">An empty table. Pick a flower.</text>' : '') +
      '</svg>';
  }
  const icon = inner => `<svg viewBox="-55 -68 110 136" aria-hidden="true">${inner}</svg>`;
  window.Art = {
    bouquet, PAPER, RIBBON,
    thumb: {
      flowers: k => `<svg viewBox="-46 -48 92 92" aria-hidden="true">${flower[k]()}</svg>`,
      leaves: k => icon(leaf[k]()),
      paper: k => k === 'none' ? icon('<path d="M-28-28L28 28M28-28L-28 28" stroke="#8a765c" stroke-width="6"/>') : `<svg viewBox="-135 -120 270 270" aria-hidden="true">${paperBack(k)}${paperFront(k)}</svg>`,
      ribbon: k => k === 'none' ? icon('<path d="M-28-28L28 28M28-28L-28 28" stroke="#8a765c" stroke-width="6"/>') : `<svg viewBox="-52 -30 104 104" aria-hidden="true">${ribbon(k)}</svg>`
    }
  };
})();
