// Highlights samples with VS Code's grammars and checks the resulting styles.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { test } = require("node:test");
const oniguruma = require("vscode-oniguruma");
const { INITIAL, Registry } = require("vscode-textmate");
const theme = require("../themes/kana-dark.json");

const FONT_STYLES = [
    [1, "italic"],
    [2, "bold"],
    [4, "underline"],
    [8, "strikethrough"],
];

const TEXT = theme.colors["editor.foreground"];
const KEYWORD = "#c8804a italic";
const OPERATOR = "#9a8878";
const STRING = "#98b060";
const NUMBER = "#c8a060";
const CONSTANT = "#7ab870 italic";
const FUNCTION = "#e8c87a";
const TYPE = "#d4a87a";
const BUILT_IN_TYPE = "#80a898";
const PROPERTY = "#b8a878";
const VARIABLE = "#c4b8ae";
const COMMENT = "#6b6460 italic";
const PUNCTUATION = "#7a736c";

const registry = new Registry({
    onigLib: oniguruma
        .loadWASM(fs.readFileSync(require.resolve("vscode-oniguruma/release/onig.wasm")))
        .then(() => ({
            createOnigScanner: (patterns) => new oniguruma.OnigScanner(patterns),
            createOnigString: (text) => new oniguruma.OnigString(text),
        })),
    loadGrammar: async (scopeName) => {
        const { grammars } = await import("tm-grammars"); // ES module only
        const grammar = grammars.find((item) => item.scopeName === scopeName);
        return grammar
            ? JSON.parse(fs.readFileSync(require.resolve(`tm-grammars/grammars/${grammar.name}.json`), "utf8"))
            : null;
    },
    theme: {
        settings: [
            { settings: { foreground: TEXT, background: theme.colors["editor.background"] } },
            ...theme.tokenColors,
        ],
    },
});

// Returns [text, style] for each run of text that shares a style.
async function highlight(scopeName, code) {
    const grammar = await registry.loadGrammar(scopeName);
    assert.ok(grammar, `no grammar for ${scopeName}`);
    const palette = registry.getColorMap();
    const result = [];
    let stack = INITIAL;
    for (const line of code.split("\n")) {
        const { tokens, ruleStack } = grammar.tokenizeLine2(line, stack);
        stack = ruleStack;
        for (let i = 0; i < tokens.length; i += 2) {
            const text = line.slice(tokens[i], tokens[i + 2] ?? line.length).trim();
            const metadata = tokens[i + 1];
            const fontStyle = (metadata >>> 11) & 15;
            const style = [
                palette[(metadata >>> 15) & 511].toLowerCase(),
                ...FONT_STYLES.filter(([bit]) => fontStyle & bit).map(([, name]) => name),
            ].join(" ");
            if (text) {
                result.push([text, style]);
            }
        }
    }
    return result;
}

function check(name, scopeName, code, expected) {
    test(name, async () => {
        const tokens = await highlight(scopeName, code);
        for (const [text, style] of expected) {
            const found = tokens.filter(([value]) => value === text);
            assert.ok(found.length, `"${text}" not found in ${JSON.stringify(tokens)}`);
            for (const [, actual] of found) {
                assert.equal(actual, style, `style of "${text}"`);
            }
        }
    });
}

const markdown = `# Heading

- bullet item
1. numbered item

> quoted

**strong** *slanted* ~~removed~~ \`code\`

[label](https://example.com)

\`\`\`js
let x;
\`\`\``;

check("Markdown", "text.html.markdown", markdown, [
    ["Heading", "#c8804a bold"],
    ["-", "#b06858"],
    ["bullet item", TEXT],
    ["1.", "#b06858"],
    ["numbered item", TEXT],
    ["quoted", "#8fa39a italic"],
    ["strong", "#d4cbbf bold"],
    ["slanted", "#cec6bc italic"],
    ["removed", `${TEXT} strikethrough`],
    ["code", STRING],
    ["label", "#c8804a"],
    ["https://example.com", "#96755a"],
    ["```", "#6f8d5c"],
    ["js", "#b8c98b italic"],
    ["let", KEYWORD],
]);

check("CSS", "source.css", ".box:hover { color: red; width: 10px; --gap: #fff; margin: var(--space); }", [
    ["box", `${TYPE} italic`],
    ["hover", "#80a898 italic"],
    ["color", PROPERTY],
    ["red", NUMBER],
    ["10px", NUMBER],
    ["--gap", "#80a898"],
    ["fff", NUMBER],
    ["var", FUNCTION],
    ["--space", "#80a898"],
]);

check("SCSS", "source.css.scss", "$size: 10px;", [
    ["$size", "#80a898"],
    ["10px", NUMBER],
]);

check("Less", "source.css.less", "@size: 10px;", [
    ["size", "#80a898"],
    ["10px", NUMBER],
]);

check("Go", "source.go", 'func Run(n int) string { ok := true; b := make([]byte, 3); return nil } // note', [
    ["func", KEYWORD],
    ["Run", FUNCTION],
    ["n", `${VARIABLE} italic`],
    ["int", BUILT_IN_TYPE],
    ["string", BUILT_IN_TYPE],
    [":=", OPERATOR],
    ["true", CONSTANT],
    ["make", FUNCTION],
    ["byte", BUILT_IN_TYPE],
    ["3", NUMBER],
    ["nil", CONSTANT],
    ["// note", COMMENT],
]);

const python = `class Box:
    @classmethod
    def run(cls, self):
        x = "hi" if self else None
        return True or False # note`;

check("Python", "source.python", python, [
    ["class", KEYWORD],
    ["Box", TYPE],
    ["def", KEYWORD],
    ["run", FUNCTION],
    ["cls", KEYWORD],
    ["=", OPERATOR],
    ["hi", STRING],
    ["self", KEYWORD],
    ["None", CONSTANT],
    ["True", CONSTANT],
    ["or", KEYWORD],
    ["False", CONSTANT],
    ["# note", COMMENT],
]);

const typescript = `class Box<T> extends Base {
  size?: number = 1;
  open(key: string): void { return this.log(\`text \${key}\`); }
}
const LIMIT = 5; // note
if (item instanceof Box && /ab/.test(name)) { new Thing(null, true); }
interface Shape {}
enum Kind { One }`;

check("TypeScript", "source.ts", typescript, [
    ["class", KEYWORD],
    ["Box", TYPE],
    ["number", BUILT_IN_TYPE],
    ["string", BUILT_IN_TYPE],
    ["=", OPERATOR],
    ["open", FUNCTION],
    ["this", KEYWORD],
    ["text", STRING],
    ["LIMIT", "#b06858"],
    ["// note", COMMENT],
    ["item", VARIABLE],
    ["instanceof", KEYWORD],
    ["&&", OPERATOR],
    ["ab", NUMBER],
    ["new", KEYWORD],
    ["null", CONSTANT],
    ["true", CONSTANT],
    ["Shape", "#80a898 italic"],
    ["Kind", "#b06858"],
    ["One", "#b06858"],
]);

check("PHP", "source.php", 'function run(int $n): string { return "hi" . $n; } // note', [
    ["function", KEYWORD],
    ["run", FUNCTION],
    ["int", BUILT_IN_TYPE],
    ["n", "#cec6bc"],
    ["string", BUILT_IN_TYPE],
    ["hi", STRING],
    [".", OPERATOR],
    ["// note", COMMENT],
]);

check("C", "source.c", "int run(char c) {}", [
    ["int", BUILT_IN_TYPE],
    ["char", BUILT_IN_TYPE],
]);

check("C#", "source.cs", "class Box { int Run(string s) {} }", [
    ["int", BUILT_IN_TYPE],
    ["string", BUILT_IN_TYPE],
]);

check("Java", "source.java", "class Box { int run(boolean b) {} }", [
    ["int", BUILT_IN_TYPE],
    ["boolean", BUILT_IN_TYPE],
]);

check("Rust", "source.rust", "fn run(a: i32) -> bool {}", [
    ["i32", BUILT_IN_TYPE],
    ["bool", BUILT_IN_TYPE],
]);

check("JSON", "source.json", '{ "name": "kana", "size": 1, "on": true }', [
    ["name", TYPE],
    ["kana", STRING],
    ["1", NUMBER],
    ["true", CONSTANT],
    [":", PUNCTUATION],
]);

check("YAML", "source.yaml", "name: kana\nready: true # note", [
    ["name", "#c8804a"],
    ["kana", STRING],
    ["true", CONSTANT],
    ["# note", COMMENT],
]);

check("Shell", "source.shell", 'export NAME="kana" # note\necho hi | grep h', [
    ["export", KEYWORD],
    ["kana", STRING],
    ["echo", FUNCTION],
    ["|", OPERATOR],
    ["# note", COMMENT],
]);

check("HTML", "text.html.basic", '<a href="x">hi</a> <!-- note -->', [
    ["a", "#c8804a"],
    ["href", `${TYPE} italic`],
    ["x", STRING],
    ["hi", TEXT],
    ["<!-- note -->", COMMENT],
]);
