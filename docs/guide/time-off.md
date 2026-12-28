# Time off and the carry-over

[Documentation](../README.md)

The target holds from Monday to Friday; Saturday and Sunday never have one. Further days without a target are marked as *Day off*, *Vacation* or *Sick*. A day has one type; setting another replaces it.

The marks are stored in the statistics block of the monthly note and hold for every report and the dashboard.

## Marking single days

- In the dashboard, with *Day type* in the day view or *Days off* in the month view. The change is written at once.
- In the block of the monthly note, by hand:

````md
```simple-time-tracker-statistics-month
deviation = auto
vacationDays = [16, 17, 18]
sickDays = []
daysOff = [6]
```
````

When a month has no note, the dashboard and the planner create one in the *Monthly notes folder*.

## The year planner

Run *Plan days off for the year*, or click *Plan year* in the dashboard's month or year view. Choose a type and click or drag over the days. Marking a day again with the same type makes it a workday; weekends are skipped.

*Save* writes the changes into the monthly notes. *Cancel*, or closing the planner, discards them.

**Public holidays.** Choose a region under *Public holidays* in the settings: Germany as a whole or one of its states. The planner outlines the holidays, and *Fill public holidays* marks those on weekdays as days off. Days marked as vacation or sick keep their type. Holidays that hold in parts of a state only are not included: Corpus Christi in Saxony and Thuringia, Assumption Day in Bavaria.

**Vacation days.** With *Vacation days per year* set, the planner and the year view show how many are left. *Carry over vacation days* adds what is left at the end of a year to the next, such as *6 of 35 (30 + 5 carried over) · 29 left*; days taken beyond the allowance reduce the next year's. *First year counted* says where this starts, *Days carried into the first year* with how many.

## The carry-over

With `deviation = auto`, the balance of the month before is the starting value of the month. The plugin finds that month's note by its name, such as `2026-09.md` for `2026-10.md`, and goes back month by month until it reaches:

- a note with a number as its `deviation`, which is taken as it is, or
- a month without a note, which counts as `0`.

A month without a note breaks the chain, so keep one for every month, also for one in which you did not work. A block without a `deviation` line starts at `0`; the command and the dashboard write `auto`.

## Fixing the balance

A number as `deviation` sets the starting value by hand, in milliseconds. It is needed when a target changes, since past months are calculated with the targets as they are now:

1. Before the change, copy *Total accumulated deviation (ms)* from the summary of the last month under the old target.
2. Set it as `deviation` in the note of the first month under the new one.

An hour is `3600000`; time owing is negative.
