import assert from "node:assert/strict";
import { test } from "node:test";
import {
    MonthConfig,
    applyDayTypes,
    findMonthNote,
    getDayOffType,
    getMonthRange,
    parseMonthConfig,
    setDayOffType,
    setDayTypes
} from "../src/carry-over";
import { Vault, block } from "./vault";

const EMPTY: MonthConfig = {
    deviation: 0, daysOff: [], vacationDays: [], sickDays: []
};

void test("the block of the guide is read", () => {
    assert.deepEqual(
        parseMonthConfig([
            "deviation = auto",
            "vacationDays = [16, 17, 18]",
            "sickDays = []",
            "daysOff = [6]"
        ].join("\n")),
        {
            deviation: "auto", daysOff: [6], vacationDays: [16, 17, 18],
            sickDays: []
        }
    );
});

void test("the deviation is auto or a number, and 0 for anything else", () => {
    const read = (line: string) => parseMonthConfig(line).deviation;
    assert.equal(read("deviation = auto"), "auto");
    assert.equal(read("deviation = \"auto\""), "auto");
    assert.equal(read("deviation=-45000000"), -45000000);
    assert.equal(read("deviation = 3600000\r"), 3600000);
    assert.equal(read("deviation = soon"), 0);
    assert.equal(read("deviation ="), 0);
    assert.equal(read(""), 0);
});

void test("what is no list of days is no day off", () => {
    assert.deepEqual(
        parseMonthConfig([
            "daysOff = 6",
            "vacationDays = [1, \"2\", 2.5, 3]",
            "sickDays = [4, 5",
            "a line of text"
        ].join("\n")),
        { ...EMPTY, vacationDays: [1, 3] }
    );
});

void test("a day in several lists is a day off first, then vacation, then sick", () => {
    const config = {
        ...EMPTY, daysOff: [1], vacationDays: [1, 2], sickDays: [1, 2, 3]
    };
    assert.deepEqual(
        [1, 2, 3, 4].map(day => getDayOffType(config, day)),
        ["daysOff", "vacationDays", "sickDays", null]
    );
});

void test("a month has its days, February those of its year", () => {
    const end = (year: number, month: number) =>
        getMonthRange(year, month)?.endDate;
    assert.equal(end(2026, 2), "2026-02-28");
    assert.equal(end(2028, 2), "2028-02-29");
    assert.equal(end(2000, 2), "2000-02-29");
    assert.equal(end(2100, 2), "2100-02-28");
    assert.equal(end(2026, 12), "2026-12-31");
    assert.equal(getMonthRange(2026, 13), null);
});

void test("a new mark replaces the old one of that day alone", () => {
    const base: MonthConfig = {
        deviation: 5, daysOff: [6], vacationDays: [16, 18], sickDays: [2]
    };
    const changed = applyDayTypes(base, new Map([
        [16, "sickDays"], [17, "vacationDays"], [6, null], [1, "sickDays"]
    ] as const));
    assert.deepEqual(changed, {
        deviation: 5, daysOff: [], vacationDays: [17, 18], sickDays: [1, 2, 16]
    });
    assert.deepEqual(base.vacationDays, [16, 18]);
});

void test("the note is found anywhere by its name, the first by path that has a block", async () => {
    const vault = new Vault({
        "b/2026-10.md": block("deviation = 2"),
        "a/2026-10-14.md": "A daily note without a block.\n",
        "a/Hours 2026-10.md": "Text\n\n" + block("deviation = 1") +
            "\n" + block("deviation = 9"),
        "a/2026-09.md": block("deviation = 3")
    });
    const { app } = vault.plugin();
    const note = await findMonthNote(app, 2026, 10);
    assert.equal(note?.file.path, "a/Hours 2026-10.md");
    assert.equal(note?.config.deviation, 1);
    assert.equal(await findMonthNote(app, 2026, 11), null);
    assert.equal(await findMonthNote(app, 2025, 10), null);
});

void test("a mark changes only the lists of days", async () => {
    const before = "---\ntags: [month]\n---\n# October  \n\n";
    const after = "\nMy notes: daysOff = [9]\n\n```js\nx = 1\n```\n";
    const vault = new Vault({
        "2026-10.md": before + block(
            "  deviation=-45000000",
            "",
            "sickDays = [2]",
            "note = keep = this",
            "vacationDays=[16,17]",
            "daysOff = []"
        ) + after
    });
    await setDayOffType(vault.plugin(), 2026, 10, 5, "vacationDays");
    assert.equal(vault.notes["2026-10.md"], before + block(
        "  deviation=-45000000",
        "",
        "sickDays = [2]",
        "note = keep = this",
        "vacationDays = [5, 16, 17]",
        "daysOff = []"
    ) + after);
});

void test("a missing list is added at the end of the block", async () => {
    const vault = new Vault({
        "2026-10.md": block("deviation = auto", "daysOff = [3]", "") + "Text\n"
    });
    await setDayOffType(vault.plugin(), 2026, 10, 5, "sickDays");
    assert.equal(vault.notes["2026-10.md"], block(
        "deviation = auto", "daysOff = [3]", "vacationDays = []",
        "sickDays = [5]", ""
    ) + "Text\n");
});

const NEW_BLOCK = block(
    "deviation = auto", "daysOff = []", "vacationDays = [5]", "sickDays = []"
);

void test("a note without a block gets one at its end", async () => {
    const texts: [string, string][] = [
        ["", ""],
        ["Text", "Text\n\n"],
        ["Text\n", "Text\n\n"],
        ["Text\n\n", "Text\n\n"]
    ];
    for (const [text, kept] of texts) {
        const vault = new Vault({ "2026-10.md": text });
        await setDayOffType(vault.plugin(), 2026, 10, 5, "vacationDays");
        assert.equal(
            vault.notes["2026-10.md"], kept + NEW_BLOCK, JSON.stringify(text)
        );
    }
});

void test("a month without a note gets one in the monthly notes folder", async () => {
    const vault = new Vault();
    const inRoot = await setDayOffType(
        vault.plugin(), 2026, 3, 5, "vacationDays"
    );
    assert.equal(inRoot.file.path, "2026-03.md");
    assert.deepEqual(vault.folders, []);

    const plugin = vault.plugin({ monthlyNotesFolder: "/Journal//Months/" });
    await setDayOffType(plugin, 2026, 10, 5, "vacationDays");
    await setDayOffType(plugin, 2026, 11, 5, "vacationDays");
    assert.deepEqual(vault.folders, ["Journal/Months"]);
    assert.deepEqual(vault.notes, {
        "2026-03.md": NEW_BLOCK,
        "Journal/Months/2026-10.md": NEW_BLOCK,
        "Journal/Months/2026-11.md": NEW_BLOCK
    });
});

void test("what was written is read again, also from a block with a list twice", async () => {
    for (const lines of [
        ["deviation = auto"],
        ["daysOff = [1]", "vacationDays = [2]", "daysOff = [8, 9]"]
    ]) {
        const vault = new Vault({ "2026-10.md": block(...lines) });
        const plugin = vault.plugin();
        const written = await setDayTypes(plugin, 2026, 10, new Map([
            [20, "daysOff"], [2, null]
        ] as const));
        const read = await findMonthNote(plugin.app, 2026, 10);
        assert.deepEqual(read?.config, written.config);
        assert.equal(getDayOffType(written.config, 20), "daysOff");
    }
});
