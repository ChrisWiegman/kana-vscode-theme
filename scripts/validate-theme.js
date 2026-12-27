// Checks every color and font style in the theme file.
const fs = require("fs");
const path = require("path");

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FONT_STYLES = new Set(["italic", "bold", "underline", "strikethrough"]);

const file = path.join(__dirname, "..", "themes", "kana-dark.json");
const source = fs.readFileSync(file, "utf8");
const theme = JSON.parse(source);
const colorsSource = source.slice(0, source.indexOf('"tokenColors"'));
const errors = [];

function checkColor(where, value) {
    if (typeof value !== "string" || !HEX.test(value)) {
        errors.push(`${where}: invalid color ${JSON.stringify(value)}`);
    }
}

function checkStyle(where, style) {
    for (const key of ["foreground", "background"]) {
        if (style[key] !== undefined) {
            checkColor(`${where} ${key}`, style[key]);
        }
    }
    // An empty string is valid: it clears an inherited style.
    for (const name of (style.fontStyle || "").split(" ").filter(Boolean)) {
        if (!FONT_STYLES.has(name)) {
            errors.push(`${where}: invalid font style "${name}"`);
        }
    }
}

for (const [key, value] of Object.entries(theme.colors)) {
    checkColor(`colors "${key}"`, value);
    // JSON.parse silently keeps the last duplicate, so look at the source.
    if (colorsSource.split(`"${key}":`).length > 2) {
        errors.push(`colors "${key}": defined more than once`);
    }
}

for (const rule of theme.tokenColors) {
    checkStyle(`tokenColors "${rule.name}"`, rule.settings);
}

for (const [key, value] of Object.entries(theme.semanticTokenColors)) {
    if (typeof value === "string") {
        checkColor(`semanticTokenColors "${key}"`, value);
    } else {
        checkStyle(`semanticTokenColors "${key}"`, value);
    }
}

if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
}

console.log("Theme is valid");
