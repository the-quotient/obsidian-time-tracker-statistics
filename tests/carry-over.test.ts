import assert from "node:assert/strict";
import { mock, test } from "node:test";
import {
    getCountedTarget,
    isTargetDay,
    parseMonthConfig,
    resolveCarryOver
} from "../src/carry-over";
import type { TimeTrackerStatisticsSettings } from "../src/settings";
import type { Entry } from "../src/statistics";
import { HOUR, api, category, entry, page } from "./helpers";
import { Vault, block } from "./vault";

const SETTINGS: Partial<TimeTrackerStatisticsSettings> = {
    categories: [
        category("Work", "08:00:00"), category("Leisure", "00:00:00")
    ]
};

/** Work on a day, from 08:00 UTC on. */
function work(day: string, hours: number): Entry {
    const start = `${day}T08:00:00.000Z`;
    return entry("work", start,
        new Date(Date.parse(start) + hours * HOUR).toISOString());
}

/** The deviation in hours a month starts with, on a day at noon. */
async function carriedInto(
    year: number,
    month: number,
    today: string,
    notes: Record<string, string>,
    entries: Entry[] = [],
    settings = SETTINGS
): Promise<number> {
    mock.timers.enable({ apis: ["Date"], now: new Date(`${today}T12:00:00`) });
    try {
        const { deviation } = await resolveCarryOver(
            new Vault(notes).plugin(settings),
            api,
            [
                page("Project", ["#work"], ...entries),
                page("Garden", ["#leisure"], work("2026-09-03", 5))
            ],
            year,
            month
        );
        return deviation / HOUR;
    } finally {
        mock.timers.reset();
    }
}

void test("weekends and marked days have no target", () => {
    const config = parseMonthConfig(
        "daysOff = [1]\nvacationDays = [2]\nsickDays = [5]"
    );
    // October 2026 begins on a Thursday; the 3rd and 4th are a weekend.
    assert.deepEqual(
        [1, 2, 3, 4, 5, 6, 9, 10].filter(day =>
            isTargetDay(2026, 10, day, config)),
        [6, 9]
    );
});

void test("today counts as far as it is met, a later day not at all", () => {
    const counted = (day: string, hours: number) =>
        getCountedTarget(day, "2026-10-14", 8 * HOUR, hours * HOUR) / HOUR;
    assert.equal(counted("2026-10-13", 3), 8);
    assert.equal(counted("2026-10-14", 0), 0);
    assert.equal(counted("2026-10-14", 3), 3);
    assert.equal(counted("2026-10-14", 10), 8);
    assert.equal(counted("2026-10-15", 3), 0);
});

void test("a month adds its work and takes off its target days", async () => {
    // September 2026: 22 weekdays, 4 of them marked, so 18 days or 144h.
    const notes = {
        "2026-09.md": block(
            "deviation = 3600000", "daysOff = [1]", "vacationDays = [2, 3]",
            "sickDays = [4]"
        )
    };
    const days = [
        "07", "08", "09", "10", "11", "14", "15", "16", "17", "18", "21", "22",
        "23", "24", "25", "28", "29"
    ].map(day => work(`2026-09-${day}`, 8));
    // 1h carried in, one day not worked, 3h on a Saturday, 2h on a sick day.
    const entries = [...days, work("2026-09-05", 3), work("2026-09-04", 2)];
    assert.equal(
        await carriedInto(2026, 10, "2026-10-14", notes, entries),
        1 - 8 + 3 + 2
    );
});

void test("the way back goes over the turn of the year and ends at a number", async () => {
    const notes = {
        "2025-11.md": block("deviation = 999999999"),
        // 23 weekdays less 4, from 2h on.
        "2025-12.md": block("deviation = 7200000", "daysOff = [24, 25, 26, 31]"),
        // 22 weekdays less 1.
        "2026-01.md": block("deviation = auto", "daysOff = [1]")
    };
    assert.equal(
        await carriedInto(2026, 2, "2026-10-14", notes),
        2 - 19 * 8 - 21 * 8
    );
});

void test("a month without a note breaks the chain and counts as 0", async () => {
    const notes = {
        "2026-07.md": block("deviation = 999999999"),
        "2026-09.md": block("deviation = auto")
    };
    // Work in the month without a note is not counted either.
    const entries = [work("2026-08-10", 8), work("2026-09-01", 9)];
    assert.equal(
        await carriedInto(2026, 10, "2026-10-14", notes, entries),
        9 - 22 * 8
    );
    assert.equal(
        await carriedInto(2026, 9, "2026-10-14", notes, entries), 0
    );
});

void test("a block without a deviation starts at 0", async () => {
    const notes = {
        "2026-08.md": block("deviation = 999999999"),
        "2026-09.md": block("daysOff = [1]")
    };
    assert.equal(
        await carriedInto(2026, 10, "2026-10-14", notes), -21 * 8
    );
});

void test("the month that runs takes off its past days, and today as far as it is met", async () => {
    // 1 to 13 October 2026 have 9 weekdays.
    const notes = { "2026-10.md": block("deviation = auto") };
    const past = [
        "01", "02", "05", "06", "07", "08", "09", "12", "13"
    ].map(day => work(`2026-10-${day}`, 8));
    const now = (hours: number) => carriedInto(
        2026, 11, "2026-10-14", notes, [...past, work("2026-10-14", hours)]
    );
    assert.equal(await now(0), 0);
    assert.equal(await now(3), 0);
    assert.equal(await now(10), 2);
});

void test("fixing the balance with the number the guide says keeps it", async () => {
    // The old target of 8h until September, 6h from October on.
    const entries = [work("2026-09-01", 9), work("2026-10-01", 9)];
    const sept = { "2026-09.md": block("deviation = auto") };
    const old = await carriedInto(2026, 10, "2026-11-10", sept, entries);
    assert.equal(old, 9 - 22 * 8);

    const fixed = {
        ...sept, "2026-10.md": block(`deviation = ${old * HOUR}`)
    };
    const six = { categories: [category("Work", "06:00:00")] };
    // October 2026 has 22 weekdays.
    assert.equal(
        await carriedInto(2026, 11, "2026-11-10", fixed, entries, six),
        old + 9 - 22 * 6
    );
});

void test("the way back ends after 240 months", async () => {
    const notes: Record<string, string> = {};
    for (let year = 2005; year <= 2026; year++) {
        for (let month = 1; month <= 12; month++) {
            const name = `${year}-${String(month).padStart(2, "0")}.md`;
            notes[name] = block("deviation = auto");
        }
    }
    // Work without a target of its own, so that only the entries count.
    const settings = {
        targetRules: true,
        categories: [category("Work", "00:00:00", { fills: ["Duty"] })]
    };
    // 240 months before October 2026 is October 2006.
    const entries = [work("2006-09-29", 5), work("2006-10-02", 3)];
    assert.equal(
        await carriedInto(2026, 10, "2026-10-14", notes, entries, settings), 3
    );
});
