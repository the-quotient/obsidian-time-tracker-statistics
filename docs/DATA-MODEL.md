# Data model

[Documentation](README.md)

## What is stored where

| Data | Place | The plugin |
|---|---|---|
| Tracked time | the tracker blocks of Super Simple Time Tracker | reads |
| Tags | the notes, through Dataview | reads |
| Days off, carried deviation | the block `simple-time-tracker-statistics-month` of the monthly note | reads and writes the lists of days |
| Settings | `data.json` in the plugin's folder | reads and writes |

Totals and deviations are never stored. They are calculated each time from the trackers and the current settings.

## The monthly note

A month's note is a Markdown file, anywhere in the vault, whose name contains the year and the month and which holds a monthly block. If several match, the first by path is taken; only the first monthly block in it counts.

A line of the block is `key = value`, the value as JSON or a plain word. The parameters are in [the reference](REFERENCE.md#code-blocks). If a day stands in several lists, its type is the first of *Day off*, *Vacation*, *Sick*.

When a mark is set, the plugin rewrites the three lists of days and leaves every other line and the rest of the note as they are. A list that is missing is added at the end of the block; a note without a block gets one at its end; a month without a note gets a new one with `deviation = auto`.

## The settings

`data.json` holds the fields of `TimeTrackerStatisticsSettings` in `src/settings.ts`. A missing field takes its default. Two are not shown in the settings tab as such:

- `lastSeenVersion`: the version that last ran, for the notice after a major update.
- `fills` of a category: the names of the categories it fills. Renaming a category in the settings tab renames it there too.

## How time is counted

- **Day**: an entry counts in full for the local day on which it was started. Only the charts by hour split it by the clock.
- **Category**: the first in the settings with a tag of the entry's note, else *Other*. With `entryTags` on, every category with a tag of the entry's name comes before it; if there is none, those of the entry it is a part of.
- **Several categories**: each gets the entry's full time. The total, the work time and the deviation count it once.
- **Work**: a category with a target, or one that fills others while *Target rules* is on. An entry is work when one of its categories is.
- **Daily target**: the sum of the targets per day, a weekly target divided by five. It holds on weekdays that are not marked.
- **Counted target**: a past day counts its whole target; today only as much as has been worked, since the rest can still be reached; a later day nothing.
- **Deviation**: the work time minus the counted target. Work on a day without a target is all deviation.
- **Accumulated deviation**: the deviation carried into the month plus that of the days since its start. A week or year shows that of its last month, or of today's when it reaches beyond today. The way back through the months ends after 240.
- **Remaining and overtime**: per category, after the target rules. Unlike the deviation, the remaining time of today is measured against the whole target.
