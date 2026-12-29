import assert from "node:assert/strict";
import { test } from "node:test";
import {
    MonthConfigCache,
    computePeriodStats,
    getPeriodRange,
    getSeries
} from "../src/period-view";
import { defaultSettings } from "../src/settings";
import {
    Entry,
    EntrySettings,
    collectTrackedEntries,
    computeCategoryTotals,
    getMonthCarryOver,
    getNameTags,
    removeNameTags
} from "../src/statistics";
import { HOUR, api, category, entry, page, split } from "./helpers";
import { Vault, block } from "./vault";

const WORK = category("Work", "08:00:00");
const MUSIC = category("Music", "00:00:00");
const GAME = category("Game", "00:00:00");
const CATEGORIES = [WORK, MUSIC, GAME];
const ON = { ...defaultSettings, entryTags: true };
const DAY = new Date(2026, 9, 12);

/** An entry on 12 October 2026 from `start` o'clock UTC. */
function at(start: number, hours: number, name: string): Entry {
    const time = (hour: number) =>
        new Date(Date.UTC(2026, 9, 12, hour)).toISOString();
    return entry(name, time(start), time(start + hours));
}

function categoriesOf(
    tags: string[],
    entries: Entry[],
    settings?: EntrySettings
): string[][] {
    return collectTrackedEntries(
        [page("Daily", tags, ...entries)], CATEGORIES, api, settings
    ).map(e => e.categories);
}

void test("tags in a name are read as Obsidian reads them", () => {
    assert.deepEqual(getNameTags("Rehearsal #work #music"), ["#work", "#music"]);
    assert.deepEqual(getNameTags("#work, then #Übung!"), ["#work", "#Übung"]);
    assert.deepEqual(getNameTags("Report #work/duty/a"),
        ["#work", "#work/duty", "#work/duty/a"]);
    assert.deepEqual(getNameTags("Issue #42, C#, a#work, # work"), []);
    assert.deepEqual(getNameTags(""), []);
});

void test("without the setting a tag in a name changes nothing", () => {
    const entries = [at(6, 1, "Rehearsal #music"), at(7, 1, "Chess #game #music")];
    for (const settings of [
        undefined,
        defaultSettings,
        { ...defaultSettings, sharedTime: "first", hideEntryTags: true } as const
    ]) {
        assert.deepEqual(categoriesOf(["#work"], entries, settings),
            [["Work"], ["Work"]]);
    }
});

void test("an entry counts for every category named in it, else for its note's", () => {
    assert.deepEqual(
        categoriesOf(["#music", "#work"], [
            at(6, 1, "Chess #game"),
            at(7, 1, "Rehearsal #music #work"),
            at(8, 1, "Mail"),
            at(9, 1, "Walk #unknown"),
            at(10, 1, "Workshop #workshop"),
            at(11, 1, "Report #work/duty")
        ], ON),
        // The note's category is the first in the settings, also with two tags.
        [["Game"], ["Work", "Music"], ["Work"], ["Work"], ["Work"], ["Work"]]
    );
    assert.deepEqual(categoriesOf([], [at(6, 1, "Mail")], ON), [["Other"]]);
});

void test("a part of a split entry takes the categories of the entry above it", () => {
    assert.deepEqual(
        categoriesOf(["#work"], [
            split(
                "Evening #music #game",
                at(6, 1, "Part 1"),
                at(7, 1, "Part 2 #work"),
                split("Part 3", at(8, 1, "a"), at(9, 1, "b #game"))
            ),
            split("Day", at(10, 1, "Part 1"))
        ], ON),
        [["Music", "Game"], ["Work"], ["Music", "Game"], ["Game"], ["Work"]]
    );
});

void test("two categories of the same name count an entry once", () => {
    const entries = collectTrackedEntries(
        [page("Daily", [], at(6, 2, "Both #a #b"))],
        [category("Work", "08:00:00", { tags: ["#a"] }),
            category("Work", "00:00:00", { tags: ["#b"] })],
        api,
        ON
    );
    assert.deepEqual(entries.map(e => e.categories), [["Work"]]);
});

async function dayOf(
    entries: Entry[],
    categories = CATEGORIES,
    more: Partial<EntrySettings> = {}
) {
    const settings = { ...ON, categories, ...more };
    const months = new MonthConfigCache(new Vault().plugin().app);
    await months.load([DAY]);
    const tracked = collectTrackedEntries(
        [page("Daily", [], ...entries)], categories, api, settings
    );
    const range = getPeriodRange("day", DAY, 1);
    return {
        totals: computeCategoryTotals(tracked, categories, months, DAY, settings),
        stats: computePeriodStats(tracked, categories, range,
            months.getDayTargets(range.days, categories))
    };
}

void test("a shared entry counts in full for each category and once in the day", async () => {
    const { totals, stats } = await dayOf([
        at(6, 2, "Rehearsal #work #music"),
        at(8, 1, "Piano #music")
    ]);
    const durations = Object.fromEntries(
        totals.rows.map(row => [row.name, row.duration / HOUR]));
    assert.deepEqual(durations, { Work: 2, Music: 3 });
    assert.equal(totals.duration, 3 * HOUR);
    assert.equal(totals.tracked, 3 * HOUR);
    assert.equal(totals.deviation, -6 * HOUR);
    assert.equal(stats.total, 3 * HOUR);
    assert.equal(stats.work, 2 * HOUR);
    // The parts of the charts add up to the total.
    assert.deepEqual(Object.fromEntries(stats.byPart),
        { "Work + Music": 2 * HOUR, "Music": HOUR });
});

void test("an entry of two categories with a target is work once", async () => {
    const both = [category("Work", "04:00:00"), category("Music", "04:00:00")];
    const { totals, stats } = await dayOf([at(6, 4, "Rehearsal #work #music")], both);
    assert.deepEqual(totals.rows.map(row => row.balance?.remaining), [0, 0]);
    assert.equal(stats.work, 4 * HOUR);
    assert.equal(totals.deviation, -4 * HOUR);
});

void test("the carry-over follows the setting", async () => {
    // 1 September 2026 is the only day with a target and time: 11h, 2h of them a game.
    const pages = [page("Daily", ["#work"],
        entry("Report", "2026-09-01T06:00:00Z", "2026-09-01T14:00:00Z"),
        entry("Chess #game", "2026-09-01T15:00:00Z", "2026-09-01T17:00:00Z"),
        entry("Set #music #work", "2026-09-01T17:00:00Z", "2026-09-01T18:00:00Z")
    )];
    const daysOff = Array.from({ length: 29 }, (_, i) => i + 2).join(", ");
    const carryOver = async (entryTags: boolean) => {
        const plugin = new Vault({
            "2026-09.md": block("deviation = 0", `daysOff = [${daysOff}]`),
            "2026-10.md": block("deviation = auto")
        }).plugin({ categories: CATEGORIES, entryTags });
        const months = new MonthConfigCache(plugin.app);
        await months.load([DAY]);
        return await getMonthCarryOver(plugin, api, pages, months, DAY) / HOUR;
    };
    assert.equal(await carryOver(false), 3);
    assert.equal(await carryOver(true), 1);
});

void test("the charts draw shared time as its own part, or under the first category", async () => {
    const entries = [at(6, 2, "Rehearsal #work #music"), at(8, 1, "Piano #music")];
    const read = async (sharedTime: "own" | "first") => {
        const { stats } = await dayOf(entries, CATEGORIES, { sharedTime });
        return getSeries(CATEGORIES, stats).map(s =>
            [s.label, s.colorClass, (stats.byPart.get(s.key) ?? 0) / HOUR]);
    };
    assert.deepEqual(await read("own"), [
        ["Music", "stt-series-2", 1],
        ["Work + Music", "stt-series-4", 2]
    ]);
    assert.deepEqual(await read("first"), [
        ["Work", "stt-series-1", 2],
        ["Music", "stt-series-2", 1]
    ]);
});

void test("tags in names are hidden only when both settings are on", () => {
    assert.equal(removeNameTags("Rehearsal #work #music"), "Rehearsal");
    assert.equal(removeNameTags("Set #work/duty for Issue #42"), "Set for Issue #42");
    assert.equal(removeNameTags("#work"), "#work");

    const names = (more: Partial<EntrySettings>) => collectTrackedEntries(
        [page("Daily", [], split("Evening #music", at(6, 1, "Part 1 #work")))],
        CATEGORIES, api, { ...defaultSettings, ...more }
    ).map(e => e.name);
    const typed = ["Evening #music -> Part 1 #work"];
    assert.deepEqual(names({}), typed);
    assert.deepEqual(names({ entryTags: true }), typed);
    assert.deepEqual(names({ hideEntryTags: true }), typed);
    assert.deepEqual(names({ entryTags: true, hideEntryTags: true }),
        ["Evening -> Part 1"]);
});

void test("the table of the guide on entry names holds", () => {
    assert.deepEqual(
        categoriesOf(["#work"], [
            at(6, 1, "Emails"),
            at(7, 1, "Chess #game"),
            at(8, 2, "Rehearsal #work #music"),
            at(10, 1, "Walk #unknown")
        ], ON),
        [["Work"], ["Game"], ["Work", "Music"], ["Work"]]
    );
});
