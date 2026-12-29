# Decision log

[Documentation](README.md)

Format: date, decision, status (decided / tentative), reason. Rows are added, not rewritten; a later row that replaces an earlier one says so. Rows 1 to 10 were written on 2026-12-28 from the code and its history, under the date of the change.

| # | Date | Decision | Status | Reason |
|---|---|---|---|---|
| 1 | 2026-02-01 | The plugin reads the trackers through the API of Super Simple Time Tracker and finds notes and tags through Dataview; both are required. | decided | The tracker blocks stay the one record of the time; nothing is copied. |
| 2 | 2026-10-03 | Totals and deviations are calculated, not stored; `deviation = auto` walks back through the monthly notes. A number fixes the starting value. | decided | A correction in an old tracker reaches every later balance; the number keeps a balance when the targets change. |
| 3 | 2026-10-03 | Days off are stored in the block of the monthly note, also when they are set in the dashboard. | decided | Notes and dashboard share one place, which can be read and edited by hand. |
| 4 | 2026-10-03 | The release notes are fetched from GitHub only after a new major version, once. | decided | The only network use stays rare and is named in the `README.md`. |
| 5 | 2026-10-07 | *Target rules* is off by default, and turning it off keeps the rules. | decided | Most vaults need no rules; trying them loses nothing. |
| 6 | 2026-10-07 | A weekly target is spread evenly over five weekdays. | decided | Every report counts by day; a day off then reduces the week by one fifth. |
| 7 | 2026-10-12 | Today's target counts towards the deviation only as far as it is met. | decided | The rest can still be reached today. |
| 8 | 2026-10-12 | A category that fills others gives its time in the order it was tracked. | decided | A target filled earlier is not taken over by time tracked later. |
| 9 | 2026-10-12 | Public holidays are calculated in the plugin, for Germany and its states; those of parts of a state are left out. | decided | No network request; the region setting has no finer division than the state. |
| 10 | 2026-10-12 | The year planner writes only on *Save*. | decided | A year can be tried out before any note changes. |
| 11 | 2026-12-28 | The `README.md` shows what the plugin does and how to start; everything else moves to `docs/`: a guide per task, a reference, and the documents for development. | decided | The `README.md` had grown into the whole manual and was hard to find one's way in. |
| 12 | 2026-12-29 | The licence is the GNU General Public License, version 3 only; `package.json` says `GPL-3.0-only`. | decided | `LICENSE` held that text already, while `package.json` named another licence. |
| 13 | 2026-12-29 | The calculations have tests in `tests/`, run by Node's own runner after esbuild has bundled them with a stand-in for `obsidian`. | decided | A wrong balance is the worst error the plugin can have. The runner and esbuild are there anyway, so no dependency is added; only `@types/node` is raised, since version 16 does not know the runner. |
| 14 | 2026-12-29 | Year and month of a note's name are read from the first `YYYY-MM` in it; a name without one is read as before, from the first four digits and the first `-NN`. | decided | Another number before the date was taken for the month or year, against what the reference says; names that were read rightly stay as they are. |
| 15 | 2026-12-29 | The accumulated deviation of a week and a year is that of the month of their last day, or of today when they reach beyond it. | decided | Added up from the first month, it passed over a number set by hand and a month without a note, and showed another balance than the month. |
| 16 | 2026-12-29 | Tags in an entry's name decide its categories only when *Categories from entry names* is on; it is off by default. An entry without such a tag counts for its note's one category. | decided | Several activities can be tracked in one note. Names may hold tags already, and nobody's balance is to change unasked. |
| 17 | 2026-12-29 | An entry with several categories counts in full for each, and once in the total, the work time and the deviation. | decided | A rehearsal can be both work and music, but its hours have passed once. |
| 18 | 2026-12-29 | The charts draw shared time as a part of its own by default, or under the first category; the tags in names are shown as typed by default, or hidden. Both are settings. | decided | The charts have to add up to the total. Which reading is clearer depends on the vault. |
| 19 | 2026-12-29 | A new minor version shows one sentence with a link to its release, once and for 15 seconds; a fix shows nothing. The sentence ships with the plugin. | decided | A feature that is off by default is otherwise missed. Row 4 holds: nothing more is fetched. |
