.DELETE_ON_ERROR:

SITE_TARBALL := dist/site.tar

UPLOAD_HOST ?= orgorgorgorgorg.org
UPLOAD_PATH ?= /home/ptgolden/apps/org_home/

# The hook lets modules import org.shapes.ttl. It uses a deprecated API of Node.
NODE := node --no-deprecation --import shacl-content-mapper/register

# Files that will be included in the tarball
STATIC_DEPS = org.css graph.ttl org.js

# Files that generate the tarball
SITE_SCRIPTS := $(wildcard src/*.ts) org.shapes.ttl

GRAPH_FILES := conferences.ttl journals.ttl meetings.ttl people.ttl proceedings.ttl publishers.ttl readings.ttl volumes.ttl

platform=$(shell uname -s)
ifeq ($(platform), Darwin)
	TAR := gtar
else
	TAR := tar
endif


.PHONY: all
all: $(SITE_TARBALL)
	$(TAR) xf $< -C dist

.PHONY: clean
clean:
	rm -rf dist node_modules graph.ttl

.PHONY: upload
upload: $(SITE_TARBALL)
	$(TAR) xf $< -C dist
	chmod g+w $(addprefix dist/,$(shell $(TAR) tf $<))
	scp $(addprefix dist/,$(shell $(TAR) tf $<)) $(UPLOAD_HOST):$(UPLOAD_PATH)

graph.ttl: $(GRAPH_FILES)
	riot --formatted=ttl --set ttl:indentStyle=long $^ > $@

dist:
	mkdir -p $@

node_modules: package.json
	npm ci

$(SITE_TARBALL): $(STATIC_DEPS) $(SITE_SCRIPTS) node_modules | dist
	$(NODE) . > $@
	$(TAR) --owner=0 --group=0 -r -f $@ $(STATIC_DEPS)


#--- Utilities

.PHONY: add_meeting
add_meeting:
	@python3 bin/add_meeting

.PHONY: check
check: check_types lint check_graph

.PHONY: check_types
check_types: node_modules
	node_modules/.bin/tsc --runExternalCode

.PHONY: lint
lint: node_modules
	node_modules/.bin/eslint .

.PHONY: check_graph
check_graph: graph.ttl
	shacl v -s org.shapes.ttl -d $< --text
