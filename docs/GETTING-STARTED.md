# Getting started

[Documentation](README.md)

This page goes from a first tracker to a monthly balance. It assumes that the three plugins of [the README](../README.md#installation) are installed and enabled.

## 1. Track time in a tagged note

Make a note for something you work on, such as `Project Atlas`, and give it the tag `#work`. Insert a tracker with the command of Super Simple Time Tracker, name the segment and start it. Stop it when you are done.

The tag belongs to the note, not to the single entry: all time tracked in the note counts as *Work*. Time in a note without a known tag is shown as *Other*.

## 2. Look at the dashboard

Run *Open statistics dashboard* or click the chart icon in the ribbon. The day view shows the entry you just tracked. *Week*, *Month* and *Year* show the longer periods.

## 3. Set your target

Open *Settings → Time Tracker Statistics*. *Work* starts with a target of `08:00:00` per day. Change it to your own hours, or choose *Per week* and enter the hours of a week. [Categories and targets](guide/categories-and-targets.md) explains more than one category.

## 4. Put the report into a daily note

Make a note named after the day, such as `2026-02-02`, and run *Insert daily statistics*. The block shows the time, the target and the entries of that day. The name matters: the block reads the date from it.

To have the block in every daily note, put it into your template:

````md
```simple-time-tracker-statistics-day
```
````

## 5. Keep a monthly note

Make a note named after the month, such as `2026-02`, and run *Insert monthly statistics*. It shows each week with its deviation, and it is where your days off are stored. From the second month on, the balance of the month before is carried over by itself.

Set *Monthly notes folder* in the settings if these notes have a folder. The plugin then creates a missing one there when you mark a day off.

## 6. Mark your days off

Run *Plan days off for the year*, choose *Vacation* and drag over the days. *Save* writes them into the monthly notes. [Time off and the carry-over](guide/time-off.md) has the other ways.
