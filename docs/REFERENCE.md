# Commands, code blocks and settings

[Documentation](README.md)

## Commands

| Command | What it does |
|---|---|
| *Open statistics dashboard* | opens the day view; also the ribbon icon |
| *Open statistics dashboard: year view*, *month view*, *week view*, *day view* | opens that view |
| *Plan days off for the year* | opens the year planner at the current year |
| *Insert daily statistics* | inserts the block at the cursor; the same for *weekly*, *monthly* and *yearly* |

## Code blocks

| Block | The note's name | Parameters |
|---|---|---|
| `simple-time-tracker-statistics-day` | begins with `YYYY-MM-DD` | none |
| `simple-time-tracker-statistics-week` | contains `YYYY-Www` | none |
| `simple-time-tracker-statistics-month` | contains `YYYY-MM` | below |
| `simple-time-tracker-statistics-year` | contains `YYYY` | none |

The parameters of the monthly block, one `key = value` per line:

| Parameter | Value | Without it | Meaning |
|---|---|---|---|
| `deviation` | `auto` or a number of milliseconds | `0` | the deviation the month starts with: `auto` takes it [from the month before](guide/time-off.md#the-carry-over) |
| `daysOff` | a list of days, such as `[1, 2]` | none | public holidays and other days off; weekends need no entry |
| `vacationDays` | a list of days | none | vacation |
| `sickDays` | a list of days | none | sick leave |

## Settings

| Setting | Default | Meaning |
|---|---|---|
| Categories | *Work*, `#work`, `08:00:00` per day; *Leisure*, `#leisure`, `00:00:00` | name, tags, target, per day or per week ([more](guide/categories-and-targets.md)) |
| *Target rules* | off | shows and applies the categories a category fills ([more](guide/categories-and-targets.md#letting-one-category-fill-another)) |
| *Categories from entry names* | off | lets the tags in an entry's name decide its categories ([more](guide/categories-and-targets.md#categories-from-entry-names)) |
| *Shared time in charts* | *As a part of its own* | how the charts draw an entry with several categories; shown while *Categories from entry names* is on |
| *Hide tags in entry names* | off | leaves the tags out of the names in the reports; shown while *Categories from entry names* is on |
| *Daily target period* | *Day* | whether the daily statistics compare the day or the week so far with its target ([more](guide/categories-and-targets.md#the-week-so-far)) |
| *First day of week* | *Monday* | the start of the week, and ISO or US week numbers |
| *Monthly notes folder* | the vault's root | where a missing monthly note is created; existing ones are found anywhere |
| *Public holidays* | *None* | the region whose holidays the year planner shows; calculated in the plugin, without the network |
| *Vacation days per year* | empty | the allowance; empty shows only the days taken |
| *Carry over vacation days* | off | adds the days left to the next year |
| *First year counted* | the current year when the carry-over is turned on | where the carry-over starts |
| *Days carried into the first year* | `0` | the days left from before |
| *Show charts in notes* | off | the dashboard's charts below the tables of every block |
