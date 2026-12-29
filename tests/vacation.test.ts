import assert from "node:assert/strict";
import { test } from "node:test";
import { getDayOffType, parseMonthConfig } from "../src/carry-over";
import { defaultSettings } from "../src/settings";
import {
    countVacationDays,
    formatVacationBalance,
    getCarriedVacation
} from "../src/vacation";

void test("vacation counts on weekdays of its year only", () => {
    // The block of the guide in October 2026: the 16th is a Friday.
    const config = parseMonthConfig(
        "vacationDays = [16, 17, 18]\nsickDays = []\ndaysOff = [6]"
    );
    const getType = (day: Date) =>
        day.getFullYear() === 2026 && day.getMonth() === 9
            ? getDayOffType(config, day.getDate()) : null;
    assert.equal(countVacationDays(2026, getType), 1);
    assert.equal(countVacationDays(2025, getType), 0);
    // Every weekday of 2026, the first and last day of the year included.
    assert.equal(countVacationDays(2026, () => "vacationDays"), 261);
    assert.equal(countVacationDays(2026, () => "sickDays"), 0);
});

void test("each year passes on what is left, or what was taken too much", async () => {
    const settings = {
        ...defaultSettings,
        vacationDaysPerYear: 30,
        vacationCarryOver: true,
        vacationFirstYear: 2025,
        vacationCarriedIntoFirstYear: 3
    };
    const used: Record<number, number> = { 2025: 28, 2026: 36, 2027: 20 };
    const carried = (year: number, more = {}) => getCarriedVacation(
        { ...settings, ...more }, year, y => Promise.resolve(used[y] ?? 0)
    );
    assert.equal(await carried(2024), 0);
    assert.equal(await carried(2025), 3);
    assert.equal(await carried(2026), 5);
    assert.equal(await carried(2027), -1);
    assert.equal(await carried(2028), 9);
    assert.equal(await carried(2026, { vacationCarryOver: false }), 0);
    assert.equal(await carried(2026, { vacationDaysPerYear: 0 }), 0);
});

void test("the balance reads as in the guide", () => {
    const balance = (used: number, allowance: number, carried: number) =>
        formatVacationBalance({ used, allowance, carried });
    assert.equal(balance(6, 30, 5), "6 of 35 (30 + 5 carried over) · 29 left");
    assert.equal(balance(6, 30, 0), "6 of 30 · 24 left");
    assert.equal(balance(40, 30, -1), "40 of 29 (30 − 1 carried over) · 11 over");
    assert.equal(balance(6, 0, 0), "6");
});
