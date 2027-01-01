import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Card, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "About Project · Campus Navigator" };

const list = (items: string[]) => (
  <ul className="list-disc space-y-1 pl-5">
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

const SECTIONS: { title: string; wide?: boolean; body: ReactNode }[] = [
  {
    title: "Project overview",
    wide: true,
    body: (
      <p>
        Campus Navigator is an AI-based walking navigation system. It represents a campus as a weighted graph and uses
        the A* search algorithm, written by hand in Java, to find the shortest walking route between two places. A web
        interface shows the route on a map and replays how the algorithm found it.
      </p>
    ),
  },
  {
    title: "Problem statement",
    body: (
      <p>
        New students and visitors often do not know where buildings are or which way is shortest, and a path may be
        closed for repairs or events. A printed map cannot answer either problem.
      </p>
    ),
  },
  {
    title: "Objectives",
    body: list([
      "Implement A* correctly and verify that its routes are optimal.",
      "Recalculate routes when paths are blocked.",
      "Make the search process visible for learning.",
      "Keep campus data easy to edit.",
    ]),
  },
  {
    title: "Proposed solution",
    body: (
      <p>
        Locations become graph nodes and walkways become weighted edges. A Java Spring Boot server runs A* on request
        and returns the route, its distance, an estimated walking time and a step-by-step trace.
      </p>
    ),
  },
  {
    title: "Artificial Intelligence and search",
    body: (
      <p>
        A core area of AI is problem solving by search: exploring possible states to reach a goal. A* is an{" "}
        <em>informed</em> search, because it uses knowledge about the problem (a heuristic) to try promising options
        first. It involves no training data or machine learning.
      </p>
    ),
  },
  {
    title: "The evaluation function",
    wide: true,
    body: (
      <>
        <p className="rounded-lg bg-navy-900 px-4 py-3 text-center font-mono text-base text-white">
          f(n) = g(n) + h(n)
        </p>
        <dl className="mt-3 grid gap-3 sm:grid-cols-3">
          {[
            ["g(n)", "The actual distance walked from the start to node n."],
            ["h(n)", "The estimated distance left: the straight line from n to the destination."],
            ["f(n)", "The estimated length of the whole route through n. The lowest is explored first."],
          ].map(([term, meaning]) => (
            <div key={term} className="rounded-lg border border-slate-200 p-3">
              <dt className="font-mono font-semibold text-blue-700">{term}</dt>
              <dd className="mt-1">{meaning}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3">
          h(n) = √((x₂ − x₁)² + (y₂ − y₁)²). No walkway is allowed to be shorter than the straight line between its
          ends, so h(n) never overestimates (admissible) and h(n) ≤ cost(n, m) + h(m) (consistent). This guarantees the
          first route A* completes is a shortest one.
        </p>
      </>
    ),
  },
  {
    title: "How the algorithm works",
    wide: true,
    body: (
      <ol className="list-decimal space-y-1 pl-5">
        <li>Put the start node in a priority queue with g = 0.</li>
        <li>Remove the node with the lowest f(n) and mark it explored. If it is the destination, stop.</li>
        <li>For each neighbour, skip it if it is explored, closed, or reached only by a blocked path.</li>
        <li>Calculate the new g(n). If it is better than the known one, record it, remember the parent and queue it.</li>
        <li>Repeat until the destination is reached or the queue is empty (no route).</li>
        <li>Follow the parent links back from the destination to rebuild the route.</li>
      </ol>
    ),
  },
  {
    title: "System architecture",
    body: (
      <div className="space-y-2 text-center text-xs font-medium">
        {[
          "Next.js web interface (React, Leaflet)",
          "REST API: Spring Boot controllers",
          "Services: navigation, locations, paths",
          "A* algorithm and campus graph",
          "Repository: campus.json",
        ].map((layer, i) => (
          <div key={layer}>
            {i > 0 && <p className="text-slate-400">↓</p>}
            <p className="rounded-lg border border-slate-200 bg-slate-50 py-2">{layer}</p>
          </div>
        ))}
      </div>
    ),
  },
  {
    title: "Technology stack",
    body: list([
      "Java 21, Spring Boot 3, Maven",
      "PriorityQueue, HashMap and HashSet for A*",
      "JUnit 5 and Spring Boot Test",
      "Next.js, React, TypeScript, Tailwind CSS",
      "Leaflet, React Leaflet, Lucide icons",
      "JSON file storage",
    ]),
  },
  {
    title: "Applications",
    body: list([
      "Orientation for new students and visitors",
      "Finding routes during exams and events",
      "Teaching informed search",
      "Adaptable to hospitals, malls and industrial sites",
    ]),
  },
  {
    title: "Limitations",
    body: list([
      "The map and distances are illustrative samples, not a surveyed campus.",
      "No GPS or live position tracking.",
      "Walking time assumes a fixed speed and flat ground.",
      "Paths are two-way; stairs and accessibility are not modelled.",
      "No user accounts, so anyone using the app can edit campus data.",
    ]),
  },
  {
    title: "Future enhancements",
    wide: true,
    body: list([
      "Survey real coordinates and use a haversine heuristic on a street map.",
      "Store data in PostgreSQL.",
      "Step-free and covered-walkway route options.",
      "Indoor navigation across floors.",
      "Live GPS guidance and an administrator login.",
    ]),
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader title="About Project" description="AI-Based Campus Walking Navigation System Using A* Search Algorithm" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {SECTIONS.map((section) => (
          <Card key={section.title} title={section.title} className={section.wide ? "lg:col-span-2" : undefined}>
            <div className="text-sm leading-relaxed text-slate-600">{section.body}</div>
          </Card>
        ))}
      </div>
    </>
  );
}
