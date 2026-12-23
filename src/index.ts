import fs from 'node:fs'
import path from 'node:path'
import * as N3 from 'n3'
import tar from 'tar-stream'
import * as bibliography from './bibliography.ts'
import * as entities from './entities.ts'
import { renderFeed } from './feed.ts'
import { renderArchive, renderDirectory, renderMain } from './html.ts'
import * as meetings from './meetings.ts'

const GRAPH_FILE = path.join(import.meta.dirname, '..', 'graph.ttl')

const quads = new N3.Parser().parse(fs.readFileSync(GRAPH_FILE, 'utf8'))
    , store = new N3.Store(quads)

const grist = {
  bibliography: bibliography.generate(store),
  meetings: meetings.generate(store),
  entities: entities.generate(store),
}

const mill = tar.pack()

mill.entry({ name: 'index.html' }, renderMain(grist))
mill.entry({ name: 'archive.html' }, renderArchive(grist))
mill.entry({ name: 'directory.html' }, renderDirectory(grist))
mill.entry({ name: 'feed.json' }, renderFeed(grist))
mill.pipe(process.stdout)
