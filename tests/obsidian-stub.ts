/**
 * Stands in for `obsidian` in the tests: that package holds types only and
 * exists at runtime inside the app alone. Add here what a tested module
 * needs when it is loaded.
 */
import moment from "moment";

export { moment };

export class TFile {
    path = "";
    name = "";
    basename = "";
}

/** As Obsidian's: single slashes, none at either end; the root is "/". */
export function normalizePath(path: string): string {
    return path.replace(/[\\/]+/g, "/").replace(/^\/|\/$/g, "") || "/";
}

// Drawing is not tested; whoever reaches these in a test finds out.
function unavailable(): never {
    throw new Error("Not available in the tests.");
}
export const MarkdownRenderer = { render: unavailable };
export const setIcon = unavailable;
