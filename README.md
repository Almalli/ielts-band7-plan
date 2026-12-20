# IELTS Band 7+ Complete Prep Course — study plan and progress tracker

Live site: https://almalli.github.io/ielts-band7-plan/

The site is a single static page (`index.html`) that lists **every section and every item of the course**
(35 sections, 582 items, 97 h 29 min) with a checkbox progress tracker saved in `localStorage`, plus a
9-week timetable (shown first on the page) in which **every week is split into days (Friday → Thursday)** with an equal daily effort, and every item of the
course is scheduled in exactly one day.

## Files

| File | Role |
|---|---|
| `index.html` | the deployed page (generated — do not edit by hand) |
| `syllabus_raw.txt` | literal course data: `#N|section title|description|count` then `N.K|lecture title|M:SS|type` |
| `_en_data.js` | section titles/durations, the 8 part titles and the 9 week dates |
| `_dayplan.js` | lays the items over the 9 x 7 days (Sunday 20 Dec 2026 → Saturday 20 Feb 2027 = exam day): day 0 holds the finished items 1.1–6.5, days 1–61 take the course items of `routine.json` (so this page and `routine/` always agree), optional sections go to the weekly buffer, plus the 21 Jan checkpoint and the 18 Feb final mock; writes `dayplan.json` |
| `_catchup.js` (retired: its panel was replaced by a link to `routine/`; it only writes the redirect `catchup/index.html`) | catch-up plan data (Arabic): from the last finished lecture, the plan's daily minutes + 45 extra, until the plan is reached; settings `RESUME_AFTER`, `START`, `EXTRA` at the top. `_en_build2.js` embeds it in `index.html` behind the **Catch-up plan** button (hidden panel, `#catchup`); ticks are the same ticks as in the day cards and sections |
| `catchup/index.html` | tiny redirect to `routine/` (keeps the old catch-up link working); written by `node _catchup.js` |
| `dayplan.json` | generated day plan: `days[7]`, `buf` (optional items), `dayNotes`, `h` and `weekItems` per week |
| `_en_build2.js` | generates `index_en2_new.html` from the data files |
| `_en_check2.js` | machine checks: no Arabic, JS syntax, counts, 63 day cards, every item scheduled once |
| `_en_pdf2.js` | generates `IELTS_Band7_Tracker_EN.md` / `.html` (printable checklist) |
| `_live_en2.js` | verifies the deployed page (hash match + rendered counts) |

Only these files are needed to regenerate everything: `syllabus_raw.txt`, `_en_data.js`, `_dayplan.js`,
`dayplan.json`, `_en_build2.js`, `_en_check2.js`, `_en_pdf2.js`, `_live_en2.js`, `README.md`.
`index_en2_new.html` is the generated build output — compare it with `index.html`, then
`Copy-Item index_en2_new.html index.html -Force` and push.

## Commands

```
node _dayplan.js && node _en_build2.js && node _en_check2.js
# daily routine page: node _routine.js && node _routine_site.js (routine.json feeds _dayplan.js, so rerun _dayplan.js after it)
node _en_pdf2.js          # printable Markdown/HTML checklist
node _live_en2.js         # check the live page after pushing
```

## How the day plan is built (equal daily effort)

1. **Effort of an item** = its length on the course page. Items without a length are counted with a fixed estimate
   so the writing and speaking days are not under-counted: practice task 20 min, role play 10 min, quiz 3 min, note 1 min.
2. The core items (everything except the optional and General-Training sections) are laid over the 63 days **in course order**,
   so that every day carries the same effort: normal days are about 67–91 min (average 78), nothing is left empty.
3. **Thursday is a half day** (about 36–49 min) because it holds a timed test or a timed writing session. A Thursday
   without a test would be a normal day. Each test is placed on the first Thursday after the content it needs is finished
   (the list `TESTS` in `_dayplan.js`); the last Thursday is the final 3-hour mock.
4. Optional sections (16, 23, 25, 27, 35) and the General-Training sections (18–22, 26) go to the weekly yellow buffer
   (`<details>` block), spread evenly (about 5 h a week) from the first week of Academic Reading to the last week;
   their minutes are not counted in the daily load.
5. Every written note (exercises to solve, essays, recordings) is tied to the lecture it belongs to (`ANCH` in `_dayplan.js`)
   and follows that lecture to whatever day it lands on. The week summaries and the weekly hours are generated too.
6. Page layout: the **daily tracking (9-week timetable) comes first**, the list of all 35 sections comes last
   (`#daily` / `#sections`). `_en_check2.js` fails if the order or the daily balance is broken.

Progress state is keyed by the item id (`12.4`), so the checkbox in a day and the checkbox in the
section list are the same item — `refresh()` keeps both in sync.
