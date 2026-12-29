# Categories and targets

[Documentation](../README.md)

A category collects the time of all notes that carry one of its tags. A new installation has two: *Work* for `#work`, with a target of eight hours a day, and *Leisure* for `#leisure`, without a target.

## Setting up a category

In *Settings → Time Tracker Statistics* each category has:

- **a name**, shown in every report;
- **tags**, separated by commas, with the `#`. A nested tag counts for its parents too: a note with `#work/duty` is found by `#work`. When several categories match a note, the first in the list wins, so put the narrower one first. A note that matches none counts as *Other*;
- **a target** as `HH:mm:ss`, *Per day* or *Per week*. A weekly target is spread over the five weekdays: `20:00:00` per week is `04:00:00` per day, and a day off reduces the week by one fifth.

A category with a target is work. So is one without a target that fills another's, as below. The rest is *Other duration*. The daily target is the sum of all targets.

Target and deviation of past periods are calculated with the categories as they are now. To keep an old balance after a change, [fix it with a number](time-off.md#fixing-the-balance).

## Categories from entry names

All time in a note counts for the note's category. To track several activities in one note, such as a daily note, turn on *Categories from entry names* and write the tag into the name of the entry. It is off by default, and tags in names then change nothing.

In a note tagged `#work`, with the categories *Work*, *Music* and *Game*:

| Entry | Counts for |
|---|---|
| `Emails` | *Work*, from the note |
| `Chess #game` | *Game* |
| `Rehearsal #work #music` | *Work* and *Music* |
| `Walk #unknown` | *Work*, from the note, since no category has that tag |

A part of a split entry takes the categories of the entry above it, unless its own name holds a tag of a category.

An entry with several categories counts in full for each of them, for their targets too, but once in the total, the work time and the deviation. So the categories can add up to more than the total. An entry does not fill the target of a category it counts for already.

The charts add up to the total. *Shared time in charts* says how they draw such an entry: as a part of its own, *Work + Music*, or under its first category in the order of the settings. *Hide tags in entry names* shows `Rehearsal` instead of `Rehearsal #work #music` in the reports; the tracker keeps the name.

Past periods are calculated anew when the setting is turned on or off, so the accumulated deviation can change where names hold tags of a category.

## Letting one category fill another

*Target rules* lets the time of one category fill the target of others. It is off by default; turned off again, the rules are ignored but kept.

For each category, choose the categories it fills. Its time goes to their open targets first, in the order chosen, and only the rest counts for its own. Say *Duty* and *Qualification* have four hours each, and *Qualification* fills *Duty*:

| Duty tracked | Qualification tracked | Duty | Qualification |
|---|---|---|---|
| 2h | 5h | full, 2h from qualification | 1h remaining |
| 4h | 5h | full | 1h overtime |
| 5h | 2h | 1h overtime | 2h remaining |

A category can fill only categories that have a target, but needs none itself. *Tool development* without a target could fill *Duty*, then *Qualification*; what is left after both are full is overtime.

Fillers give their time in the order it was tracked. The rules move remaining time and overtime between the categories of a day. The daily target and the deviation stay the same, since they count all work together.

## The week so far

By default, the daily statistics compare a day with its own target. With *Daily target period* set to *Week so far*, they compare the week up to that day with the target of its days up to then, and the target rules work on the time of the whole week so far.

This suits work that balances out over the week, such as duty on some days and qualification on others. The tiles *Target* and *Deviation* of the dashboard's day view follow the setting.
