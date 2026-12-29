import assert from "node:assert/strict";
import { test } from "node:test";
import manifest from "../manifest.json";
import { MINOR_NOTES, getMinorKey, getUpdateNotice } from "../src/update-notice";

const NOTES = { "2.3": "a", "2.10": "b", "3.0": "c" };

void test("a new minor version shows its sentence, also when its first release was skipped", () => {
    assert.equal(getUpdateNotice("2.2.1", "2.3.0", NOTES), "minor");
    assert.equal(getUpdateNotice("2.2.1", "2.3.1", NOTES), "minor");
    assert.equal(getUpdateNotice("2.9.0", "2.10.0", NOTES), "minor");
});

void test("a fix, a step back and a version without a sentence show nothing", () => {
    assert.equal(getUpdateNotice("2.3.0", "2.3.1", NOTES), null);
    assert.equal(getUpdateNotice("2.3.0", "2.2.1", NOTES), null);
    assert.equal(getUpdateNotice("3.0.0", "2.3.0", NOTES), null);
    assert.equal(getUpdateNotice("2.3.0", "2.4.0", NOTES), null);
});

void test("a new major version shows the release notes, also from before 2.0.0", () => {
    assert.equal(getUpdateNotice("2.3.0", "3.0.0", NOTES), "major");
    assert.equal(getUpdateNotice("2.3.0", "3.1.0", NOTES), "major");
    assert.equal(getUpdateNotice(undefined, "2.3.0", NOTES), "major");
});

void test("the version in the manifest has its sentence", () => {
    // 2.0 to 2.2 came before the sentences; a new major version has its notes.
    const key = getMinorKey(manifest.version);
    if (key === "2.2" || key.endsWith(".0")) return;
    assert.ok(MINOR_NOTES[key], `no sentence for ${key}`);
});
