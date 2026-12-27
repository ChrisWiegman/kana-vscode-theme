const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const known = require("./fixtures/vscode-color-ids.json");

const source = fs.readFileSync(path.join(__dirname, "..", "themes", "kana-dark.json"), "utf8");
const theme = JSON.parse(source);
const { colors } = theme;

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FONT_STYLES = ["italic", "bold", "underline", "strikethrough"];
const MIN_CONTRAST = 3;

// Registered by the built-in Git extension, so they aren't in VS Code's own list.
const GIT_COLORS = /^gitDecoration\.\w+ResourceForeground$/;

function luminance(hex) {
    const [r, g, b] = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (light + 0.05) / (dark + 0.05);
}

function lowContrast(pairs) {
    return pairs
        .map(([name, fg, bg]) => [name, contrast(fg, bg)])
        .filter(([, ratio]) => ratio < MIN_CONTRAST)
        .map(([name, ratio]) => `${name}: ${ratio.toFixed(2)}`);
}

test("theme is a dark theme with semantic highlighting", () => {
    assert.equal(theme.name, "Kana Dark");
    assert.equal(theme.type, "dark");
    assert.equal(theme.semanticHighlighting, true);
});

test("interface colors are valid", () => {
    const invalid = Object.entries(colors).filter(([, value]) => !HEX.test(value));
    assert.deepEqual(invalid, []);
});

test("interface colors are defined once", () => {
    // JSON.parse silently keeps the last duplicate, so look at the source.
    const section = source.slice(0, source.indexOf('"tokenColors"'));
    const repeated = Object.keys(colors).filter((key) => section.split(`"${key}":`).length > 2);
    assert.deepEqual(repeated, []);
});

test("interface colors exist in VS Code", () => {
    const ids = new Set(known.colors);
    const unknown = Object.keys(colors).filter(
        (key) => !ids.has(key.replaceAll(".", "-")) && !GIT_COLORS.test(key)
    );
    assert.deepEqual(unknown, [], `not in VS Code ${known.version}`);
});

test("syntax and semantic styles are valid", () => {
    const styles = [
        ...theme.tokenColors.map((rule) => [rule.name, rule.settings]),
        ...Object.entries(theme.semanticTokenColors).map(([key, value]) => [
            key,
            typeof value === "string" ? { foreground: value } : value,
        ]),
    ];
    for (const [name, style] of styles) {
        for (const key of ["foreground", "background"]) {
            if (key in style) {
                assert.match(style[key], HEX, `${name} ${key}`);
            }
        }
        // An empty string is valid: it clears an inherited style.
        for (const part of (style.fontStyle ?? "").split(" ").filter(Boolean)) {
            assert.ok(FONT_STYLES.includes(part), `${name}: unknown font style "${part}"`);
        }
    }
});

test("syntax rules have a unique name and at least one scope", () => {
    const names = theme.tokenColors.map((rule) => rule.name);
    assert.deepEqual(names.filter((name, i) => !name || names.indexOf(name) !== i), []);
    assert.deepEqual(theme.tokenColors.filter((rule) => !rule.scope?.length), []);
});

test("syntax colors are readable", () => {
    const pairs = theme.tokenColors
        // A horizontal rule is a divider, not text.
        .filter((rule) => rule.settings.foreground && rule.name !== "Markdown hr")
        .map((rule) => [rule.name, rule.settings.foreground, colors["editor.background"]]);
    assert.deepEqual(lowContrast(pairs), []);
});

test("terminal colors are readable", () => {
    const pairs = Object.keys(colors)
        // Black is a background color in most terminal programs.
        .filter((key) => key.startsWith("terminal.ansi") && key !== "terminal.ansiBlack")
        .map((key) => [key, colors[key], colors["terminal.background"]]);
    assert.equal(pairs.length, 15);
    assert.deepEqual(lowContrast(pairs), []);
});

test("interface text is readable", () => {
    const pairs = [
        ["foreground", "editor.background"],
        ["editor.foreground", "editor.background"],
        ["editor.foreground", "editor.selectionBackground"],
        ["errorForeground", "editor.background"],
        ["activityBar.foreground", "activityBar.background"],
        ["activityBar.inactiveForeground", "activityBar.background"],
        ["activityBarBadge.foreground", "activityBarBadge.background"],
        ["activityErrorBadge.foreground", "activityErrorBadge.background"],
        ["activityWarningBadge.foreground", "activityWarningBadge.background"],
        ["badge.foreground", "badge.background"],
        ["breadcrumb.foreground", "editor.background"],
        ["button.foreground", "button.background"],
        ["button.foreground", "button.hoverBackground"],
        ["button.secondaryForeground", "button.secondaryBackground"],
        ["dropdown.foreground", "dropdown.background"],
        ["editorHoverWidget.foreground", "editorHoverWidget.background"],
        ["editorSuggestWidget.foreground", "editorSuggestWidget.selectedBackground"],
        ["gitDecoration.ignoredResourceForeground", "sideBar.background"],
        ["input.foreground", "input.background"],
        ["keybindingLabel.foreground", "keybindingLabel.background"],
        ["list.activeSelectionForeground", "list.activeSelectionBackground"],
        ["list.errorForeground", "list.activeSelectionBackground"],
        ["list.hoverForeground", "list.hoverBackground"],
        ["menu.selectionForeground", "menu.selectionBackground"],
        ["notifications.foreground", "notifications.background"],
        ["panelTitle.inactiveForeground", "panel.background"],
        ["sideBar.foreground", "sideBar.background"],
        ["sideBarTitle.foreground", "sideBar.background"],
        ["statusBar.foreground", "statusBar.background"],
        ["statusBar.debuggingForeground", "statusBar.debuggingBackground"],
        ["statusBarItem.errorForeground", "statusBarItem.errorBackground"],
        ["statusBarItem.offlineForeground", "statusBarItem.offlineBackground"],
        ["statusBarItem.remoteForeground", "statusBarItem.remoteBackground"],
        ["statusBarItem.warningForeground", "statusBarItem.warningBackground"],
        ["tab.activeForeground", "tab.activeBackground"],
        ["tab.inactiveForeground", "tab.inactiveBackground"],
        ["tab.unfocusedInactiveForeground", "tab.inactiveBackground"],
        ["titleBar.inactiveForeground", "titleBar.inactiveBackground"],
    ].map(([fg, bg]) => {
        assert.ok(colors[fg] && colors[bg], `missing ${fg} or ${bg}`);
        return [`${fg} on ${bg}`, colors[fg], colors[bg]];
    });
    assert.deepEqual(lowContrast(pairs), []);
});

test("errors use one color that differs from the accent", () => {
    const error = colors["editorError.foreground"];
    assert.notEqual(error, colors.focusBorder);
    for (const key of [
        "errorForeground",
        "list.errorForeground",
        "inputValidation.errorBorder",
        "minimap.errorHighlight",
        "editorOverviewRuler.errorForeground",
        "notificationsErrorIcon.foreground",
    ]) {
        assert.equal(colors[key], error, key);
    }
});
