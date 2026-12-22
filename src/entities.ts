import type { Store } from 'n3'
import { ConferenceShape, JournalShape, PersonShape, PublisherShape } from '../org.shapes.ttl'

type Entry = PersonShape | JournalShape | ConferenceShape | PublisherShape

export interface Entity {
  uri: string;
  node: Entry['$node'];
  categoryLabel: string;
  label: string;
  homepage: string | undefined;
}

// What the directory lists, in the order that a meeting lists it
export const shapes = [PersonShape, JournalShape, ConferenceShape, PublisherShape]

export function generate(store: Store) {
  const entities: Record<string, Entity> = {}

  shapes.flatMap((shape): readonly Entry[] => shape.all(store)).forEach(entry => {
    entities[entry.$node.value] = {
      uri: 'directory.html#' + entry.$node.value.split('#')[1],
      node: entry.$node,
      ...describe(entry),
    }
  })

  return entities
}

function describe(entry: Entry) {
  switch (entry.$shape) {
  case 'PersonShape':
    return {
      categoryLabel: 'People',
      label: [entry.givenName, entry.surname].filter(Boolean).join(' '),
      homepage: entry.homepage[0] ?? entry.workHomepage ?? entry.page[0],
    }

  case 'JournalShape':
    return {
      categoryLabel: 'Journals',
      label: entry.title,
      homepage: entry.homepage[0],
    }

  case 'ConferenceShape':
    return {
      categoryLabel: 'Conferences',
      label: entry.title,
      homepage: entry.homepage[0],
    }

  case 'PublisherShape':
    return {
      categoryLabel: 'Publishers',
      label: entry.name ?? '',
      homepage: undefined,
    }
  }
}
