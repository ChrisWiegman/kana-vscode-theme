NPM := npm
NPX := npx
VSCE := node_modules/.bin/vsce

# Take the version from "make changelog <version>" and keep make from treating it as a target.
ifeq (changelog,$(firstword $(MAKECMDGOALS)))
VERSION := $(word 2,$(MAKECMDGOALS))
ifeq (,$(VERSION))
$(error Usage: make changelog <version>)
endif
.PHONY: $(VERSION)
$(VERSION):
	@:
endif

.PHONY: changelog
changelog: install
	$(NPX) changie batch $(VERSION)
	$(NPX) changie merge

.PHONY: change
change: install
	$(NPX) changie new

.PHONY: clean
clean:
	rm -rf \
		out \
		*.vsix \
		.vscode-test \
		node_modules \
		.claude

.PHONY: install
install:
	$(NPM) ci

.PHONY: test
test:
	$(NPM) test

.PHONY: colors
colors:
	node scripts/update-color-ids.js

.PHONY: package
package:
	rm -f *.vsix
	$(VSCE) package

.PHONY: login
login:
	$(VSCE) login ChrisWiegman

.PHONY: publish
publish: package
	$(VSCE) publish
