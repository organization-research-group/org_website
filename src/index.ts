import fs from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import * as N3 from 'n3'
import tar from 'tar-stream'
import * as entities from './entities.ts'
import { renderFeed } from './feed.ts'
import { renderArchive, renderDirectory, renderMain } from './html.ts'
import * as meetings from './meetings.ts'

const GRAPH_FILE = path.join(import.meta.dirname, '..', 'graph.ttl')

const { values: args } = parseArgs({
  options: {
    // A file to add to the site as it is
    'static-file': { type: 'string', multiple: true, default: []},
  },
})

const quads = new N3.Parser().parse(fs.readFileSync(GRAPH_FILE, 'utf8'))
    , store = new N3.Store(quads)

const grist = {
  meetings: meetings.generate(store),
  entities: entities.generate(store),
}

const mill = tar.pack()

mill.entry({ name: 'index.html' }, renderMain(grist))
mill.entry({ name: 'archive.html' }, renderArchive(grist))
mill.entry({ name: 'directory.html' }, renderDirectory(grist))
mill.entry({ name: 'feed.json' }, renderFeed(grist))

args['static-file'].forEach(file => {
  mill.entry({ name: path.basename(file) }, fs.readFileSync(file))
})

mill.finalize()
mill.pipe(process.stdout)
