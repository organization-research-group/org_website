// What the site uses of packages that have no types.

declare module 'org-n3-utils' {
  import type { Quad_Object, Store, Term } from 'n3'

  /** Throws if the list is not well formed. */
  export function rdfListToArray(store: Store, head: Term): Quad_Object[]
}

declare module 'citeproc' {
  const citeproc: {
    DateParser: {
      /** To a CSL date. Throws if there is no text. */
      parseDateToArray(text: string): unknown
    }
  }
  export default citeproc
}

declare module 'html2hscript' {
  /** Writes HTML as the source of calls to `h`. */
  export default function toHyperscript(
    html: string,
    done: (error: Error | null, source: string) => void,
  ): void
}
