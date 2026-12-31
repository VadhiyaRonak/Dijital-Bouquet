/* Data model and validation, used by both the browser and the server. */
(function (root) {
  const FLOWERS = ['rose', 'marigold', 'lotus', 'daisy', 'tulip', 'jasmine', 'sunflower', 'lavender'];
  const LEAVES = ['fern', 'mango', 'eucalyptus', 'monstera'];
  const PAPERS = ['none', 'kraft', 'newsprint', 'blush', 'indigo', 'sage'];
  const RIBBONS = ['none', 'red', 'mustard', 'ivory', 'teal', 'jute'];
  const FONTS = ['hand', 'ink', 'type', 'book', 'hindi'];
  const SHEETS = ['notebook', 'inland', 'airmail', 'brown'];
  const TTL_HOURS = [24, 48]; // first is the default
  const num = (v, lo, hi, d) => Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d;
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const pick = (v, list, d) => list.includes(v) ? v : d;
  const items = (a, types, max) => (Array.isArray(a) ? a : []).slice(0, max)
    .filter(i => i && types.includes(i.type))
    .map(i => ({ type: i.type, x: num(i.x, 0, 360, 180), y: num(i.y, 0, 420, 150), r: num(i.r, -180, 180, 0), s: num(i.s, 0.5, 1.8, 1) }));
  const spot = (p, d) => ({ x: num(p && p.x, 0, 360, d.x), y: num(p && p.y, 0, 420, d.y) });
  const PHOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;

  function normalize(b) {
    b = b || {};
    return {
      to: str(b.to, 40), from: str(b.from, 40),
      flowers: items(b.flowers, FLOWERS, 20), leaves: items(b.leaves, LEAVES, 12),
      paper: pick(b.paper, PAPERS, 'none'), ribbon: pick(b.ribbon, RIBBONS, 'none'),
      paperAt: spot(b.paperAt, { x: 180, y: 270 }), ribbonAt: spot(b.ribbonAt, { x: 180, y: 320 }),
      photo: typeof b.photo === 'string' && b.photo.length < 900000 && PHOTO.test(b.photo) ? b.photo : '',
      caption: str(b.caption, 60), letter: str(b.letter, 1200),
      font: pick(b.font, FONTS, 'hand'), sheet: pick(b.sheet, SHEETS, 'notebook')
    };
  }
  const api = { FLOWERS, LEAVES, PAPERS, RIBBONS, FONTS, SHEETS, TTL_HOURS, normalize };
  if (typeof module !== 'undefined') module.exports = api; else root.Shared = api;
})(this);
