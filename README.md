# Kana Dark

A warm, earthy dark theme for Visual Studio Code inspired by [chriswiegman.com](https://chriswiegman.com).

![Kana Dark overview](./assets/marketplace/kana-dark-overview.png)

## Features

- Dark background with warm brown and terracotta tones
- Soft, readable foreground text that reduces eye strain
- Consistent accent colors throughout the UI and editor
- Italic comments for improved readability
- Balanced syntax contrast for JavaScript, TypeScript, Go, Python, Markdown, JSON and CSS
- Matching colors for the terminal, debugger, source control graph, charts and chat

## Screenshots

Kana Dark is designed to keep the chrome subdued while giving code enough contrast to stay easy to scan.

### JavaScript and TypeScript Contrast

![Kana Dark JavaScript and TypeScript screenshot](./assets/marketplace/kana-dark-javascript.png)

### Markdown and Terminal Surfaces

![Kana Dark Markdown and terminal screenshot](./assets/marketplace/kana-dark-markdown-terminal.png)

## Installation

### From the Marketplace

1. Open the Extensions view (`Cmd+Shift+X` / `Ctrl+Shift+X`)
2. Search for **Kana Dark**
3. Click **Install**

### From VSIX

1. Download the `.vsix` file from the [releases page](https://github.com/ChrisWiegman/kana-vscode-theme/releases)
2. Open the Extensions view (`Cmd+Shift+X` / `Ctrl+Shift+X`)
3. Click the `...` menu and select **Install from VSIX...**
4. Select the downloaded file

## Activation

1. Open the Command Palette (`Cmd+Shift+P` / `Ctrl+Shift+P`)
2. Type **Preferences: Color Theme**
3. Select **Kana Dark**

## Development

You'll need a current LTS version of [Node.js](https://nodejs.org).

```bash
# Install dependencies
make install

# Run the tests
make test

# Refresh the list of VS Code colors the tests check against
make colors

# Add a changelog entry
make change

# Build the .vsix package
make package

# Remove build artifacts, node_modules and the local .claude folder
make clean
```

To try a change, open the repository in VS Code, press `F5` and choose **VS Code Extension Development**. Then select **Kana Dark** in the new window.

## Releasing

Pushing a version tag runs the tests, creates a GitHub release and publishes to the VS Code Marketplace.

1. Run `npm version <version> --no-git-tag-version` to update `package.json` and `package-lock.json`
2. Run `make changelog <version>` to collect the unreleased changelog entries
3. Commit the changes and push them to `main`
4. Tag the commit with the exact version, without a `v` prefix, and push the tag

Publishing uses a trusted publishing policy on the Marketplace that names this repository and `release.yml`, so no token is needed.

## License

[MIT](LICENSE.txt)
