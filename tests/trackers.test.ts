import assert from "node:assert/strict";
import { test } from "node:test";
import type { App } from "obsidian";
import type TimeTrackerStatisticsPlugin from "../src/main";
import { defaultSettings } from "../src/settings";
import {
    MinimalDataviewApi,
    collectTrackedEntries,
    getPageCategory,
    getWorkingTimeMap,
    loadPageTrackers
} from "../src/statistics";
import { HOUR, MINUTE, api, category, entry, page, split } from "./helpers";

const WORK = category("Work", "08:00:00");
const LEISURE = category("Leisure", "00:00:00");

/** The local day and the hours of entries given as start and end in UTC. */
function daysOf(...times: [string, string][]): [string, number][] {
    const entries = times.map(([start, end]) => entry("x", start, end));
    return collectTrackedEntries([page("A", ["#work"], ...entries)], [WORK], api)
        .map(e => [e.dateKey, e.duration / HOUR]);
}

void test("an entry counts in full for the local day it was started on", () => {
    assert.deepEqual(
        daysOf(
            // 23:30 to 01:30 in summer time, then 00:30 to 01:30.
            ["2026-07-14T21:30:00Z", "2026-07-14T23:30:00Z"],
            ["2026-07-14T22:30:00Z", "2026-07-14T23:30:00Z"],
            // 23:30 to 01:30 in winter time.
            ["2026-01-14T22:30:00Z", "2026-01-15T00:30:00Z"]
        ),
        [["2026-07-14", 2], ["2026-07-15", 1], ["2026-01-14", 2]]
    );
});

void test("the day the clock goes forward has its 23 hours", () => {
    // 29 March 2026: 01:59 is followed by 03:00.
    assert.deepEqual(
        daysOf(
            ["2026-03-28T22:30:00Z", "2026-03-28T22:45:00Z"], // 23:30 the day before
            ["2026-03-28T23:00:00Z", "2026-03-29T22:00:00Z"], // midnight to midnight
            ["2026-03-29T00:30:00Z", "2026-03-29T01:30:00Z"], // 01:30 to 03:30
            ["2026-03-29T21:30:00Z", "2026-03-29T21:45:00Z"], // 23:30
            ["2026-03-29T22:30:00Z", "2026-03-29T22:45:00Z"]  // 00:30 the day after
        ),
        [
            ["2026-03-28", 0.25], ["2026-03-29", 23], ["2026-03-29", 1],
            ["2026-03-29", 0.25], ["2026-03-30", 0.25]
        ]
    );
});

void test("the day the clock goes back has its 25 hours", () => {
    // 25 October 2026: the hour from 02:00 to 03:00 comes twice.
    assert.deepEqual(
        daysOf(
            ["2026-10-24T21:30:00Z", "2026-10-24T21:45:00Z"], // 23:30 the day before
            ["2026-10-24T22:00:00Z", "2026-10-25T23:00:00Z"], // midnight to midnight
            ["2026-10-25T00:30:00Z", "2026-10-25T01:30:00Z"], // 02:30 to 02:30
            ["2026-10-25T22:30:00Z", "2026-10-25T22:45:00Z"], // 23:30
            ["2026-10-25T23:30:00Z", "2026-10-25T23:45:00Z"]  // 00:30 the day after
        ),
        [
            ["2026-10-24", 0.25], ["2026-10-25", 25], ["2026-10-25", 1],
            ["2026-10-25", 0.25], ["2026-10-26", 0.25]
        ]
    );
});

void test("a split entry counts once, each part for its own day", () => {
    const entries = collectTrackedEntries(
        [page("A", ["#work"], split(
            "Report",
            entry("Part 1", "2026-10-13T08:00:00Z", "2026-10-13T10:00:00Z"),
            split(
                "Part 2",
                entry("Draft", "2026-10-14T08:00:00Z", "2026-10-14T09:00:00Z"),
                entry("Check", "2026-10-14T10:00:00Z", "2026-10-14T10:30:00Z")
            )
        ))],
        [WORK],
        api
    );
    assert.deepEqual(
        entries.map(e => [e.dateKey, e.name, e.duration / MINUTE]),
        [
            ["2026-10-13", "Report -> Part 1", 120],
            ["2026-10-14", "Report -> Part 2 -> Draft", 60],
            ["2026-10-14", "Report -> Part 2 -> Check", 30]
        ]
    );
});

void test("a running entry counts up to now, one without a valid start not at all", () => {
    const entries = collectTrackedEntries(
        [page(
            "A",
            ["#work"],
            entry("running", "2026-10-14T13:00:00Z"),
            entry("no start", ""),
            entry("broken", "2026-13-45T08:00:00Z", "2026-10-14T13:00:00Z")
        )],
        [WORK],
        api
    );
    assert.deepEqual(
        entries.map(e => [e.name, e.duration / HOUR]),
        [["running", 2]]
    );
});

void test("the first category with a tag of the note wins, else Other", () => {
    const duty = category("Duty", "04:00:00", { tags: ["#work/duty"] });
    // Dataview lists the parents of a nested tag too.
    const tags = ["#work/duty", "#work"];
    assert.equal(getPageCategory(tags, [duty, WORK]), "Duty");
    assert.equal(getPageCategory(tags, [WORK, duty]), "Work");
    assert.equal(getPageCategory(["#work"], [duty, WORK]), "Work");
    assert.equal(getPageCategory(["#leisure", "#work"], [WORK, LEISURE]), "Work");
    assert.equal(getPageCategory(["#workshop"], [WORK, LEISURE]), "Other");
    assert.equal(getPageCategory([], [WORK, LEISURE]), "Other");
});

void test("a category may have several tags", () => {
    const work = category("Work", "08:00:00", { tags: ["#job", "#project"] });
    assert.equal(getPageCategory(["#project"], [work]), "Work");
    assert.equal(getPageCategory(["#job"], [work]), "Work");
});

void test("the days of a range are added up, its first and last included", () => {
    const pages = [
        page(
            "Project",
            ["#work"],
            entry("before", "2026-10-11T08:00:00Z", "2026-10-11T09:00:00Z"),
            entry("first", "2026-10-12T08:00:00Z", "2026-10-12T10:00:00Z"),
            entry("last", "2026-10-14T08:00:00Z", "2026-10-14T11:00:00Z"),
            entry("after", "2026-10-15T08:00:00Z", "2026-10-15T09:00:00Z")
        ),
        page(
            "Garden",
            ["#leisure"],
            entry("weeds", "2026-10-12T16:00:00Z", "2026-10-12T16:30:00Z")
        )
    ];
    const plugin = {
        settings: { ...defaultSettings, categories: [WORK, LEISURE] }
    } as TimeTrackerStatisticsPlugin;
    const map = getWorkingTimeMap(
        pages, plugin, api, "2026-10-12", "2026-10-14"
    );

    assert.deepEqual(Array.from(map.keys()), ["2026-10-12", "2026-10-14"]);
    assert.deepEqual(map.get("2026-10-12"), {
        totalDuration: 2.5 * HOUR,
        fileCategories: [["Work"], ["Leisure"]],
        pageNames: ["Project", "Garden"],
        entryNames: ["first", "weeds"],
        entryDurations: [2 * HOUR, 0.5 * HOUR]
    });
    assert.equal(map.get("2026-10-14")?.totalDuration, 3 * HOUR);
});

void test("the trackers of every note Dataview knows are loaded, with its tags", async () => {
    const tracker = { entries: [] };
    const dataview: MinimalDataviewApi = {
        pages: () => [
            { file: { path: "a/One.md", name: "One", tags: ["#work"] } },
            { file: { path: "Two.md", name: "Two" } },
            { file: { path: "Deleted.md", name: "Deleted" } },
            {}
        ]
    };
    const files: Record<string, { basename: string }> = {
        "a/One.md": { basename: "One" },
        "Two.md": { basename: "Two" }
    };
    const app = {
        vault: { getAbstractFileByPath: (path: string) => files[path] ?? null }
    } as unknown as App;

    const pages = await loadPageTrackers(dataview, app, {
        ...api,
        loadAllTrackers: path =>
            Promise.resolve(path === "a/One.md" ? [{ tracker }, { tracker }] : [])
    });
    assert.deepEqual(pages, [
        {
            path: "a/One.md", basename: "One", tags: ["#work"],
            trackers: [tracker, tracker]
        },
        { path: "Two.md", basename: "Two", tags: [], trackers: [] }
    ]);
});
