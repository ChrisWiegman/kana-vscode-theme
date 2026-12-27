const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const { listFiles } = require("@vscode/vsce");
const manifest = require("../package.json");
const lock = require("../package-lock.json");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const make = (...args) => spawnSync("make", ["-n", ...args], { cwd: root, encoding: "utf8" });

test("package contains only what the extension needs", async () => {
    assert.deepEqual((await listFiles({ cwd: root })).sort(), [
        "CHANGELOG.md",
        "LICENSE.txt",
        "README.md",
        "icon.png",
        "package.json",
        "themes/kana-dark.json",
    ]);
});

test("manifest points at the theme", () => {
    const [entry, ...others] = manifest.contributes.themes;
    const theme = JSON.parse(read(entry.path));
    assert.deepEqual(others, []);
    assert.equal(entry.label, theme.name);
    assert.equal(entry.uiTheme, "vs-dark");
    assert.equal(manifest.galleryBanner.color, theme.colors["editor.background"]);
});

test("version matches the lock file and changelog", () => {
    const heading = `## ${manifest.version} - `;
    assert.equal(lock.version, manifest.version);
    assert.equal(lock.packages[""].version, manifest.version);
    assert.ok(read(`.changes/${manifest.version}.md`).startsWith(heading));
    assert.ok(read("CHANGELOG.md").includes(heading));
});

test("README images and make commands exist", () => {
    const readme = read("README.md");
    const images = [...readme.matchAll(/!\[[^\]]*\]\((\.\/[^)]+)\)/g)].map((match) => match[1]);
    const targets = [...readme.matchAll(/^make (\w+)/gm)].map((match) => match[1]);
    assert.ok(images.length && targets.length);
    for (const image of images) {
        assert.ok(fs.existsSync(path.join(root, image)), image);
    }
    for (const target of targets) {
        assert.match(read("Makefile"), new RegExp(`^${target}:`, "m"));
    }
});

test("make changelog passes the version to changie", () => {
    const result = make("changelog", "1.2.3");
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /changie batch 1\.2\.3$/m);
});

test("make changelog requires a version", () => {
    const result = make("changelog");
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Usage: make changelog <version>/);
});
