# Saaf Saath

Hackathon project (CodeStorm, Hack Day Karachi). Volunteers find a street cleanup or tree planting near them, join, check in with a QR at the gate, get a team, and see proof of what was lifted. Foundations run it under their own name, so it must work as a white-label product.

The UI is finished. No product code exists yet. Your job is to build it, website first, then the phone app as a PWA.

## Read first, in this order

1. `PLAN.md`: the flow, data, API, build order and the demo.
2. `design/pictures/`: a picture of each of the 50 screens. Look at the picture before you build a screen.
3. `design/source/`: the same screens as source. Exact sizes, colours, words and behaviour. How to read them is below.
4. `design/screens/`: the screens running in a browser, to compare against. Open `design/index.html`.
5. `reference/`: a first database schema, the changing QR code, and the live channel. The schema and QR code passed a quick check, nothing more. Write tests for them.

## Talk to the user

Reply in simple Roman Urdu, short. Code, comments and file names in English. The user is one student with little time: do the next step, show it running, then go on. Do not ask about things this file or PLAN.md already decides.

## Stack (decided)

- One repo, npm workspaces: `server/` and `web/`.
- `server/`: Node 22.13 or newer, Express 5, built-in `node:sqlite`. Live updates by Server-Sent Events.
- `web/`: React with Vite and React Router. JavaScript, not TypeScript, unless the user asks.
- The phone app is the same React project under `/app`, installable as a PWA. No React Native.
- `npm run dev` in the root starts both. Vite proxies `/api` to the server. In production the server also serves `web/dist`, so there is one address to deploy.

## How to turn a design source into React

Each `design/source/*.dc.html` has a template inside `<x-dc>` and a class with state and `renderVals()`. It is close to React already:

| In the source | In React |
| --- | --- |
| `{{name}}` | a value from `renderVals()` |
| `<sc-if value="{{x}}">` | `{x && ...}` |
| `<sc-for list="{{xs}}" as="x">` | `{xs.map(x => ...)}` |
| `<dc-import name="City" ...>` | `<City ... />` |
| `style="..."` | copy the values exactly |
| `href="WebEvent.dc.html"` | the route in PLAN.md |

- Keep the layout, sizes, colours, words and animations. Do not redesign, and do not swap in a component library.
- Write normal function components with hooks. Repeated parts (button, header, dots, photo) become shared components.
- `SaafApp` holds all 23 volunteer screens and `SaafHost` all 12 organiser screens, one `sc-if` block each. Make one file per screen.
- The sample arrays in the class (`EV`, `E`, `R`...) show the shape of the data. Replace them with API calls, and put the same sample data in the seed.
- `support.js` only runs the previews. Never use it in the product.

## Rules

- Every row that belongs to a foundation has `org_id`. Check on the server that the signed-in person belongs to that foundation, on every dashboard route.
- Name and main colour come from the foundation's settings, never from code. Red for danger and green for done never change.
- Never trust the browser for points, level, team, or whether somebody is at the place.
- The gate QR changes every 15 seconds and is signed on the server. A scan gives a ten minute pass, so a new person has time to type a name.
- A new person at the gate may check in with a name only. Never sign somebody in to an existing account without its password. A guest who signs up later keeps their points.
- Phone numbers: only the organiser of an event the person joined can see them. The big screen shows first names only.
- Photos: accept JPEG, PNG or WebP up to 6 MB, check the first bytes, give a random name, and shrink on the phone before sending (this also removes the location hidden in the photo).
- Sign in (the user's decision, 25 December 2026, instead of SMS codes): sign up with name, email and password, then sign in with the same email and password. No outside service. Passwords hashed with scrypt, 10 tries in 15 minutes per email. Session in an `httpOnly` cookie. "Continue with Google" is only a button for now. `DEMO=on` opens the sample accounts (`sana.mirza@example.com`, password `saafsaath`) and must be off for real people. The phone number is only for the organiser to call.
- An event cannot be approved without a named person who takes the waste away.
- A tree belongs to a place (school, shop, mosque, campus), not to a volunteer. No home, no tree.
- Each bag tap has an id made on the phone, so sending twice counts once.
- Keys live in `.env`. Commit `.env.example` only.
- Label sample numbers as samples. Do not invent prices: `[YOUR PRICE]` stays until the user gives one.

## Look

| Name | Hex | Use |
| --- | --- | --- |
| Glove yellow | #FFCE1B | main button, brand (changes per foundation) |
| Ink | #0E2A21 | text, dark surfaces |
| Leaf | #1B7F47 | done, alive |
| Red | #B93421 | danger, missing |
| Mist | #E3EBE6 | quiet surfaces on white |
| Line | #DCE5E0 | table and list lines |

Type (the user's decision, 25 December 2026): Inter instead of the Bricolage Grotesque in the pictures, corners 8 to 14, and Noto Nastaliq Urdu. Buttons at least 48 high. Text never under 14.

Phone screens are drawn at 390 x 844. Real phones differ: fill the width, use the real height (`100dvh`), and let a screen scroll when it does not fit. Test at 360 x 640 and 412 x 915. Website and dashboard pages must also work at 390 wide.

The city map is a rendered picture for the demo. Keep it for the demo, behind one `City` component, so a real map (MapLibre) can replace it later.

## Done means

A step is done when the server test for it passes, the screen matches its picture, and you have clicked through it in the browser. Say plainly what does not work yet.
