// Events happen in Karachi, so dates are shown in Karachi time wherever the browser is.
const part = options => { const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', ...options }); return at => f.format(at); };
export const dayOf = part({ day: 'numeric' });
const month = part({ month: 'short' });
export const monthOf = at => month(at).slice(0, 3); // some browsers write Sept
export const weekday = part({ weekday: 'long' });
export const dayMonth = part({ day: 'numeric', month: 'long' });
export const isoDay = at => new Date(at + 5 * 36e5).toISOString().slice(0, 10);
const hm = part({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

const split = at => { const [h, m] = hm(at).split(':').map(Number); return { t: `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}`, half: h < 12 ? 'am' : 'pm', noon: h === 12 && !m }; };
// 8 am, 7:30 am, 12 noon
export const clock = at => { const c = split(at); return c.noon ? '12 noon' : `${c.t} ${c.half}`; };
// 8 to 11 am
export const hours = (from, to) => { const a = split(from), b = split(to); return a.half === b.half && !b.noon ? `${a.t} to ${b.t} ${b.half}` : `${clock(from)} to ${clock(to)}`; };
export const monthYear = part({ month: 'long', year: 'numeric' });
