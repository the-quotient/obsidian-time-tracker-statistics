/** A vault in memory, as far as the monthly notes need one. */
import { App, TFile } from "obsidian";
import type TimeTrackerStatisticsPlugin from "../src/main";
import { TimeTrackerStatisticsSettings, defaultSettings } from "../src/settings";

/** A monthly block with these lines. */
export function block(...lines: string[]): string {
    return ["```simple-time-tracker-statistics-month", ...lines, "```", ""]
        .join("\n");
}

export class Vault {
    readonly folders: string[] = [];
    private readonly files = new Map<string, TFile>();

    /** The text of every note by its path. */
    constructor(readonly notes: Record<string, string> = {}) {
        for (const path of Object.keys(notes)) this.add(path);
    }

    plugin(
        settings: Partial<TimeTrackerStatisticsSettings> = {}
    ): TimeTrackerStatisticsPlugin {
        return {
            app: { vault: this } as unknown as App,
            settings: { ...defaultSettings, ...settings }
        } as TimeTrackerStatisticsPlugin;
    }

    getMarkdownFiles(): TFile[] {
        return Array.from(this.files.values());
    }

    getAbstractFileByPath(path: string): TFile | { path: string } | null {
        return this.files.get(path) ??
            (this.folders.includes(path) ? { path } : null);
    }

    cachedRead(file: TFile): Promise<string> {
        return Promise.resolve(this.notes[file.path] ?? "");
    }

    process(file: TFile, change: (text: string) => string): Promise<string> {
        const text = change(this.notes[file.path] ?? "");
        this.notes[file.path] = text;
        return Promise.resolve(text);
    }

    create(path: string, text: string): Promise<TFile> {
        this.notes[path] = text;
        return Promise.resolve(this.add(path));
    }

    createFolder(path: string): Promise<void> {
        this.folders.push(path);
        return Promise.resolve();
    }

    private add(path: string): TFile {
        const name = path.split("/").pop() ?? path;
        const file = Object.assign(new TFile(), {
            path, name, basename: name.replace(/\.md$/, "")
        });
        this.files.set(path, file);
        return file;
    }
}
