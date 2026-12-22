import { timeFormat } from "d3-time-format";
import toHyperscript from "html2hscript";
import h from "hyperscript";
import pretty from "pretty";
import type { Entity } from "./entities.ts";
import type { Meeting } from "./meetings.ts";

export interface Grist {
  bibliography: Record<string, string>;
  meetings: Meeting[];
  entities: Record<string, Entity>;
}

interface EntityLink {
  fragment: string | undefined;
  roles: Set<string>;
  label: string;
}

function zeroPad(num: number) {
  return num.toString().padStart(2, "0");
}

function renderEntity(val: EntityLink[], key: string) {
  if (!val.length) return "";

  return h("div", [
    h("h4", key),
    h(
      "ul",
      val.map(({ fragment, roles, label }) =>
        h("li", [
          h("a", { href: `directory.html#${fragment}` }, label),
          roles.size === 0
            ? null
            : h("span.entity-role", [" (", [...roles].join(", "), ")"]),
        ]),
      ),
    ),
  ]);
}

function renderLinks(links: readonly string[]) {
  if (!links.length) return [];

  return h("div", [
    h("h4", "Links posted in meeting"),
    h(
      "ul",
      links.map((href) => h("li", [h("a", { href }, href)])),
    ),
  ]);
}

export function renderMeeting({ bibliography, entities }: Grist) {
  return async (meeting: Meeting) => {
    const renderScheduleItem = async (
      item: Meeting["schedule"][number],
    ): Promise<Element> => {
      const bibItem = bibliography[item.$node.value];

      let ret;

      if (bibItem) {
        // Trim start and end tags of bibliography
        const html = bibItem.split("\n").slice(1, -1).join("\n");

        // Make the address at the end clickable
        ret = html.replace(
          /(https?:\/\/\S+)<\/div>/,
          '<a href="$1">$1</a></div>',
        );
      } else if (item.$shape === "NoteShape") {
        ret = `<div>${item.description}</div>`;
      } else {
        ret = '<p style="background-color: red;">Missing citation</p>';
      }

      return new Promise((resolve, reject) =>
        toHyperscript(ret.trim(), (err, tree) => {
          if (err) {
            reject(err);
          }

          resolve(eval(tree));
        }),
      );
    };

    const scheduleHTML = await Promise.all(
      meeting.schedule.map(renderScheduleItem),
    );

    const entityLinks = meeting.entities.map(({ id, roles }) => {
      const entity = entities[id];

      return {
        roles,
        categoryLabel: entity.categoryLabel,
        label: entity.label,
        fragment: id.split("#")[1],
      };
    });

    const linksByCategory = Map.groupBy(
      entityLinks,
      (link) => link.categoryLabel,
    );

    const entitiesHTML = [...linksByCategory].map(([categoryLabel, links]) =>
      renderEntity(links, categoryLabel),
    );

    const linksHTML = renderLinks(meeting.links);

    return h(
      "div.meeting",
      {
        id: meeting.node.value.split("#")[1],
      },
      [
        h("h3.meeting--date", timeFormat("%A, %B %e, %Y")(meeting.date)),

        h(".meeting--schedule", scheduleHTML),

        h(".meeting--links", linksHTML),

        h(".meeting--entities", entitiesHTML),
      ],
    );
  };
}

export async function renderMain(grist: Grist) {
  const meetings = await Promise.all(
    grist.meetings.slice(0, 6).map(renderMeeting(grist)),
  );

  return renderPage(
    h("div", [
      h("section#about", [
        h("p", [
          "ORG is a reading group at UNC Chapel Hill that meets Fridays at 10:00am ET ",
          h("strike", "in 214 Manning Hall or"),
          " via ",
          h(
            "a",
            {
              href: "https://unc.zoom.us/j/990002258",
            },
            "Zoom",
          ),
          ".",
        ]),

        h("p", [
          h(
            "a",
            {
              href: "mailto:listmanager@listserv.unc.edu?body=subscribe%20org",
            },
            "Subscribe",
          ),
          " to our email list or follow us on ",
          h(
            "a",
            {
              href: "https://bsky.app/profile/orgorgorgorgorg.bsky.social",
            },
            "Bluesky",
          ),
          " or ",
          h(
            "a",
            {
              href: "https://mastodon.social/@orgorgorgorgorg",
            },
            "Mastodon",
          ),
          " for announcements and general discussion.",
        ]),
      ]),

      h("section#current", [h("h2", "Next meeting"), meetings[0]]),

      h("section#recent", [
        h("h2#recent", "Recent meetings"),
        meetings.slice(1),
      ]),
    ]),
  );
}

export function renderDirectory(grist: Grist) {
  const weeksByEntity: Record<string, string[]> = {};

  grist.meetings.forEach((meeting) => {
    meeting.entities.forEach(({ id }) => {
      (weeksByEntity[id] ??= []).push(meeting.uri);
    });
  });

  const entitiesByType = Map.groupBy(
    Object.values(grist.entities).filter(
      ({ node }) => node.termType === "NamedNode",
    ),
    ({ categoryLabel }) => categoryLabel,
  );

  const renderType = (categoryLabel: string) =>
    (entitiesByType.get(categoryLabel) ?? [])
      .toSorted((a, b) => (a.uri < b.uri ? -1 : 1))
      .map(({ uri, node, label, homepage }) =>
        h("div#" + uri.split("#")[1], [
          h("h3", label),
          homepage && h("a.external", { href: homepage }, "Homepage"),
          h(
            "ul",
            // FIXME: weeks should always be populated
            (weeksByEntity[node.value] ?? []).map((week) =>
              h("li", [h("a", { href: week }, week.split(":")[1])]),
            ),
          ),
        ]),
      );

  return renderPage(
    h("section#index", [
      h("div", [h("h2", "People"), renderType("People")]),

      h("div", [h("h2", "Journals"), renderType("Journals")]),

      h("div", [
        h("h2", "Conferences"),
        renderType("Conferences"),

        h("h2", "Publishers"),
        renderType("Publishers"),
      ]),
    ]),
  );
}

export async function renderArchive(grist: Grist) {
  const meetings = await Promise.all(grist.meetings.map(renderMeeting(grist)));

  return renderPage(h("section", meetings));
}

function renderPage(page: Element) {
  const now = new Date(),
    lastUpdated = `${now.getFullYear()}-${zeroPad(now.getMonth() + 1)}-${zeroPad(now.getDate())}`;

  const doc = h("html", [
    h("head", [
      h("meta", { charset: "utf-8" }),
      h("link", { rel: "stylesheet", href: "org.css" }),
      h("link", {
        rel: "alternate",
        href: "feed.json",
        type: "application/json",
      }),
      h("title", "The Organization Research Group"),
    ]),

    h("body", [
      h(".content-wrapper", [
        h("header", [
          h(
            "h1",
            [
              "The ",
              ..."Organization Research Group".split("").map((letter) => {
                let classNames = "";

                if (letter.match(/[ORG]/)) classNames += ".org-firstletter";
                if (letter.match(/[oO]/)) classNames += ".org-o";
                if (letter.match(/[rR]/)) classNames += ".org-r";
                if (letter.match(/[gG]/)) classNames += ".org-g";

                if (classNames) {
                  return h("span" + classNames, letter);
                } else {
                  return letter;
                }
              }),
            ],
          ),

          h("nav", [
            h("ul", [
              h("li", h("a", { href: "index.html" }, "Home")),
              h("li", h("a", { href: "archive.html" }, "Archive")),
              h("li", h("a", { href: "directory.html" }, "Index")),
            ]),
          ]),
        ]),

        h("main", page),

        h("footer", [
          h("div", ["Last updated ", lastUpdated]),

          h("div", [
            h("a", { href: "graph.ttl" }, "Graph"),
            h("a", { href: "feed.json" }, "Feed"),
            h(
              "a",
              {
                href: "https://github.com/organization-research-group/org_website",
              },
              "Source",
            ),
          ]),
        ]),
      ]),

      h("script", { type: "text/javascript", src: "org.js" }),
    ]),
  ]);

  return pretty("<!doctype html>" + doc.outerHTML);
}
