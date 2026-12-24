# Plan

## The problem, in one line

People in Karachi do come to clean, but nobody can prove who came, where the waste went, or which trees lived. So the next event starts from zero.

## The flow

**Volunteer**
1. Opens the map. No account needed.
2. Opens an event and presses "I am coming". Signs up with an email and a password, gives a number. Gets a place number, or the waiting list when it is full.
3. Saturday evening: "Still coming tomorrow?" A no gives the place to the first person waiting.
4. Sunday: scans the QR at the gate. The app gives a team and a task.
5. Before photo, one tap per bag, after photo from the same spot.
6. Points, level, a before and after card for WhatsApp, a certificate with a QR anyone can check.

**Organiser**
1. Four questions: what, where, when and how many, who takes the waste.
2. The foundation says yes. Only then it is on the map.
3. On the day: shows the changing QR, sees who came, teams, bags, and whether the truck is there.
4. Weighs what the kabari buys. Closes the event when photos, bags, truck photo and weights are in.

**Foundation**
1. Approves events, sees what is waiting, people, trees and the year.
2. Sends donors one honest report, with what went wrong.
3. Sets its own name and colour.

**Tree**
1. A school, shop, mosque or campus promises to water it. Without that promise there is no tree.
2. The volunteer sends a photo on day 30, 90, 180 and 365: alive, struggling, or died.
3. Two photos missed: the organiser gets it and picks a new person.

## Routes and screens

| Route | Design source | Part |
| --- | --- | --- |
| `/` | WebHome | A |
| `/events` | WebFind | A |
| `/events/:id` | WebEvent | A |
| `/f/:slug` | WebOrg | A |
| `/t/:tag` | WebTree | A |
| `/organisations` | WebPlans | A |
| `/signin` | WebSign | A |
| `/help` | WebHelp | A |
| `/desk` | DeskToday | A |
| `/desk/events` | DeskEvents | A |
| `/desk/people` | DeskPeople | A |
| `/desk/trees` | DeskTrees | A |
| `/desk/report` | DeskReport | A |
| `/desk/brand` | DeskBrand | A |
| `/new`, `/run/:id`, `/run/:id/change` | the organiser: start an event, run the day, weigh, close (from SaafHost) | A |
| `/me`, `/c/:code`, `/league`, `/results`, `/how` | own page, certificate, league, results, how it works | A |
| `/screen/:id` | WebLive, the big screen | A |
| `/gate/:id?t=` | AppTeam, plus a short name form | A |
| `/app/*` | SaafApp, 23 screens | B |
| `/host/*` | SaafHost, 12 screens. Built as web pages: /new and /run/:id | B |

## Data

`reference/db.js` has a first schema: orgs, users, members, codes, sessions, events, joins, teams, bag_taps, photos, weights, trees, tree_checks, points.

- Event status: `waiting` (for approval), `changes`, `open`, `closed`.
- Points: arrive 50, stay to the end 50, lead a team 40, tree alive on day 30, 90, 180, 365: 50, 100, 200, 300. No cash, nothing per bag, nothing for opening the app.
- Levels: New, Saathi (3 events), Leader (5), Organiser (10 and approved by the foundation).
- Teams: one for every 10 places. A person who checks in goes to the smallest team.

## API

All under `/api`, JSON. "Desk" routes need an admin of that foundation.

| Call | What it does |
| --- | --- |
| `POST /auth/signup`, `POST /auth/login`, `POST /auth/out`, `GET /me` | sign in and who am I |
| `GET /events?kind=&q=`, `GET /events/:id` | open events only, with places left |
| `POST /events/:id/join`, `POST /events/:id/answer` | join, and the Saturday yes or no |
| `GET /events/:id/gate` | the current QR code. Organiser of this event only |
| `POST /events/:id/scan` | gate code in, ten minute pass out |
| `POST /events/:id/checkin` | pass, and a name if new. Returns the team and task |
| `GET /events/:id/live` | live channel: who arrived, bags, truck |
| `POST /events/:id/bags`, `POST /events/:id/photos`, `POST /events/:id/finish` | the work, then points |
| `POST /events`, `PATCH /events/:id/truck`, `PUT /events/:id/weights`, `POST /events/:id/close` | organiser |
| `GET /f/:slug`, `GET /trees/:tag`, `POST /trees/:tag/water` | public pages |
| `POST /trees`, `POST /trees/:tag/check` | plant, and the photo day |
| `GET /desk/today`, `/desk/events`, `/desk/people`, `/desk/trees`, `/desk/report` | dashboard |
| `POST /desk/events/:id/approve`, `POST /desk/events/:id/changes`, `POST /desk/people/:id/leader`, `PATCH /desk/brand` | dashboard actions |

## Build order

**Part A: website first**

| Step | Build | It works when |
| --- | --- | --- |
| A1 | Repo, server, web, database, seed with the design's sample data | `npm install`, `npm run seed`, `npm run dev` open the site |
| A2 | Home, with the wipe-it-clean opening | it matches the picture, also at 390 wide |
| A3 | Find an event, event page, join with name and number | a join lowers the places left, and the 61st person waits |
| A4 | Sign in, dashboard: today, approve events | an approved event appears on the public map |
| A5 | Big screen, gate page, changing QR | scan with a phone, the name appears on the big screen within two seconds |
| A6 | Your brand, foundation page | changing the colour changes the site |
| A7 | People, trees, report, tree page, plans, help | all fifteen pages match |

**Part B: phone app (PWA)**

| Step | Build | It works when |
| --- | --- | --- |
| B1 | Map, find, event, number, join | the same data as the website |
| B2 | Scan, team, before, bags, after, points | the full Sunday, with real photos |
| B3 | Organiser: four questions, QR, the day, weigh, close | a new event goes from phone to dashboard to map |
| B4 | Tree, record, certificate, league, share card, settings, Urdu | done |
| B5 | Install to home screen, works with a weak signal, bag taps wait and send later | tested on a real Android phone |

If time is short, A1 to A5 is a complete demo.

## The demo (3 minutes)

1. Home page: wipe the street clean.
2. Dashboard: an event is waiting. Say yes. It appears on the map.
3. Big screen on the projector. A judge scans the QR with their own phone and types a name. The name fills the screen.
4. After photo, points, and the report with the kilos.

Needed for step 3: the judge's phone must reach the site, so put it online before the day. Phones allow the camera and location only on `https`. Keep a video of the demo as a backup.

## What the judges asked

"Why would anybody sign up for a tree in Karachi?" They would not, for a year, and we do not ask them to. People sign up for one morning of cleaning. The tree belongs to a school or a shop that already promised to water it. We test with 12 trees for 90 days, and we show the ones that die.

## Not in this version

Donations, chat, daily garbage complaints (that is 1128), a nursery shop, cash rewards, satellite pictures.

## Needs a person to decide

- Prices and delivery time on the plans page.
- Google sign in, and how somebody gets back in after they forget the password.
- Whether code written before the event is allowed. Ask the organisers.
