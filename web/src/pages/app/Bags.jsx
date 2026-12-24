import { bigButton } from '../../ui.js';

const SACKS = ['bag', 'bag2', 'bag', 'bag3', 'bag2'];
// Five bags on the ground, four on top, then three.
const pile = n => Array.from({ length: n }, (_, i) => {
  const row = i < 5 ? 0 : i < 9 ? 1 : 2, col = i - [0, 5, 9][row];
  return { i: `/img/${SACKS[(i * 3) % 5]}.webp`, l: row * 34 - 18 + col * 74 + (i * 37 % 11), b: row * 58 - 6, w: 112 + (i * 13 % 14), r: `${i * 47 % 21 - 10}deg` };
});

export default function Bags({ count, goal, onBag, onNext, early = false }) {
  return (
    <>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 330, background: 'linear-gradient(180deg, rgba(8,28,21,.92), rgba(8,28,21,0))' }} />
      <div style={{ position: 'absolute', inset: 0, background: '#FFFFFF', opacity: 0, animation: 'flash .5s ease-out', pointerEvents: 'none' }} />
      <div className="n" style={{ position: 'absolute', left: 14, top: 18, display: 'flex', alignItems: 'flex-end', gap: 22, textShadow: '0 1px 14px rgba(6,22,16,.55)' }}>
        <b style={{ fontSize: 170, lineHeight: '146px', fontWeight: 700, letterSpacing: '-0.035em' }}>{count}</b>
        <span style={{ paddingBottom: 14, fontSize: 24, lineHeight: '27px', fontWeight: 600, letterSpacing: '-0.015em' }}>
          of {goal}
          <br />
          bags
        </span>
      </div>
      <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 104, height: 260, pointerEvents: 'none' }}>
        {pile(Math.min(12, count)).map((b, i) => (
          <img key={i} src={b.i} alt="" style={{ position: 'absolute', left: b.l, bottom: b.b, width: b.w, animation: 'drop .62s cubic-bezier(.5,0,.6,1)', transform: `rotate(${b.r})`, filter: 'drop-shadow(0 8px 8px rgba(0,0,0,.4))' }} />
        ))}
      </div>
      <div style={{ position: 'absolute', left: 22, right: 22, bottom: 24 }}>
        {count < goal && (
          <button type="button" onClick={onBag} style={bigButton}>One more bag</button>
        )}
        {early && count > 0 && count < goal && <button type="button" onClick={onNext} style={{ width: '100%', minHeight: 48, marginTop: 4, border: 0, background: 'none', color: '#FFFFFF', fontSize: 18, fontWeight: 600 }}>No more bags here</button>}
        {count >= goal && (
          <button type="button" onClick={onNext} style={bigButton}>Take the after photo</button>
        )}
      </div>
    </>
  );
}
