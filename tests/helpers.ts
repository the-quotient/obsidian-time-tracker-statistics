/** Invented categories, notes and trackers for the tests. */
import type { Category } from "../src/settings";
import type { Entry, PageTrackers, STT_API } from "../src/statistics";

export const HOUR = 3_600_000;
export const MINUTE = 60_000;

/** What a running entry is measured against. */
export const NOW = "2026-10-14T15:00:00.000Z";

export function category(
    name: string,
    target: string,
    more: Partial<Category> = {}
): Category {
    return { name, tags: [`#${name.toLowerCase()}`], target, ...more };
}

/** An entry as Super Simple Time Tracker stores it: times in UTC. */
export function entry(name: string, start: string, end?: string): Entry {
    return { name, startTime: start, endTime: end } as Entry;
}

/** A split entry: its parts hold the times, it has none of its own. */
export function split(name: string, ...subEntries: Entry[]): Entry {
    return { name, subEntries } as Entry;
}

export function page(
    basename: string,
    tags: string[],
    ...entries: Entry[]
): PageTrackers {
    return { path: `${basename}.md`, basename, tags, trackers: [{ entries }] };
}

function getDuration(entry: Entry): number {
    if (entry.subEntries) return getTotalDuration(entry.subEntries);
    if (!entry.startTime) return 0;
    return Date.parse(entry.endTime ?? NOW) - Date.parse(entry.startTime);
}

function getTotalDuration(entries: Entry[]): number {
    return entries.reduce((total, entry) => total + getDuration(entry), 0);
}

/** Measures like the API of Super Simple Time Tracker; loads no notes. */
export const api: STT_API = {
    loadAllTrackers: () => Promise.resolve([]),
    getDuration,
    getTotalDuration,
    formatDuration: time => `${time / HOUR}h`,
    isRunning: () => false
};
