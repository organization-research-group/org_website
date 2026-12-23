import { Cite, type CSL, type CSLName } from '@citation-js/core'
import '@citation-js/plugin-csl'
import type { Store } from 'n3'
import {
  ReadingShape,
  type AcademicArticleShape,
  type BlogPostShape,
  type BookSectionShape,
  type BookShape,
  type ConferencePaperShape,
  type LectureShape,
  type PersonShape,
  type ReportShape,
} from '../org.shapes.ttl'

export function generate(store: Store) {
  const citations: Record<string, string> = {}

  ReadingShape.all(store).forEach(reading => {
    // With asEntryArray, each entry is a pair of its id and its HTML
    const [ entry ] = new Cite(toCSL(reading)).format('bibliography', {
      asEntryArray: true,
      format: 'html',
      lang: 'en-US',
      template: 'apa',
    })

    const [ , html ] = entry

    citations[reading.$node.value] = html
  })

  return citations
}

function toCSL(reading: ReadingShape): CSL {
  switch (reading.$shape) {
  case 'AcademicArticleShape': return academicArticle(reading)
  case 'BlogPostShape': return blogPost(reading)
  case 'BookShape': return book(reading)
  case 'BookSectionShape': return bookSection(reading)
  case 'ConferencePaperShape': return conferencePaper(reading)
  case 'LectureShape': return lecture(reading)
  case 'ReportShape': return report(reading)
  }
}

function academicArticle(article: AcademicArticleShape): CSL {
  const issue = article.inIssue

  return {
    ...common(article),
    type: 'article-journal',
    page: article.pageRange,
    URL: article.uri,
    DOI: article.doi[0],
    'container-title': issue.inJournal.title,
    issued: { raw: issue.date },
    volume: issue.volume,
    issue: issue.issue,
  }
}

function blogPost(post: BlogPostShape): CSL {
  return {
    ...common(post),
    type: 'post-weblog',
    genre: 'Blog post',
    URL: post.uri,
    'container-title': post.inBlog.title,
    issued: { raw: post.date },
  }
}

function book(book: BookShape): CSL {
  return {
    ...common(book),
    ...publishedBy(book.publisher[0]),
    type: 'book',
    URL: book.uri,
    DOI: book.doi[0],
    editor: agents(book.editorList),
    issued: { raw: book.date },
  }
}

function bookSection(section: BookSectionShape): CSL {
  const book = section.inBook

  return {
    ...common(section),
    ...publishedBy(book.publisher[0]),
    type: 'chapter',
    page: section.pageRange,
    DOI: section.doi[0] ?? book.doi[0],
    'container-title': book.title,
    editor: agents(book.editorList),
    issued: { raw: book.date },
  }
}

function conferencePaper(paper: ConferencePaperShape): CSL {
  const proceedings = paper.inProceedings

  return {
    ...common(paper),
    ...publishedBy(proceedings.publisher[0]),
    type: 'paper-conference',
    page: paper.pageRange,
    DOI: paper.doi[0],
    'container-title': proceedings.title,
    issued: { raw: proceedings.date },
  }
}

function lecture(lecture: LectureShape): CSL {
  return {
    ...common(lecture),
    type: 'book', // Whatever, as long as all the fields are in there.
    URL: lecture.uri,
    medium: lecture.format[0],
    'event-date': { raw: lecture.creationDate },
    issued: { raw: lecture.issuedDate },
  }
}

function report(report: ReportShape): CSL {
  return {
    ...common(report),
    type: 'report',
    publisher: report.issuer?.name,
    URL: report.uri,
    DOI: report.doi[0],
    issued: { raw: report.date },
  }
}

function common({ $node, title, authorList }: ReadingShape) {
  return {
    id: $node.value.replace(/.*:/, ''),
    title,
    author: agents(authorList),
  }
}

function agents(people: readonly PersonShape[] = []): CSLName[] {
  return people.map(({ givenName, surname, suffixName }) => ({
    given: givenName,
    family: surname,
    suffix: suffixName,
  }))
}

// A journal can be a publisher as well, and is left out of the citation.
function publishedBy(publisher: BookShape['publisher'][number]) {
  return publisher.$shape === 'PublisherShape'
    ? { publisher: publisher.name, 'publisher-place': publisher.place }
    : {}
}
