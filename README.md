# IELTS Band 7+ Complete Prep Course — study plan and progress tracker

Live site: https://almalli.github.io/ielts-band7-plan/

The site is a single static page (`index.html`) that lists **every section and every item of the course**
(35 sections, 582 items, 97 h 29 min) with a checkbox progress tracker saved in `localStorage`, plus a
9-week timetable in which **every week is split into days (Friday → Thursday)** and every item of the
course is scheduled in exactly one day.

## Files

| File | Role |
|---|---|
| `index.html` | the deployed page (generated — do not edit by hand) |
| `syllabus_raw.txt` | literal course data: `#N|section title|description|count` then `N.K|lecture title|M:SS|type` |
| `_en_data.js` | section titles/durations, the 8 part titles and the 9 weeks (dates, hours, weekly notes) |
| `_dayplan.js` | assigns the items to the 9 weeks and then to the 7 days of each week, writes `dayplan.json` |
| `dayplan.json` | generated day plan: `days[7]`, `buf` (optional items), `dayNotes` |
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
node _en_pdf2.js          # printable Markdown/HTML checklist
node _live_en2.js         # check the live page after pushing
```

## How the day plan is built

1. Weeks take the sections in course order; long sections are split in half
   (section 15 is split 46 + 46, section 24 gives its first 4 items to week 7).
2. Inside a week the items are placed in consecutive days (weights `[1,1,1,1,1,1,0.5]`,
   Thursday is lighter because it is the timed-test day), so no day is left empty.
3. Optional sections and General-Training sections go into a per-week buffer
   (`<details>` block) instead of the days; their minutes are not counted in the day quota.
4. The weekly notes from `_en_data.js` are attached to the day they belong to
   (notes mentioning Thursday go to day 7).

Progress state is keyed by the item id (`12.4`), so the checkbox in a day and the checkbox in the
section list are the same item — `refresh()` keeps both in sync.
