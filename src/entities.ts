import type { Store } from 'n3'
import { ConferenceShape, JournalShape, PersonShape, PublisherShape } from '../org.shapes.ttl'

export type Entry = PersonShape | JournalShape | ConferenceShape | PublisherShape

export interface Entity {
  uri: string;
  categoryLabel: string;
  label: string;
  homepage: string | undefined;
}

// What the directory lists, in the order that a meeting lists it
export const shapes = [PersonShape, JournalShape, ConferenceShape, PublisherShape]

export function generate(store: Store) {
  return shapes.flatMap((shape): readonly Entry[] => shape.all(store))
    .filter(({ $node }) => $node.termType === 'NamedNode')
    .map(toEntity)
}

export function toEntity(entry: Entry): Entity {
  return {
    uri: 'directory.html#' + entry.$node.value.split('#')[1],
    ...describe(entry),
  }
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
