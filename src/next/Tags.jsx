// Project tags, after joeparkerrees.com: small square chips in a monospace face, each tag in its
// own pastel. A tag keeps its colour on every card (iOS is always the same blue), and on hover it
// turns to the pastel opposite it on the colour wheel.

// the hue for each tag, picked by hand so tags that sit side by side on a card don't look alike;
// a tag that isn't listed gets a hue from its name, so it still keeps one colour everywhere
const HUE = {
  iOS: 212, Web: 28, watchOS: 262, Swift: 14, SwiftUI: 196, "On-device AI": 292, Supabase: 150,
  TypeScript: 222, MapLibre: 104, Python: 48, Flask: 330, React: 186, "Three.js": 312, GLSL: 70,
  SpriteKit: 128, RAG: 352, "Spotify API": 140, Vercel: 240, HTML: 6, CSS: 204, JavaScript: 56,
  Tailwind: 176, "Framer Motion": 276,
};
const hueOf = (t) => HUE[t] ?? [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const chip = (t) => {
  const h = hueOf(t);
  return { "--tag": `hsl(${h} 78% 86%)`, "--tag-hover": `hsl(${(h + 180) % 360} 72% 83%)` };
};

export const Tags = ({ tags = [], max = 3, className = "" }) =>
  tags.length ? (
    <span className={`tags ${className}`}>
      {tags.slice(0, max).map((t) => <span key={t} className="tag" style={chip(t)}>{t}</span>)}
    </span>
  ) : null;
