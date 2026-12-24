import { useEffect, useState } from 'react';

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw Object.assign(new Error(data?.error || 'We could not reach the server.'), { status: res.status, needCode: data?.needCode });
  return data;
}

// Loads a GET address. Returns { data, error }, both null while it loads, and setData to change what is shown.
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null });
  useEffect(() => {
    let live = true;
    setState({ data: null, error: null });
    api(path).then(data => live && setState({ data, error: null }), error => live && setState({ data: null, error }));
    return () => { live = false; };
  }, [path]);
  const setData = change => setState(s => ({ ...s, data: change(s.data) }));
  return { ...state, setData };
}
