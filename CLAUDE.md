# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when
working with code in this repository.

## Project Overview

Static website generator for the Organization Research Group (ORG), a
reading group at UNC Chapel Hill. The site is built from RDF/Turtle
data files and outputs a TAR archive containing pre-rendered HTML
pages.

## Build Commands

```bash
make all              # Build site to dist/site.tar and extract to dist/
make clean            # Remove dist/ and node_modules/
make upload           # Build and deploy to orgorgorgorgorg.org via scp
make graph.ttl        # Regenerate merged graph (requires Apache Jena's riot tool)
make check            # Check types and style, validate the graph against the shapes
```

After editing any `.ttl` file (e.g. adding a meeting), run `make check` and fix
anything it reports before building or committing.

## Utility Commands

```bash
make add_meeting           # Interactive Python script to add a new meeting
```

## Requirements

- Node.js 22.18 or later. It runs the TypeScript directly, so there is no compile
  step.
- shacl-content-mapper, checked out beside this repository and built. It is not on
  npm yet.
- Apache Jena (`riot` and `shacl`)
- GNU tar, as `gtar` on macOS

## Architecture

**Data Layer:** RDF/Turtle files in the root directory

- `meetings.ttl` - Meeting schedule with dates and attendees. Contains a root
  node near the top (around line 1) that enumerates **all** meetings via the
  `:meeting` predicate. **When adding new meetings, you must add them to both
  this enumeration list AND define the meeting node below.** The build stops on
  a meeting that is not in the list. `make check` reports one that is only in
  the list.
- `readings.ttl` - Reading entries linked to meetings
- `people.ttl`, `journals.ttl`, `conferences.ttl`, `publishers.ttl`,
  `volumes.ttl`, `proceedings.ttl` - Entity definitions
- `graph.ttl` - Generated merged graph from all individual TTL files
- `org.shapes.ttl` - SHACL shapes: what each kind of entry has, and what it has to have

**Shapes:** The code imports `org.shapes.ttl` through shacl-content-mapper, which
gives it a type and a runtime object for each shape. `ReadingShape.all(store)`
returns every reading as a typed object, and throws if one does not fit. Jena
checks what the mapper does not, such as `sh:closed`.

To add a kind of reading, describe it in `org.shapes.ttl` and add it to
`:ReadingShape`. TypeScript then asks for its citation in `src/bibliography.ts`.

**Processing Pipeline:** `src/` directory

- `index.ts` - Entry point; loads RDF, orchestrates generation, outputs TAR to stdout
- `html.ts` - Renders HTML pages using hyperscript
- `bibliography.ts` - Converts readings to CSL and cites them in APA style with Citation.js
- `meetings.ts` - Lists meetings, and the entities that their schedules lead to
- `entities.ts` - Lists People, Journals, Conferences, Publishers
- `rdf.ts` - Finds the part of the graph that some nodes lead to
- `feed.ts` - Generates JSON Feed output

**Output:** TAR archive containing `index.html`, `archive.html`,
`directory.html`, `graph.ttl`, `feed.json`

## Data Flow

1. N3 parser loads `graph.ttl` into in-memory store
2. The shapes map the graph to typed objects, which modules turn into citations, meetings and entities
3. HTML rendered with hyperscript, pretty-printed
4. Pages bundled into TAR archive, static assets appended by Makefile

## Dev Server (Sprite)

The site is served via a persistent Sprite service named `http` on port 8080
(`npx serve -l 8080 dist`), which serves the Sprite URL. After building, restart it
to pick up changes:

```bash
make all
sprite-env services restart http
```

Do **not** create a new service: `http` is already registered with `--http-port 8080`.
Use `sprite-env services get http` to check status and find its URL.
