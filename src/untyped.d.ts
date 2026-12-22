// What the site uses of packages that have no types.

declare module 'html2hscript' {
  /** Writes HTML as the source of calls to `h`. */
  export default function toHyperscript(
    html: string,
    done: (error: Error | null, source: string) => void,
  ): void
}
