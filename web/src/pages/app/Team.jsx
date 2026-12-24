import { bigButton } from '../../ui.js';

export default function Team({ name, here, team, task, crew, onNext }) {
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: 'var(--brand)', color: 'var(--on-brand)', animation: 'grow .7s cubic-bezier(.3,.7,.2,1)' }} />
      <main style={{ position: 'absolute', inset: 0, padding: '30px 22px 24px', color: 'var(--on-brand)', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
        <p className="up" style={{ fontSize: 21, lineHeight: '27px', fontWeight: 600 }}>You are in, {name}. {here === 1 ? 'You are the first one here' : `${here} people are here`}.</p>
        <div className="up" style={{ marginTop: 34, animationDelay: '.12s' }}>
          <span style={{ fontSize: 44, lineHeight: '40px', fontWeight: 700, letterSpacing: '-0.025em' }}>Team</span>
          <span className="n" style={{ display: 'block', margin: '-26px 0 0 -14px', fontSize: team > 9 ? 'min(230px, 30cqh)' : 'min(380px, 45cqh)', lineHeight: .895, fontWeight: 800, letterSpacing: '-0.035em' }}>{team}</span>
        </div>
        <h1 className="up" style={{ marginTop: 'auto', fontSize: 46, lineHeight: '44px', fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance', animationDelay: '.24s' }}>{task}</h1>
        <p className="up" style={{ margin: '14px 0 22px', fontSize: 19, lineHeight: '27px', animationDelay: '.3s' }}>{crew}</p>
        {onNext && <button type="button" onClick={onNext} style={{ ...bigButton, background: '#0E2A21', color: '#FFFFFF' }}>Take the before photo</button>}
      </main>
    </>
  );
}
