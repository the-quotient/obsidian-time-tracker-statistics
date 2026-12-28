# Reports in notes

[Documentation](../README.md)

A code block shows the statistics of one period. Its command inserts it, and the name of the note says which period it shows:

| Report | Command | Name of the note | Example |
|---|---|---|---|
| Day | *Insert daily statistics* | begins with `YYYY-MM-DD` | `2026-02-01.md` |
| Week | *Insert weekly statistics* | contains `YYYY-Www` | `2026-W05.md` |
| Month | *Insert monthly statistics* | contains `YYYY-MM` | `2026-02.md` |
| Year | *Insert yearly statistics* | contains `YYYY` | `2026.md` |

An entry belongs to the day on which it was started, in your local time zone. The button beside the title refreshes the report; it does not refresh by itself while the note is open.

A target counts up to today, so the deviation of the current week, month or year says where you stand now. Today's own target counts only as far as you have met it ([how time is counted](../DATA-MODEL.md#how-time-is-counted)).

## The day

![The daily statistics](../images/note-day.png)

- A link to a running tracker anywhere in the vault.
- *Totals*: per category the duration, the target, the time counted towards it, the time remaining and the overtime, then the deviation. A day without a target says why, and all work on it is overtime.
- The accumulated deviation, with the carry-over.
- *Entries breakdown*: every entry of the day with its time, category and note.

With *Daily target period* set to *Week so far*, the column *Week so far* is added, and target, remaining time, overtime and deviation cover the week up to that day ([more](categories-and-targets.md#the-week-so-far)).

## The week

![The weekly statistics](../images/note-week.png)

One row per day, days off marked, with the total and the deviation of the week, then the time per note.

Weeks are numbered by the setting *First day of week*: ISO weeks, where week 1 contains 4 January, when they start on Monday; US weeks, where week 1 contains 1 January, when they start on Sunday.

## The month

![The first week of the monthly statistics](../images/note-month.png)

- The deviation carried over and the note it comes from.
- A table per week, with the deviation of the week and of the month so far.
- *End of month summary*: the deviation of the month, the total with the carry-over, the days off, vacation and sick days, and the time per note.

This block also stores the month's days off: [Time off and the carry-over](time-off.md).

## The year

![The yearly statistics](../images/note-year.png)

One row per month: work time, other time, target, deviation and the days off, with a link to the monthly note, then the time per note. The deviation is that of the year alone; the balance from one year to the next is carried by the monthly notes.

## Charts below the tables

![Charts below the monthly statistics](../images/note-charts.png)

*Show charts in notes* in the settings adds the dashboard's charts below the tables of every block. A click on a day or a month opens it in the dashboard. The setting is off by default.
