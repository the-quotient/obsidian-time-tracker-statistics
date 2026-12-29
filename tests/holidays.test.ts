import assert from "node:assert/strict";
import { test } from "node:test";
import {
    HOLIDAY_REGIONS,
    getEasterSunday,
    getPublicHolidays
} from "../src/holidays";

function key(date: Date): string {
    const pad = (value: number) => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-` +
        pad(date.getDate());
}

function days(year: number, region: string): string[] {
    return getPublicHolidays(year, region)
        .map(({ date }) => key(date).slice(5))
        .sort();
}

function has(year: number, region: string, day: string): boolean {
    return days(year, region).includes(day);
}

void test("Easter Sunday falls on its date, the earliest and the latest included", () => {
    const dates = [
        "1818-03-22", "1943-04-25", "2000-04-23", "2008-03-23", "2011-04-24",
        "2024-03-31", "2025-04-20", "2026-04-05", "2027-03-28", "2038-04-25"
    ];
    for (const date of dates) {
        assert.equal(key(getEasterSunday(Number(date.slice(0, 4)))), date);
    }
});

/** Those of 2026 in all of Germany, and what each state adds to them. */
const NATIONWIDE = [
    "01-01", "04-03", "04-06", "05-01", "05-14", "05-25", "10-03", "12-25",
    "12-26"
];
const ADDED: Record<string, string[]> = {
    "DE": [],
    "DE-BW": ["01-06", "06-04", "11-01"],
    "DE-BY": ["01-06", "06-04", "11-01"],
    "DE-BE": ["03-08"],
    "DE-BB": ["04-05", "05-24", "10-31"],
    "DE-HB": ["10-31"],
    "DE-HH": ["10-31"],
    "DE-HE": ["06-04"],
    "DE-MV": ["03-08", "10-31"],
    "DE-NI": ["10-31"],
    "DE-NW": ["06-04", "11-01"],
    "DE-RP": ["06-04", "11-01"],
    "DE-SL": ["06-04", "08-15", "11-01"],
    "DE-SN": ["10-31", "11-18"],
    "DE-ST": ["01-06", "10-31"],
    "DE-SH": ["10-31"],
    "DE-TH": ["09-20", "10-31"]
};

void test("every region has its public holidays of 2026", () => {
    const regions = HOLIDAY_REGIONS.map(({ id }) => id).filter(id => id);
    assert.deepEqual(regions.sort(), Object.keys(ADDED).sort());
    for (const region of regions) {
        assert.deepEqual(
            days(2026, region),
            [...NATIONWIDE, ...(ADDED[region] ?? [])].sort(),
            region
        );
    }
});

void test("a holiday counts from the year it was introduced", () => {
    const introduced: [string, string, number][] = [
        ["DE-BE", "03-08", 2019],
        ["DE-MV", "03-08", 2023],
        ["DE-TH", "09-20", 2019],
        ["DE-NI", "10-31", 2018]
    ];
    for (const [region, day, year] of introduced) {
        assert.equal(has(year, region, day), true, `${region} ${year}`);
        assert.equal(has(year + 1, region, day), true, `${region} ${year + 1}`);
        const before = day === "10-31" ? year - 2 : year - 1;
        assert.equal(has(before, region, day), false, `${region} ${before}`);
    }
});

void test("Reformation Day of 2017 was a holiday in every state", () => {
    for (const { id } of HOLIDAY_REGIONS) {
        if (id) assert.equal(has(2017, id, "10-31"), true, id);
    }
    assert.equal(has(2016, "DE-BY", "10-31"), false);
    assert.equal(has(2018, "DE-BY", "10-31"), false);
});

void test("Berlin has its one-off holidays, each in its year alone", () => {
    const once: [number, string][] = [
        [2020, "05-08"], [2025, "05-08"], [2028, "06-17"]
    ];
    for (const [year, day] of once) {
        assert.equal(has(year, "DE-BE", day), true, `${year}-${day}`);
        assert.equal(has(year, "DE-BB", day), false, `${year}-${day}`);
        assert.equal(has(year + 1, "DE-BE", day), false, `${year + 1}-${day}`);
    }
});

void test("the Day of Repentance and Prayer is the Wednesday before 23 November", () => {
    // In 2022 and 2033 the 23rd is itself a Wednesday.
    const dates: [number, string][] = [
        [2022, "11-16"], [2024, "11-20"], [2025, "11-19"], [2026, "11-18"],
        [2028, "11-22"], [2033, "11-16"]
    ];
    for (const [year, day] of dates) {
        assert.equal(has(year, "DE-SN", day), true, String(year));
    }
});

void test("no region and an unknown one have no holidays", () => {
    assert.deepEqual(getPublicHolidays(2026, ""), []);
    assert.deepEqual(getPublicHolidays(2026, "FR"), []);
});
