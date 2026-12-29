import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import {
    MonthConfigCache,
    PeriodRange,
    PeriodStats,
    PeriodType,
    computePeriodStats,
    getAccumulatedDeviation,
    getBalanceDay,
    getPeriodRange,
    getWeekNumber,
    getWeekStart,
    getWeekToDateRange,
    hourKey,
    toDateKey
} from "../src/period-view";
import {
    Category,
    TimeTrackerStatisticsSettings,
    defaultSettings
} from "../src/settings";
import {
    Entry,
    PageTrackers,
    collectTrackedEntries,
    computeCategoryTotals,
    getCategoryTotalsTable,
    getMonthCarryOver
} from "../src/statistics";
import { HOUR, api, category, entry, page } from "./helpers";
import { Vault, block } from "./vault";

/*
 * Three months of 2026, seen on Wednesday, 14 October, with 8h a day:
 *
 * August      21 target days, 8h each, and 1h on a Saturday     +1h
 * September   17 target days (a week of vacation), 8h each but
 *             5h on the 30th; 4h of leisure                     -3h
 * October     7 target days before today with 55h, 2h on a day
 *             off, 3h today                                     +1h
 *
 * August starts with 2h by hand: 3h into September, 0h into October, 1h now.
 */
const CATEGORIES = [category("Work", "08:00:00"), category("Leisure", "00:00:00")];
const NOTES = {
    "2026-08.md": block("deviation = 7200000"),
    "2026-09.md": block("deviation = auto", "vacationDays = [14, 15, 16, 17, 18]"),
    "2026-10.md": block("deviation = auto", "daysOff = [2]", "sickDays = [6]")
};
const OCTOBER: [number, number][] = [
    [1, 9], [2, 2], [5, 8], [7, 8], [8, 8], [9, 6], [12, 8], [13, 8], [14, 3]
];

function hours(month: number, day: number, duration: number): Entry {
    const start = Date.UTC(2026, month - 1, day, 7);
    return entry(
        "work",
        new Date(start).toISOString(),
        new Date(start + duration * HOUR).toISOString()
    );
}

function weekdays(month: number, last: number, off: number[]): number[] {
    return Array.from({ length: last }, (_, i) => i + 1).filter(day =>
        !off.includes(day) &&
        ![0, 6].includes(new Date(2026, month - 1, day).getDay()));
}

const PAGES = [
    page(
        "Project",
        ["#work"],
        ...weekdays(8, 31, []).map(day => hours(8, day, 8)),
        hours(8, 8, 1),
        ...weekdays(9, 30, [14, 15, 16, 17, 18]).map(day =>
            hours(9, day, day === 30 ? 5 : 8)),
        ...OCTOBER.map(([day, duration]) => hours(10, day, duration))
    ),
    page("Garden", ["#leisure"], hours(9, 12, 4))
];

beforeEach(() => {
    mock.timers.enable({
        apis: ["Date"], now: new Date("2026-10-14T15:00:00Z")
    });
});
afterEach(() => mock.timers.reset());

interface View {
    range: PeriodRange;
    stats: PeriodStats;
    /** In hours. */
    accumulated: number;
}

/** A period as the dashboard and the notes calculate it. */
async function view(
    period: PeriodType,
    day: Date,
    firstDayOfWeek = 1,
    notes: Record<string, string> = NOTES
): Promise<View> {
    const plugin = new Vault(notes).plugin({ categories: CATEGORIES });
    const entries = collectTrackedEntries(PAGES, CATEGORIES, api);
    const range = getPeriodRange(period, day, firstDayOfWeek);
    const months = new MonthConfigCache(plugin.app);
    await months.load(range.days);
    const stats = computePeriodStats(
        entries, CATEGORIES, range, months.getDayTargets(range.days, CATEGORIES)
    );
    const carryOver = await getMonthCarryOver(
        plugin, api, PAGES, months, getBalanceDay(range)
    );
    const accumulated = getAccumulatedDeviation(
        entries, CATEGORIES, months, range, carryOver
    );
    return { range, stats, accumulated: accumulated / HOUR };
}

function figures({ stats, accumulated }: View): Record<string, number> {
    return {
        total: stats.total / HOUR,
        work: stats.work / HOUR,
        target: stats.target / HOUR,
        active: stats.activeDays,
        accumulated
    };
}

const day = (month: number, date: number) => new Date(2026, month - 1, date);

void test("the months have the figures worked out by hand", async () => {
    assert.deepEqual(figures(await view("month", day(8, 15))),
        { total: 169, work: 169, target: 168, active: 22, accumulated: 3 });
    assert.deepEqual(figures(await view("month", day(9, 15))),
        { total: 137, work: 133, target: 136, active: 18, accumulated: 0 });
    assert.deepEqual(figures(await view("month", day(10, 14))),
        { total: 60, work: 60, target: 59, active: 9, accumulated: 1 });
});

void test("a week over two months counts the days of both", async () => {
    // 28 September to 4 October: 8 + 8 + 5 + 9 of 32h, and 2h on a day off.
    const expected =
        { total: 32, work: 32, target: 32, active: 5, accumulated: 3 };
    assert.deepEqual(figures(await view("week", day(10, 1))), expected);
    // From Sunday on it is 27 September to 3 October, with the same work.
    const sunday = await view("week", day(10, 1), 0);
    assert.equal(toDateKey(sunday.range.start), "2026-09-27");
    assert.equal(toDateKey(sunday.range.end), "2026-10-03");
    assert.deepEqual(figures(sunday), expected);
});

void test("a day has its own figures and the balance up to it", async () => {
    assert.deepEqual(figures(await view("day", day(10, 9))),
        { total: 6, work: 6, target: 8, active: 1, accumulated: 1 });
    assert.deepEqual(figures(await view("day", day(10, 2))),
        { total: 2, work: 2, target: 0, active: 1, accumulated: 3 });
    // Today only as far as it is met, tomorrow nothing yet.
    assert.deepEqual(figures(await view("day", day(10, 14))),
        { total: 3, work: 3, target: 3, active: 1, accumulated: 1 });
    assert.deepEqual(figures(await view("day", day(10, 15))),
        { total: 0, work: 0, target: 0, active: 0, accumulated: 1 });
});

void test("the days add up to the month, and the months to the year", async () => {
    const add = async (period: PeriodType, days: Date[]) => {
        const sum = { total: 0, work: 0, target: 0, active: 0 };
        for (const each of days) {
            const { total, work, target, active } =
                figures(await view(period, each));
            sum.total += total ?? 0;
            sum.work += work ?? 0;
            sum.target += target ?? 0;
            sum.active += active ?? 0;
        }
        return sum;
    };
    const whole = async (period: PeriodType, date: Date) => {
        const { total, work, target, active } = figures(await view(period, date));
        return { total, work, target, active };
    };
    for (const month of [8, 9, 10]) {
        const { range } = await view("month", day(month, 1));
        assert.deepEqual(
            await add("day", range.days), await whole("month", day(month, 1))
        );
    }
    // January to July have 152 weekdays without work or marks: 1216h.
    const year = await whole("year", day(5, 1));
    assert.deepEqual(year,
        { total: 366, work: 362, target: 1216 + 168 + 136 + 59, active: 49 });
    assert.deepEqual(
        await add("month", Array.from({ length: 12 }, (_, i) => day(i + 1, 1))),
        year
    );
});

void test("a number in a later month holds for the week and the year too", async () => {
    const notes = {
        ...NOTES,
        "2026-10.md": block("deviation = 36000000", "daysOff = [2]", "sickDays = [6]")
    };
    // 10h by hand, and 3h more until 4 October.
    const sunday = await view("day", day(10, 4), 1, notes);
    assert.equal(sunday.accumulated, 13);
    const week = await view("week", day(10, 1), 1, notes);
    assert.equal(week.accumulated, sunday.accumulated);
    // October until today adds 1h to the 10h.
    assert.equal((await view("month", day(10, 14), 1, notes)).accumulated, 11);
    assert.equal((await view("year", day(10, 14), 1, notes)).accumulated, 11);
    // A year or week that ended before the number does not know it.
    assert.equal((await view("month", day(9, 1), 1, notes)).accumulated, 0);
    assert.equal((await view("week", day(9, 23), 1, notes)).accumulated, 3);
});

void test("the week and the year show the balance of their last month", async () => {
    // Without a number in between, that is the balance of the month as well.
    assert.equal((await view("year", day(1, 1))).accumulated, 1);
    // A month without a note breaks the chain there too: October alone.
    const gap = {
        "2026-08.md": NOTES["2026-08.md"], "2026-10.md": NOTES["2026-10.md"]
    };
    assert.equal((await view("month", day(10, 14), 1, gap)).accumulated, 1);
    assert.equal((await view("year", day(10, 14), 1, gap)).accumulated, 1);
    assert.equal((await view("week", day(10, 1), 1, gap)).accumulated, 3);
});

void test("the balance is that of the last day, of today, or of the first day to come", () => {
    const balanceDay = (period: PeriodType, date: Date) =>
        toDateKey(getBalanceDay(getPeriodRange(period, date, 1)));
    assert.equal(balanceDay("month", day(9, 3)), "2026-09-30");
    assert.equal(balanceDay("year", day(2, 1)), "2026-10-14");
    assert.equal(balanceDay("day", day(10, 14)), "2026-10-14");
    assert.equal(balanceDay("week", day(12, 2)), "2026-11-30");
    assert.equal(balanceDay("year", new Date(2025, 5, 1)), "2025-12-31");
});

void test("a day off takes a fifth from a weekly target", async () => {
    const weekly = [category("Work", "20:00:00", { targetPeriod: "week" })];
    const months = new MonthConfigCache(new Vault(NOTES).plugin().app);
    const target = async (date: Date) => {
        const { days } = getPeriodRange("week", date, 1);
        await months.load(days);
        return Array.from(months.getDayTargets(days, weekly).values())
            .reduce((sum, time) => sum + time, 0) / HOUR;
    };
    assert.equal(await target(day(9, 21)), 20);
    assert.equal(await target(day(10, 5)), 16); // one sick day
    assert.equal(await target(day(9, 14)), 0);  // a week of vacation
});

void test("the weeks of a year start where ISO and the US have them", () => {
    const starts: [number, number, number, string][] = [
        [2026, 1, 1, "2025-12-29"], [2026, 53, 1, "2026-12-28"],
        [2027, 1, 1, "2027-01-04"], [2026, 40, 1, "2026-09-28"],
        [2026, 1, 0, "2025-12-28"], [2026, 40, 0, "2026-09-27"]
    ];
    for (const [year, week, first, start] of starts) {
        const date = getWeekStart(year, week, first);
        assert.equal(toDateKey(date), start);
        assert.equal(getWeekNumber(date, first), week);
    }
    // The Sunday ends a week that starts on Monday, and begins the other.
    assert.equal(getWeekNumber(day(10, 4), 1), 40);
    assert.equal(getWeekNumber(day(10, 4), 0), 41);
});

void test("the week so far ends with the day", () => {
    const keys = (date: Date, first: number) =>
        getWeekToDateRange(date, first).days.map(toDateKey);
    assert.deepEqual(keys(day(10, 7), 1),
        ["2026-10-05", "2026-10-06", "2026-10-07"]);
    assert.deepEqual(keys(day(10, 5), 1), ["2026-10-05"]);
    assert.deepEqual(keys(day(10, 5), 0), ["2026-10-04", "2026-10-05"]);
});

void test("a period has all its days when the clock changes", () => {
    assert.equal(getPeriodRange("month", day(3, 29), 1).days.length, 31);
    assert.equal(getPeriodRange("month", day(10, 25), 1).days.length, 31);
    assert.equal(getPeriodRange("year", day(3, 29), 1).days.length, 365);
    assert.equal(
        getPeriodRange("year", new Date(2028, 1, 29), 1).days.length, 366
    );
});

void test("the charts by hour split an entry by the clock, over midnight too", () => {
    // 23:30 to 01:30, tracked for 14 July.
    const entries = collectTrackedEntries(
        [page("A", ["#work"],
            entry("night", "2026-07-14T21:30:00Z", "2026-07-14T23:30:00Z"))],
        CATEGORIES,
        api
    );
    const stats = (date: number) => computePeriodStats(
        entries, CATEGORIES, getPeriodRange("day", day(7, date), 1), new Map()
    );
    const key = (date: string, hour: number) => hourKey(date, hour, "Work");
    assert.equal(stats(14).total, 2 * HOUR);
    assert.deepEqual(Object.fromEntries(stats(14).hourly),
        { [key("2026-07-14", 23)]: 0.5 * HOUR });
    assert.equal(stats(15).total, 0);
    assert.deepEqual(Object.fromEntries(stats(15).hourly), {
        [key("2026-07-15", 0)]: HOUR,
        [key("2026-07-15", 1)]: 0.5 * HOUR
    });
});

async function totalsOf(
    pages: PageTrackers[],
    categories: Category[],
    date: Date,
    more: Partial<TimeTrackerStatisticsSettings> = {}
) {
    const settings = { ...defaultSettings, categories, ...more };
    const months = new MonthConfigCache(new Vault(NOTES).plugin().app);
    await months.load([date]);
    return computeCategoryTotals(
        collectTrackedEntries(pages, categories, api),
        categories, months, date, settings
    );
}

void test("the day is measured against itself, or against the week so far", async () => {
    const read = async (date: Date, targetPeriod: "day" | "week") => {
        const totals = await totalsOf(PAGES, CATEGORIES, date, { targetPeriod });
        const row = totals.rows.find(r => r.name === "Work");
        return {
            duration: totals.duration / HOUR,
            tracked: totals.tracked / HOUR,
            target: (row?.balance?.target ?? 0) / HOUR,
            remaining: (row?.balance?.remaining ?? 0) / HOUR,
            deviation: totals.deviation / HOUR
        };
    };
    const friday = day(10, 9);
    assert.deepEqual(await read(friday, "day"),
        { duration: 6, tracked: 6, target: 8, remaining: 2, deviation: -2 });
    // Monday to Friday without the sick day: 30h of 32h.
    assert.deepEqual(await read(friday, "week"),
        { duration: 6, tracked: 30, target: 32, remaining: 2, deviation: -2 });
    // What remains of today is measured against the whole target.
    assert.deepEqual(await read(day(10, 14), "day"),
        { duration: 3, tracked: 3, target: 8, remaining: 5, deviation: 0 });
    assert.deepEqual(await read(day(10, 14), "week"),
        { duration: 3, tracked: 19, target: 24, remaining: 5, deviation: 0 });
});

void test("leisure is counted, but not towards the target", async () => {
    // 12 September is a Saturday with 4h of leisure and no work.
    const totals = await totalsOf(PAGES, CATEGORIES, day(9, 12));
    assert.equal(totals.duration, 4 * HOUR);
    assert.equal(totals.deviation, 0);
    assert.deepEqual(totals.rows.map(r => [r.name, r.balance]),
        [["Leisure", undefined]]);
});

void test("the table of a day shows what one category gave the other", async () => {
    const categories = [
        category("Duty", "04:00:00"),
        category("Qualification", "04:00:00", { fills: ["Duty"] })
    ];
    const pages = [
        page("Exam", ["#qualification"], hours(10, 9, 5)),
        page("Desk", ["#duty"], hours(10, 9, 2))
    ];
    const totals = await totalsOf(pages, categories, day(10, 9));
    const { header, rows } = getCategoryTotalsTable(
        totals, time => `${time / HOUR}h`
    );
    assert.deepEqual(header, [
        "Category", "Duration", "Target", "Counted", "Remaining", "Overtime"
    ]);
    assert.deepEqual(rows.map(r => r.cells), [
        ["Duty", "2h (+2h from Qualification)", "4h", "4h", "", ""],
        ["Qualification", "5h (-2h to Duty)", "4h", "3h", "1h", ""],
        ["Total", "7h", "", "", "", ""],
        ["Deviation", "-1h", "", "", "", ""]
    ]);
});
