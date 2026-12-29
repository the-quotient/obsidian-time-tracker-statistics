/**
 * One sentence per `x.n.0` version, shown once after the update. A version
 * without a sentence shows nothing.
 */
export const MINOR_NOTES: Record<string, string> = {
    "2.3": "A tag in an entry's name can now decide its category. Turn it " +
        "on under \"Categories from entry names\" in the settings."
};

export type UpdateNotice = "major" | "minor" | null;

function parseVersion(version: string): [number, number] {
    const [major, minor] = version.split(".").map(Number);
    return [major || 0, minor || 0];
}

/** The key of a version in `MINOR_NOTES`: 2.3.1 has the note of 2.3. */
export function getMinorKey(version: string): string {
    return parseVersion(version).join(".");
}

/**
 * Which notice an update shows: the release notes after a new major version,
 * a sentence after a new minor one, nothing after a fix or a step back.
 * `previous` is missing before 2.0.0, which did not store it.
 */
export function getUpdateNotice(
    previous: string | undefined,
    current: string,
    notes: Record<string, string> = MINOR_NOTES
): UpdateNotice {
    const [oldMajor, oldMinor] = parseVersion(previous ?? "1.0.0");
    const [major, minor] = parseVersion(current);
    if (major !== oldMajor) return major > oldMajor ? "major" : null;
    return minor > oldMinor && notes[getMinorKey(current)] ? "minor" : null;
}
