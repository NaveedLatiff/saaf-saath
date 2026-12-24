// A quiet line while a page loads, or when it cannot.
export default function Notice({ error, dark }) {
  return <p role="status" style={{ minHeight: '100dvh', padding: '40vh 24px 0', textAlign: 'center', fontSize: 22, background: dark ? '#0E2A21' : '#FFFFFF', color: dark ? '#FFFFFF' : '#0E2A21' }}>{error ? error.message : 'One moment.'}</p>;
}
