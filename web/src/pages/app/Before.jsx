export default function Before({ onShoot }) {
  return (
    <>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 230, background: 'linear-gradient(180deg, rgba(8,28,21,.88), rgba(8,28,21,0))' }} />
      <h1 className="up" style={{ position: 'absolute', left: 22, right: 30, top: 30, fontSize: 44, lineHeight: '42px', fontWeight: 700, letterSpacing: '-0.035em', textShadow: '0 1px 14px rgba(6,22,16,.55)' }}>Before</h1>
      <p style={{ position: 'absolute', left: 22, right: 60, top: 80, fontSize: 19, lineHeight: '26px', textShadow: '0 1px 14px rgba(6,22,16,.55)' }}>Get the whole wall in. No faces.</p>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 190, background: 'linear-gradient(0deg, rgba(8,28,21,.92), rgba(8,28,21,0))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <button type="button" onClick={onShoot} aria-label="Take the before photo" style={{ width: 88, height: 88, marginTop: 40, padding: 7, border: '5px solid #FFFFFF', borderRadius: 44, background: 'none' }}>
          <span style={{ display: 'block', width: '100%', height: '100%', borderRadius: 40, background: '#FFFFFF' }} />
        </button>
      </div>
    </>
  );
}
