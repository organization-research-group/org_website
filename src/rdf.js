import * as R from 'ramda'
import * as N3 from 'n3'
import ns from 'lov-ns'
import { findOne, nsExpander } from 'org-n3-utils'

export const expandNS = nsExpander({
  '': 'http://orgorgorgorgorg.org/graph#',
  address: 'http://schemas.talis.com/2005/address/schema#',
  orcid: 'http://orcid.org/',
  viaf: 'http://viaf.org/viaf/',
  wd: 'http://www.wikidata.org/entity/',

  bibo: ns.bibo,
  dc: ns.dcterms,
  foaf: ns.foaf,
  lode: ns.lode,
  owl: ns.owl,
  rdf: ns.rdf,
  rdfs: ns.rdfs,
  time: ns.time,
  xsd: ns.xsd,
})

export const isType = R.curry(function isType(store, type, uri) {
  return store.some(R.T, uri, expandNS('rdf:type'), type)
})

export const getDCContainer = R.curry(function getDCContainer(store, uri) {
  const container = findOne(store, uri, expandNS('dc:isPartOf'))

  return container && container.object
})

export function getFirstObject(store, s, p) {
  if (typeof p === 'string') {
    p = expandNS(p)
  }

  const statement = findOne(store, s, p)

  return statement ? statement.object : null
}

export function getFirstObjectLiteral(store, s, p) {
  const object = getFirstObject(store, s, p)

  if (!object || !N3.Util.isLiteral(object)) return null

  return object.value
}

// Given a store and one or more nodes, return a new store that is a subset of
// the original. The new graph is constructed by starting with all the
// statements in the original graph where the given nodes are subjects. The
// original graph is then re-traversed to find all the statements where those
// objects are subjects, and so on, until all matching statements are exhausted.
export const makeSubgraphFrom = R.curry(function makeSubgraphFrom(store, nodes) {
  const newStore = new N3.Store()
      , subjs = [...[].concat(nodes)]

  while (subjs.length) {
    const subj = subjs.shift()

    store.getQuads(subj).forEach(quad => {
      const searchForObject = (
        newStore.addQuad(quad) && (
          N3.Util.isNamedNode(quad.object) ||
          N3.Util.isBlankNode(quad.object)
        )
      )

      if (searchForObject) {
        subjs.push(quad.object)
      }
    })
  }

  return newStore
})
