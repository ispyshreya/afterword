# Session 7 — photos, calendar and environmental realism

## 1. Roadmap and bug IDs

- Roadmap **3.1, Session 7 subset**: AW-015 (photo captions), AW-018 (calendar
  variety), AW-048 (photo composition), plus the requested ordinary health-data
  variation. Correspondence work under 3.1 remains for Session 8.
- Roadmap **3.2, portrait portion of AW-024**: login and case placeholders now use
  the existing owner portrait. Notebook and relevant app portraits retain the same
  established portrait specification. Boot/onboarding work remains deferred.
- Starting branch/commit: `master`, `d5c4b11`. The six pre-existing modified
  screenshots were never overwritten, reverted, staged or committed.

## 2. Content measurements

| Measurement | Before | After |
| --- | ---: | ---: |
| Camera-roll photographs | 140 | 140 |
| Unique camera-roll captions | 13 | 140 (100%) |
| Ordinary photographs | 137 | 137 |
| Ordinary rendered images with distinct pixels | Not measured | 137 |
| Ordinary composed scene categories | Shared base composition | 12 |
| Screenshots album entries | 0 | 9 |
| Personal calendar events | 120 | 120 |
| Unique personal calendar titles | 8 | 93 |
| Existing shared calendar events | 14 | 14 |
| Unique titles across both calendar layers | 20 | 105 |
| Health dates | 69 | 69 |
| Newly varied ordinary health days | — | 67 |
| Unit tests / files | 328 / 19 | 346 / 21 |

The camera-roll count excludes three evidence photographs supplied by the separate
evidence collection; those remain unchanged. All existing photo IDs remain
accessible. The three separately authored camera-roll records also remain exact.
The baseline had eleven scene labels, which did not provide eleven distinct
compositions. The twelve new ordinary categories have their own compositions:
apartment, rain, beach, coffee, karaoke, recording setup, food, cat, group, night,
sunset and screenshot.
There are eleven composition families; beach and sunset share a coastal layout
with different lighting. This exceeds the ten-template requirement.

Captions are individually authored. Metadata varies capture date/time, camera,
dimensions, size and album; appropriate outdoor scenes have varied coordinates.
Indoor captures and screenshots have no invented GPS entries. Native metadata
describes the simulated original image; the locally generated preview remains
160×120. EXIF and Explorer use the same authored file size.

Calendar appointments have authored notes, start times and durations. The
existing weekly schedule is retained, explicitly marked recurring, with practical
occurrence notes. Ordinary events include appointments, shopping, administrative
tasks, work, recording, travel, birthdays, friends and personal reminders. The
schedule has no overlapping timed personal events. Canonical and shared events
were preserved exactly.

Ordinary health data uses stable per-date seeds. Weekends have later sleep
schedules; activity affects steps and daytime heart rate. Five-minute sleep
epochs vary cycle lengths, early deep sleep, later REM and occasional waking.
Sleep totals agree with the epoch timeline. Protected records, samples, day
sheets, timestamps and the existing interactive health sequence are unchanged.

## 3. Files changed

- Content: `photoCollection.ts`, `photos.ts`, `calendarCollection.ts`,
  `calendar.ts`, `health.ts`, `types.ts`, `media.ts`, `filesystem.ts` under
  `src/content/`.
- Rendering: `photoPainter.ts`, `random.ts`, `Scene.tsx` under
  `src/engine/procedural/`.
- Interfaces: `src/App.tsx`, `src/apps/AppRouter.tsx`,
  `src/apps/Snapshots/Snapshots.tsx`, `src/apps/Calendar/Calendar.tsx`.
- Regression coverage: `tests/repetition.test.ts`,
  `tests/owner-portrait.test.ts`, `tests/fixtures/session-7-preservation.json`.
- Verification tooling: `scripts/environment-preview.ts`,
  `scripts/verify-environment.ts`, `scripts/verify-environment-ui.ts`,
  `scripts/date-fingerprint.ts`, `scripts/playthrough.ts`,
  `scripts/verify-windows.ts`, `package.json`, `.gitignore`.
- Artifacts: six `audit/screenshots/session-7-contact-*.png` contact sheets and
  this report. Private test output is excluded from Git.

The route and window scripts gained optional output directories so verification
can preserve existing screenshot modifications. Existing assertions and timeouts
were retained. The timezone fingerprint now covers full content and health data,
including the newly varied metadata.

## 4. Preservation and regression verification

SHA-256 fixtures were captured from the verified baseline before content edits.
They protect canon, authored evidence, protected photo records, protected health
data and day sheets, the existing shared calendar, the canonical calendar record,
and established character portrait definitions. All preservation checks pass.

Ordinary photo rendering explicitly opts in through content presentation data.
Other app illustrations keep their original painter even when they share a scene
name. The portrait and other story-sensitive visual definitions were not changed.

| Verification | Result |
| --- | --- |
| `npm test` | 346 passed, 0 failed, 21 files |
| `npm run build` | Passed; largest JavaScript chunk 219.98 kB, no size warning |
| Leak, reachability, fidelity and timezone suites | Included in passing unit run |
| `npm run test:environment` | Six sheets, 137 unique renders, cache checks and nine built-app checks passed |
| Route E0 | Passed, no renderer errors |
| Route A | Passed, no renderer errors |
| Route B | Passed, no renderer errors |
| Route C | Passed, no renderer errors |
| Route D | Passed, no renderer errors |
| `npm run test:shell` | 18 checks passed |
| `npm run test:windows` | 25 checks passed |

The environment checks compare actual login/case portrait pixels and Notebook
facial samples; exercise the Screenshots album, EXIF and filesystem folder; use
calendar month navigation, event selection and shared layer; and compare ordinary
health charts. Private logs record renderer errors rather than printing content.

## 5. Visual verification and performance

Six contact sheets contain **96 ordinary images** across all twelve categories,
including all nine screenshot designs. The final images were rendered in Electron
and inspected, not inferred from a successful build. Caption alignment, lighting,
composition and thumbnail readability were reviewed. Review led to additional
composition variants and a correction to cup/saucer placement.

The new painter and caption collection use only local code. There are no remote
image dependencies. React memoization and a bounded LRU canvas cache avoid
repainting thumbnails during ordinary updates or reopening a gallery.

One local Windows Electron run measured:

- Source gallery mount including three 16 ms settling turns: approximately
  151 ms cold and 77 ms warm. All 137 images paint once; reopening and ordinary
  React updates produce zero additional artwork paints.
- Cache: 137 canvases, 10,521,600 bytes (about 10 MiB) of pixel storage. The cache
  is bounded to 192 entries (about 14.1 MiB of pixel storage).
- Built-game gallery opening: approximately 1.17 s, including closing the prior
  app, Start menu interaction, lazy app loading and the window animation.
- Built-game gallery scrolling: 17.0 ms p95 frame interval across 86 sampled
  frames, with no renderer errors.

These are short local observations, not the deferred release-duration benchmark.

## 6. Commits and GitHub Actions

- `9fbaf98`: roadmap 3.2 owner portrait integration and its preservation tests.
- `05a0fd6`: roadmap 3.1 photo, calendar and health improvements, regression
  coverage, verification tooling and the six inspected contact sheets.
- Both implementation commits were pushed to `master`. Local and remote history
  matched after the push. The six pre-existing screenshot hashes still match the
  starting manifest; those files remain unstaged.
- Implementation [Tests workflow](https://github.com/ispyshreya/afterword/actions/runs/42343245020):
  passed in UTC, America/Los_Angeles, Pacific/Kiritimati and Pacific/Auckland.
- Implementation [Windows builds workflow](https://github.com/ispyshreya/afterword/actions/runs/42343245060):
  passed, including Windows tests, packaging and the `Afterword-Windows-x64`
  artifact upload.

These workflow results refer to implementation SHA
`05a0fd6fe7dfebbeb1f88a55efc34fd55e1cd4b6`. This report is committed separately
after those checks; its documentation-only commit uses the same verified code.
The final pushed SHA and its workflow results are checked in the owner handoff.
No force push or history rewrite was used.

## 7. Remaining work and owner action

Session 8 has not started. AW-016/AW-017 and the correspondence portion of roadmap
3.1 remain for that session. AW-024's remaining boot/onboarding portion, roadmap
3.3 presentation (AW-025), audio and release QA remain in their planned sessions.

No outstanding Session 7 issue remains. **READY FOR SESSION 8: YES.**
No owner install, content decision or manual test is required for this session.
Session 8 requires separate authorization and has not started.
