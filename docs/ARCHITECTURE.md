# Architecture

[Documentation](README.md)

The plugin is TypeScript without a framework, bundled by esbuild into one `main.js`. It keeps no data of its own but its settings: the time stays in the trackers, the days off in the monthly notes ([data model](DATA-MODEL.md)).

## Modules

All in `src/`:

| Module | Holds |
|---|---|
| `main.ts` | the plugin: code blocks, commands, ribbon icon, loading and saving the settings, the notice after an update |
| `update-notice.ts` | which notice an update shows, and the sentence per minor version |
| `settings.ts` | the type of the settings and their defaults |
| `settings-tab.ts` | the settings tab |
| `statistics.ts` | reading the trackers, sorting entries into categories, targets, and the four reports in notes |
| `target-rules.ts` | remaining time and overtime per category when one fills another |
| `carry-over.ts` | the block of the monthly note: finding, reading and writing it, the day types, and the balance across months |
| `period-view.ts` | ranges and weeks, the figures of a period, and the cards with charts that the notes and the dashboard share |
| `charts.ts` | the charts as SVG: bars, ring, heatmap, tooltip |
| `dashboard.ts` | the dashboard |
| `year-planner.ts` | the year planner |
| `vacation.ts` | the vacation days taken, left and carried over |
| `holidays.ts` | the public holidays of a region and year |

`target-rules.ts`, `holidays.ts` and `charts.ts` import nothing from Obsidian.

## From trackers to a report

1. `loadPageTrackers` asks Dataview for all pages and their tags, and the API of Super Simple Time Tracker for the trackers of each.
2. `collectTrackedEntries` flattens entries and sub-entries into one list, each with its day, category and duration.
3. `MonthConfigCache` reads the monthly notes of the days shown, for days off.
4. `computePeriodStats` adds up a period; `computeCategoryTotals` makes the table of a day, for the note and the dashboard alike.
5. `resolveCarryOver` walks back through the monthly notes and calculates the balance forward from where it stops.

A report in a note reads all trackers each time it is drawn or refreshed. The dashboard reads them when it opens and when refreshed, and calculates from them while you move through time.

## What it depends on

| Plugin | Used through | When it is missing |
|---|---|---|
| Super Simple Time Tracker | `app.plugins.plugins["simple-time-tracker"].api` | the report says that it is required |
| Dataview | `getAPI` of `obsidian-dataview` | the report says that it is not enabled |

The only network request is `fetchReleaseNotes` in `main.ts`. If it fails, the notice appears without the notes.
