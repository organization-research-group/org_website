import type { Store, Term } from 'n3'
import { rdfListToArray } from 'org-n3-utils'
import { MeetingShape } from '../org.shapes.ttl'
import { shapes } from './entities.ts'
import { makeSubgraphFrom } from './rdf.ts'

const BIBO = 'http://purl.org/ontology/bibo/'
    , RDF = 'http://www.w3.org/1999/02/22-rdf-syntax-ns#'

type ScheduleItem = NonNullable<MeetingShape['schedule']>[number]

// Something in the directory that the schedule of a meeting leads to
export interface MeetingEntity {
  id: string;
  roles: Set<string>;
}

export interface Meeting {
  uri: string;
  node: MeetingShape['$node'];
  date: Date;
  schedule: readonly ScheduleItem[];
  links: readonly string[];
  entities: MeetingEntity[];
}

export function generate(store: Store): Meeting[] {
  const meetings = MeetingShape.all(store).map(meeting => {
    const { $node, date, schedule = [], postedLinks = []} = meeting

    return {
      uri: 'archive.html#' + $node.value.split('#')[1],
      node: $node,
      date,
      schedule,
      links: postedLinks,
      entities: getEntities(store, schedule),
    }
  })

  return meetings.toSorted((a, b) => b.date.getTime() - a.date.getTime())
}

// The path from a reading to an entity depends on the kind of reading, so
// this follows the graph from the schedule to whatever it leads to.
function getEntities(store: Store, schedule: readonly ScheduleItem[]) {
  const subgraph = makeSubgraphFrom(store, schedule.map(item => item.$node))
      , entities = new Map<string, MeetingEntity>()

  const add = (term: Term, role?: string) => {
    const entity = entities.get(term.value) ?? { id: term.value, roles: new Set() }

    if (role) entity.roles.add(role)

    entities.set(term.value, entity)
  }

  // Add authors one at a time (to preserve order), from authorList predicate
  subgraph.getObjects(null, BIBO + 'authorList', null).forEach(listNode => {
    rdfListToArray(subgraph, listNode).forEach(author => add(author, 'author'))
  })

  // Then add editors from editorList predicate
  subgraph.getObjects(null, BIBO + 'editorList', null).forEach(listNode => {
    rdfListToArray(subgraph, listNode).forEach(editor => add(editor, 'editor'))
  })

  // Then add all matching entities from the subgraph
  shapes.flatMap(shape => shape.targetClasses).forEach(entityType => {
    subgraph.getSubjects(RDF + 'type', entityType, null).forEach(entity => add(entity))
  })

  return [...entities.values()]
}
