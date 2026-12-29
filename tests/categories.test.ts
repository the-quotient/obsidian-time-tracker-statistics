import assert from "node:assert/strict";
import { test } from "node:test";
import { TimeTrackerStatisticsSettings, defaultSettings } from "../src/settings";
import {
    extractMonth,
    extractYear,
    getCategories,
    getCategoryBalances,
    getCategoryTarget,
    getCountedTime,
    getDailyTarget,
    isWorkCategory,
    parseTargetTime
} from "../src/statistics";
import { HOUR, MINUTE, category } from "./helpers";

const DUTY = category("Duty", "20:00:00", { targetPeriod: "week" });
const QUALIFICATION = category("Qualification", "04:00:00", { fills: ["Duty"] });
const DEVELOPMENT = category("Development", "00:00:00", { fills: ["Duty"] });
const LEISURE = category("Leisure", "00:00:00");

void test("a target is read as hours, minutes and seconds, beyond a day too", () => {
    assert.equal(parseTargetTime("08:00:00"), 8 * HOUR);
    assert.equal(parseTargetTime("07:42:30"), 7 * HOUR + 42.5 * MINUTE);
    assert.equal(parseTargetTime("38:30:00"), 38.5 * HOUR);
    assert.equal(parseTargetTime("00:00:00"), 0);
    assert.equal(parseTargetTime(""), 0);
});

void test("a target holds per day, or per week as a fifth for each weekday", () => {
    const week = { targetPeriod: "week" } as const;
    assert.equal(getCategoryTarget(category("A", "08:00:00")), 8 * HOUR);
    assert.equal(
        getCategoryTarget(category("A", "08:00:00", { targetPeriod: "day" })),
        8 * HOUR
    );
    assert.equal(getCategoryTarget(category("A", "20:00:00", week)), 4 * HOUR);
    assert.equal(
        getCategoryTarget(category("A", "38:30:00", week)),
        7 * HOUR + 42 * MINUTE
    );
});

void test("the daily target is the sum of all targets", () => {
    assert.equal(
        getDailyTarget([DUTY, QUALIFICATION, DEVELOPMENT, LEISURE]),
        8 * HOUR
    );
    assert.equal(getDailyTarget([LEISURE]), 0);
    assert.equal(getDailyTarget(defaultSettings.categories), 8 * HOUR);
});

void test("work is what has a target or fills one", () => {
    assert.equal(isWorkCategory(DUTY), true);
    assert.equal(isWorkCategory(DEVELOPMENT), true);
    assert.equal(isWorkCategory(LEISURE), false);
});

void test("target rules turned off are ignored and kept", () => {
    const settings: TimeTrackerStatisticsSettings = {
        ...defaultSettings,
        categories: [DUTY, QUALIFICATION, DEVELOPMENT]
    };
    const off = getCategories({ ...settings, targetRules: false });
    assert.deepEqual(off.map(c => c.fills), [[], [], []]);
    assert.deepEqual(off.map(isWorkCategory), [true, true, false]);
    assert.deepEqual(settings.categories.map(c => c.fills),
        [undefined, ["Duty"], ["Duty"]]);

    const on = getCategories({ ...settings, targetRules: true });
    assert.deepEqual(on.map(c => c.fills), [undefined, ["Duty"], ["Duty"]]);
    // The rules move time between categories; the target of the day stays.
    assert.equal(getDailyTarget(on), getDailyTarget(off));
});

void test("the balance of several days measures against their targets together", () => {
    // Three days of 4h duty and 4h qualification, which fills duty.
    const balances = getCategoryBalances(
        [DUTY, QUALIFICATION, LEISURE],
        3,
        [
            { categories: ["Duty"], duration: 7 * HOUR },
            { categories: ["Qualification"], duration: 15 * HOUR },
            { categories: ["Leisure"], duration: 2 * HOUR }
        ]
    );
    const duty = balances.get("Duty");
    const qualification = balances.get("Qualification");
    assert.ok(duty && qualification);
    assert.deepEqual(
        [duty.target, duty.remaining, duty.overtime, getCountedTime(duty)],
        [12 * HOUR, 0, 0, 12 * HOUR]
    );
    assert.deepEqual(
        [
            qualification.target, qualification.remaining,
            qualification.overtime, getCountedTime(qualification)
        ],
        [12 * HOUR, 2 * HOUR, 0, 10 * HOUR]
    );
    assert.equal(balances.has("Leisure"), false);
});

void test("on a day without a target all work is overtime", () => {
    const balances = getCategoryBalances(
        [DUTY], 0, [{ categories: ["Duty"], duration: 3 * HOUR }]
    );
    assert.equal(balances.get("Duty")?.remaining, 0);
    assert.equal(balances.get("Duty")?.overtime, 3 * HOUR);
});

void test("year and month are read from a note's name", () => {
    const names: [string, number | null, number | null][] = [
        ["2026-10.md", 2026, 10],
        ["2026-01 January.md", 2026, 1],
        ["Hours 2026-10.md", 2026, 10],
        ["2026-10-14.md", 2026, 10],
        ["2026.md", 2026, null],
        ["2026-W42.md", 2026, null],
        ["Hours.md", null, null]
    ];
    for (const [name, year, month] of names) {
        assert.equal(extractYear(name), year, name);
        assert.equal(extractMonth(name), month, name);
    }
});

void test("a number elsewhere in the name is not taken for the month or year", () => {
    for (const name of [
        "Team-12 2026-10.md", "Room 1204 2026-10.md", "2026-10 Team-12.md",
        "Room 1204-55 2026-10.md"
    ]) {
        assert.equal(extractYear(name), 2026, name);
        assert.equal(extractMonth(name), 10, name);
    }
    // Without YYYY-MM a name is read as it always was.
    assert.equal(extractYear("2026 month-10.md"), 2026);
    assert.equal(extractMonth("2026 month-10.md"), 10);
});
