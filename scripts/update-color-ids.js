// Saves the color IDs known to the latest VS Code release, for the theme tests.
const fs = require("fs");
const path = require("path");

const RELEASES = "https://update.code.visualstudio.com/api/releases/stable";
const PREFIX = "--vscode-";
const output = path.join(__dirname, "..", "test", "fixtures", "vscode-color-ids.json");

async function getJson(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`${url} returned ${response.status}`);
    }
    return response.json();
}

async function main() {
    const [version] = await getJson(RELEASES);
    const known = await getJson(
        `https://raw.githubusercontent.com/microsoft/vscode/${version}/build/lib/stylelint/vscode-known-variables.json`
    );
    // VS Code lists these as CSS variables, with dashes in place of dots.
    const colors = known.colors.map((name) => name.slice(PREFIX.length));
    fs.writeFileSync(output, JSON.stringify({ version, colors }, null, 4) + "\n");
    console.log(`Saved ${colors.length} color IDs from VS Code ${version}`);
}

main().catch((error) => {
    console.error(error.message);
    process.exit(1);
});
