import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useApi } from './api.js';

// Like useApi, and sends a person who is not signed in to the sign in page and back.
export function useDesk(path) {
  const state = useApi(path);
  const go = useNavigate(), { pathname } = useLocation();
  useEffect(() => { if (state.error?.status === 401) go(`/signin?next=${pathname}`, { replace: true }); }, [state.error]);
  return state;
}
