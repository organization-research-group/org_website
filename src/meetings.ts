import type { Store } from 'n3'
import { MeetingShape, type BookShape } from '../org.shapes.ttl'
import { shapes } from './entities.ts'

type ScheduleItem = NonNullable<MeetingShape['schedule']>[number]

// Any object that a schedule leads to. A book has both lists.
interface Mapped extends Partial<Pick<BookShape, 'authorList' | 'editorList'>> {
  $node: MeetingShape['$node'];
  $shape?: string;
}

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
      entities: getEntities(schedule),
    }
  })

  return meetings.toSorted((a, b) => b.date.getTime() - a.date.getTime())
}

// The path from a reading to an entity depends on the kind of reading, so
// this looks through every property of whatever the schedule leads to.
function getEntities(schedule: readonly ScheduleItem[]) {
  const reached = new Set<Mapped>(schedule)
      , entities = new Map<string, MeetingEntity>()

  // This also visits what is added on the way
  for (const object of reached) {
    Object.values(object).flat().filter(isMapped).forEach(value => reached.add(value))
  }

  const add = ({ $node }: Mapped, role?: string) => {
    const entity = entities.get($node.value) ?? { id: $node.value, roles: new Set() }

    if (role) entity.roles.add(role)

    entities.set($node.value, entity)
  }

  // Authors and then editors, in the order of their lists
  reached.forEach(({ authorList = []}) => authorList.forEach(author => add(author, 'author')))
  reached.forEach(({ editorList = []}) => editorList.forEach(editor => add(editor, 'editor')))

  // Then everything else that is in the directory
  shapes.forEach(({ name }) => {
    reached.forEach(object => { if (object.$shape === name) add(object) })
  })

  return [...entities.values()]
}

function isMapped(value: unknown): value is Mapped {
  return typeof value === 'object' && value !== null && '$node' in value
}
