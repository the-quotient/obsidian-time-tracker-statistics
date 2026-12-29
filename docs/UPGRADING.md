# Upgrading

[Documentation](README.md)

Obsidian updates the plugin under *Settings → Community plugins*. Nothing has to be done by hand for any version so far.

## The promise

- A newer version reads the settings and the monthly notes of every older one. A new setting has a default that keeps the behaviour as it was.
- The plugin changes a note only when you mark a day, and then only the lists of days in the monthly block.
- A change that cannot keep this comes with a new major version and an entry here that says what to do.

## What changed in what is stored

| Version | Date | Change |
|---|---|---|
| 2.3.0 | 2026-12-29 | New settings: *Categories from entry names*, off by default, and with it *Shared time in charts* and *Hide tags in entry names*. While the first is off, every figure stays as it was. The fields of a category wrap in a narrow settings window instead of being cut off. After an update to a new minor version a sentence says once what is new. |
| 2.2.1 | 2026-12-29 | Nothing stored. The accumulated deviation of the dashboard's week and year is that of their last month, or of today's: a number set by hand in a later month and a month without a note now count there as in the month itself. The year planner knows Berlin's one-off holidays of 8 May 2020, 8 May 2025 and 17 June 2028; a year already planned is filled again by hand. The month in a note's name is read from `YYYY-MM`, also when another number stands before it: `Team-12 2026-10` was taken for December, so its figures and the balances after it change. A mark is no longer lost when a list of days stands twice in a monthly block. |
| 2.2.0 | 2026-10-12 | New settings for public holidays and vacation days; all empty or off by default. |
| 2.1.2 | 2026-10-12 | Nothing stored. Today's target counts only as far as it is met, so the deviation of the current day is no longer negative; time that fills another category is taken in the order it was tracked. |
| 2.1.1 | 2026-10-07 | A category's target can hold per week; without the new field it holds per day. *Daily target period* is new, *Day* by default. |
| 2.1.0 | 2026-10-07 | *Target rules* is new, off by default. |
| 2.0.0 | 2026-10-03 | The monthly block takes `deviation = auto`; a number works as before, and a block without the line still starts at `0`. New settings: *Monthly notes folder*, *Show charts in notes*. |
| 1.0.2 | 2026-10-03 | Nothing stored. Weekends have no target, the daily target is the sum of all targets, and entries are grouped by local date, so earlier balances can differ. |
