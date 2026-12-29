export interface CategoryRule {
    name: string;
    target: number;
    fills: string[];
}

export interface CategoryBalance {
    tracked: number;
    target: number;
    remaining: number;
    overtime: number;
    given: Map<string, number>;
    received: Map<string, number>;
}

/** A tracked entry with its categories, in the order it was tracked. */
export interface TrackedPiece {
    categories: string[];
    duration: number;
}

/**
 * Remaining time and overtime per category. Fillers give their time in the
 * order it was tracked, so a target filled earlier is not taken over by time
 * tracked later. Each category of a piece gets its full time, but no target
 * gets the same time twice.
 */
export function computeCategoryBalances(
    rules: CategoryRule[],
    pieces: TrackedPiece[]
): Map<string, CategoryBalance> {
    const tracked = new Map<string, number>();
    for (const { categories, duration } of pieces) {
        for (const category of categories) {
            tracked.set(category, (tracked.get(category) ?? 0) + duration);
        }
    }
    const balances = new Map<string, CategoryBalance>();
    for (const rule of rules) {
        if (balances.has(rule.name)) continue;
        balances.set(rule.name, {
            tracked: tracked.get(rule.name) ?? 0,
            target: rule.target,
            remaining: rule.target,
            overtime: 0,
            given: new Map(),
            received: new Map()
        });
    }

    const fillers: { balance: CategoryBalance; rule: CategoryRule }[] = [];
    for (const rule of rules) {
        const balance = balances.get(rule.name);
        if (!balance || fillers.some(f => f.balance === balance)) continue;
        if (rule.fills.some(name => name !== rule.name && balances.has(name))) {
            fillers.push({ balance, rule });
        } else {
            credit(balance, balance.tracked);
        }
    }

    for (const { categories, duration } of pieces) {
        // How much of this piece each category has got already.
        const got = new Map(categories.map(name => [name, duration]));
        for (const { balance, rule } of fillers) {
            if (categories.includes(rule.name)) {
                fill(balance, rule, duration, balances, got);
            }
        }
    }
    return balances;
}

/** Gives the time of a piece to the open targets of a rule, then to its own. */
function fill(
    balance: CategoryBalance,
    rule: CategoryRule,
    duration: number,
    balances: Map<string, CategoryBalance>,
    got: Map<string, number>
): void {
    let left = duration;
    for (const name of rule.fills) {
        const target = balances.get(name);
        if (!target || target === balance) continue;
        const before = got.get(name) ?? 0;
        const used = Math.min(left, target.remaining, duration - before);
        if (used <= 0) continue;
        got.set(name, before + used);
        target.remaining -= used;
        target.received.set(rule.name,
            (target.received.get(rule.name) ?? 0) + used);
        balance.given.set(name, (balance.given.get(name) ?? 0) + used);
        left -= used;
    }
    credit(balance, left);
}

function credit(balance: CategoryBalance, time: number): void {
    const used = Math.min(time, balance.remaining);
    balance.remaining -= used;
    balance.overtime += time - used;
}
