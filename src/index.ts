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

createWebsiteArchive()
  .catch(err => {
    process.stderr.write('Uncaught: ' + err.toString() + '\n' + err.stack + '\n');
    process.exit(1);
  })

async function createWebsiteArchive() {
  const store = new N3.Store()
      , parser = new N3.StreamParser()

  await new Promise((resolve, reject) =>
    store.import(fs.createReadStream(GRAPH_FILE).pipe(parser))
      .on('error', reject)
      .on('end', resolve))

  const grist = {
    store,
    bibliography: await bibliography.generate(store),
    meetings: await meetings.generate(store),
    entities: await entities.generate(store),
  }

  const mill = tar.pack()

  mill.entry({ name: 'index.html' }, '' + await renderMain(grist))
  mill.entry({ name: 'archive.html' }, '' + await renderArchive(grist))
  mill.entry({ name: 'directory.html' }, '' + renderDirectory(grist))
  mill.entry({ name: 'feed.json' }, '' + await renderFeed(grist))
  mill.pipe(process.stdout);
}
