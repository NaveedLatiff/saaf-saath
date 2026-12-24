import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { renderSVG } from 'uqr';
import { api } from './api.js';

const LOCAL = ['localhost', '127.0.0.1', '[::1]'];

// Keeps the newest gate code on the screen. The server makes a new one every 15 seconds.
export function useGateCode(eventId) {
  const go = useNavigate();
  const [gate, setGate] = useState({});
  useEffect(() => {
    let timer, live = true;
    const load = async () => {
      try {
        const { token, left, wifi } = await api(`/events/${eventId}/gate`);
        if (!live) return;
        // A phone cannot open "localhost", so a demo on this computer uses its address on the Wi-Fi.
        const { protocol, hostname, port, origin } = window.location;
        const base = LOCAL.includes(hostname) && wifi ? `${protocol}//${wifi}${port && `:${port}`}` : origin;
        const url = `${base}/gate/${eventId}?t=${token}`;
        setGate({ url, left, svg: renderSVG(url, { border: 0 }) });
        timer = setTimeout(load, left * 1000 + 150);
      } catch (error) {
        if (!live) return;
        if (error.status === 401) go(`/signin?next=/screen/${eventId}`, { replace: true });
        else if (error.status) setGate({ error });
        else timer = setTimeout(load, 3000); // the network went away for a moment
      }
    };
    load();
    return () => { live = false; clearTimeout(timer); };
  }, [eventId]);
  return gate;
}
