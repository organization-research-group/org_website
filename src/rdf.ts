import type { Term } from '@rdfjs/types'
import { Store } from 'n3'

// Given a store and some nodes, return a new store that is a subset of the
// original. The new graph is constructed by starting with all the statements
// in the original graph where the given nodes are subjects. The original
// graph is then re-traversed to find all the statements where those objects
// are subjects, and so on, until all matching statements are exhausted.
export function makeSubgraphFrom(store: Store, nodes: Term[]) {
  const newStore = new Store()
      , subjs = [...nodes]

  for (const subj of subjs) {
    store.getQuads(subj, null, null, null).forEach(quad => {
      if (newStore.addQuad(quad) && quad.object.termType !== 'Literal') {
        subjs.push(quad.object)
      }
    })
  }

  return newStore
}
