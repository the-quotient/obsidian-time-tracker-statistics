import assert from "node:assert/strict";
import { test } from "node:test";
import {
    CategoryBalance,
    CategoryRule,
    TrackedPiece,
    computeCategoryBalances
} from "../src/target-rules";

const HOUR = 3_600_000;

function rule(name: string, hours: number, ...fills: string[]): CategoryRule {
    return { name, target: hours * HOUR, fills };
}

function piece(category: string, hours: number): TrackedPiece {
    return { categories: [category], duration: hours * HOUR };
}

/** An entry that counts for several categories. */
function shared(hours: number, ...categories: string[]): TrackedPiece {
    return { categories, duration: hours * HOUR };
}

function get(
    balances: Map<string, CategoryBalance>,
    name: string
): CategoryBalance {
    const balance = balances.get(name);
    assert.ok(balance, `no balance for ${name}`);
    return balance;
}

/** Remaining time and overtime in hours. */
function open(
    balances: Map<string, CategoryBalance>,
    name: string
): [number, number] {
    const { remaining, overtime } = get(balances, name);
    return [remaining / HOUR, overtime / HOUR];
}

/** The rules of the example in docs/guide/categories-and-targets.md. */
const GUIDE = [rule("Duty", 4), rule("Qualification", 4, "Duty")];

void test("the table of the guide holds", () => {
    const rows = [
        { duty: 2, qualification: 5, open: [[0, 0], [1, 0]], given: 2 },
        { duty: 4, qualification: 5, open: [[0, 0], [0, 1]], given: 0 },
        { duty: 5, qualification: 2, open: [[0, 1], [2, 0]], given: 0 }
    ];
    for (const row of rows) {
        const balances = computeCategoryBalances(GUIDE, [
            piece("Duty", row.duty),
            piece("Qualification", row.qualification)
        ]);
        const label = `${row.duty}h duty, ${row.qualification}h qualification`;
        assert.deepEqual(
            [open(balances, "Duty"), open(balances, "Qualification")],
            row.open,
            label
        );
        assert.equal(
            get(balances, "Duty").received.get("Qualification") ?? 0,
            row.given * HOUR,
            label
        );
        assert.equal(
            get(balances, "Qualification").given.get("Duty") ?? 0,
            row.given * HOUR,
            label
        );
    }
});

void test("time tracked for the filled category counts for it first, whenever it was tracked", () => {
    const balances = computeCategoryBalances(GUIDE, [
        piece("Qualification", 5),
        piece("Duty", 2)
    ]);
    assert.deepEqual(open(balances, "Duty"), [0, 0]);
    assert.deepEqual(open(balances, "Qualification"), [1, 0]);
});

void test("several fillers give their time in the order it was tracked", () => {
    const rules = [rule("Duty", 4), rule("A", 0, "Duty"), rule("B", 0, "Duty")];
    const received = (...pieces: TrackedPiece[]) => {
        const duty = get(computeCategoryBalances(rules, pieces), "Duty");
        return Object.fromEntries(
            Array.from(duty.received, ([name, time]) => [name, time / HOUR])
        );
    };
    assert.deepEqual(received(piece("A", 3), piece("B", 3)), { A: 3, B: 1 });
    assert.deepEqual(received(piece("B", 3), piece("A", 3)), { B: 3, A: 1 });
    assert.deepEqual(
        received(piece("A", 1), piece("B", 1), piece("A", 3)),
        { A: 3, B: 1 }
    );
});

void test("a filler without a target fills in the order chosen and the rest is overtime", () => {
    const balances = computeCategoryBalances(
        [
            rule("Duty", 4),
            rule("Qualification", 4),
            rule("Tool development", 0, "Duty", "Qualification")
        ],
        [piece("Tool development", 9)]
    );
    assert.deepEqual(open(balances, "Duty"), [0, 0]);
    assert.deepEqual(open(balances, "Qualification"), [0, 0]);
    assert.deepEqual(open(balances, "Tool development"), [0, 1]);

    const less = computeCategoryBalances(
        [
            rule("Duty", 4),
            rule("Qualification", 4),
            rule("Tool development", 0, "Qualification", "Duty")
        ],
        [piece("Tool development", 5)]
    );
    assert.deepEqual(open(less, "Qualification"), [0, 0]);
    assert.deepEqual(open(less, "Duty"), [3, 0]);
});

void test("a rule that names a missing category or itself changes nothing", () => {
    const balances = computeCategoryBalances(
        [rule("Work", 8, "Gone", "Work")],
        [piece("Work", 9), piece("Leisure", 3)]
    );
    assert.deepEqual(open(balances, "Work"), [0, 1]);
    assert.equal(get(balances, "Work").given.size, 0);
    assert.equal(balances.has("Leisure"), false);
});

void test("the rules move time between categories and lose none", () => {
    const rules = [
        rule("Duty", 4, "Qualification"),
        rule("Qualification", 4, "Duty"),
        rule("Development", 0, "Duty", "Qualification")
    ];
    const pieces = [
        piece("Development", 1.5),
        piece("Qualification", 5),
        piece("Duty", 0.5),
        piece("Development", 3)
    ];
    const balances = Array.from(computeCategoryBalances(rules, pieces).values());
    const sum = (pick: (b: CategoryBalance) => number) =>
        balances.reduce((total, b) => total + pick(b), 0) / HOUR;
    assert.equal(sum(b => b.tracked), 10);
    // Tracked time either meets a target or is overtime.
    assert.equal(sum(b => b.target - b.remaining + b.overtime), 10);
});

void test("an entry of two categories counts for the target of each", () => {
    const balances = computeCategoryBalances(
        [rule("Work", 4), rule("Music", 2)],
        [shared(3, "Work", "Music")]
    );
    assert.deepEqual(open(balances, "Work"), [1, 0]);
    assert.deepEqual(open(balances, "Music"), [0, 1]);
});

void test("an entry does not fill a category it counts for already", () => {
    const rules = [rule("Work", 4), rule("Music", 1, "Work")];
    const balances = computeCategoryBalances(rules, [shared(2, "Work", "Music")]);
    assert.deepEqual(open(balances, "Work"), [2, 0]);
    assert.deepEqual(open(balances, "Music"), [0, 1]);
    assert.equal(get(balances, "Work").received.size, 0);
    // Time that is music alone fills as before.
    const more = computeCategoryBalances(rules,
        [shared(2, "Work", "Music"), piece("Music", 1)]);
    assert.deepEqual(open(more, "Work"), [1, 0]);
});

void test("two fillers of one entry give a target its time once", () => {
    const balances = computeCategoryBalances(
        [rule("Duty", 5), rule("A", 0, "Duty"), rule("B", 0, "Duty")],
        [shared(3, "A", "B")]
    );
    assert.deepEqual(open(balances, "Duty"), [2, 0]);
});
