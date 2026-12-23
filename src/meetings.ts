import type { Store } from 'n3'
import { MeetingShape, type BookShape, type NoteShape, type ReadingShape } from '../org.shapes.ttl'
import { shapes, toEntity, type Entity, type Entry } from './entities.ts'

type Schedule = readonly (ReadingShape | NoteShape)[]

// Any object that a schedule leads to. A book has both lists.
interface Mapped extends Partial<Pick<BookShape, 'authorList' | 'editorList'>> {
  $shape: string | null;
}

// Something in the directory that the schedule of a meeting leads to
export interface MeetingEntity extends Entity {
  roles: string[];
}

export interface Meeting {
  uri: string;
  date: Date;
  schedule: Schedule;
  links: readonly string[];
  entities: MeetingEntity[];
}

export function generate(store: Store): Meeting[] {
  const meetings = MeetingShape.all(store).map(meeting => {
    const { $node, date, schedule = [], postedLinks = []} = meeting

    return {
      uri: 'archive.html#' + $node.value.split('#')[1],
      date,
      schedule,
      links: postedLinks,
      entities: getEntities(schedule),
    }
  })

  return meetings.toSorted((a, b) => b.date.getTime() - a.date.getTime())
}

// The path from a reading to an entity depends on the kind of reading, so
// this looks through every property of whatever the schedule leads to.
function getEntities(schedule: Schedule): MeetingEntity[] {
  const reached = new Set<Mapped>(schedule)

  // This also visits what is added on the way
  for (const object of reached) {
    Object.values(object).flat().filter(isMapped).forEach(value => reached.add(value))
  }

  const objects = [...reached]
      , authors = new Set<Entry>(objects.flatMap(({ authorList = []}) => authorList))
      , editors = new Set<Entry>(objects.flatMap(({ editorList = []}) => editorList))
      , entries = shapes.flatMap(({ name }) => objects.filter(
        (object): object is Entry => object.$shape === name))

  // Authors come first, and then editors, in the order of their lists
  return [...new Set([...authors, ...editors, ...entries])].map(entry => ({
    ...toEntity(entry),
    roles: [
      ...authors.has(entry) ? ['author'] : [],
      ...editors.has(entry) ? ['editor'] : [],
    ],
  }))
}

function isMapped(value: unknown): value is Mapped {
  return typeof value === 'object' && value !== null && '$shape' in value
}
