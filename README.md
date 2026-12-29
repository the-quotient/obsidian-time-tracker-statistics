# Time Tracker Statistics

See where your time went: this Obsidian plugin adds up the time you track in all notes of your vault, by day, week, month and year. It is a companion to [Super Simple Time Tracker](https://github.com/Ellpeck/ObsidianSimpleTimeTracker) by [Ellpeck](https://github.com/Ellpeck), which does the tracking.

![The dashboard's month view: totals, a calendar, the time per day and its distribution](docs/images/dashboard-month.png)

It is for anyone who tracks time in Obsidian, be it work, study, sport or a hobby. Targets are optional: set them if you have hours to meet, and the plugin also shows how far you are and carries the balance over. All pictures show an invented vault.

## Features

**Report in your notes.** A code block in a daily, weekly, monthly or yearly note shows the time of that period; the note's name says which one. [More](docs/guide/reports.md)

![The daily statistics in a note](docs/images/note-day.png)

**Show the same time as charts.** The dashboard opens over any note, with a view for the year, the month, the week and the day. [More](docs/guide/dashboard.md)

![The week view: a heatmap of the hours, and each day against its target](docs/images/dashboard-week.png)

**Sort time into categories with targets.** The tags of a note decide its category. A target holds per day or per week, and the time of one category can fill the target of another. [More](docs/guide/categories-and-targets.md)

**Leave out the days you do not work.** Weekends have no target. Mark days off, vacation and sick days one at a time or for the whole year, with the public holidays of Germany and its states. [More](docs/guide/time-off.md)

**Carry the balance over.** Each month starts with the hours the month before left over or owing. [More](docs/guide/time-off.md#the-carry-over)

## Installation

In Obsidian, open *Settings → Community plugins → Browse*, and install and enable these three:

| Plugin | For |
|---|---|
| Super Simple Time Tracker | the trackers in your notes |
| Dataview | finding the notes and their tags |
| Time Tracker Statistics | this plugin |

It needs Obsidian 1.11.0 or later and is not limited to the desktop. [Development](docs/DEVELOPMENT.md) says how to build it from a checkout.

## Getting started

1. Tag a note `#work` and track some time in it with Super Simple Time Tracker.
2. Run the command *Open statistics dashboard*.

[Getting started](docs/GETTING-STARTED.md) walks through a first week, from the tracker to the monthly balance.

## Documentation

- [Getting started](docs/GETTING-STARTED.md)
- Guides: [reports in notes](docs/guide/reports.md), [the dashboard](docs/guide/dashboard.md), [categories and targets](docs/guide/categories-and-targets.md), [time off and the carry-over](docs/guide/time-off.md)
- [All commands, code blocks and settings](docs/REFERENCE.md)
- [Development](docs/DEVELOPMENT.md) and [the detailed contracts](docs/README.md)

## Network use

After an update to a new major version, such as `3.0.0`, the plugin fetches that release's notes once from the GitHub API (`api.github.com`) and shows them in a notice. It sends and receives nothing else.

## How it is made

This repository is developed using [Claude Code](https://claude.com/claude-code).
