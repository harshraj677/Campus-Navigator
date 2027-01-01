export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export const metres = (value: number) => `${Math.round(value * 10) / 10} m`;

export const minutes = (value: number) => (value < 1 ? "< 1 min" : `${Math.round(value * 10) / 10} min`);

/** Matches Edge.idOf on the server: the same id in either direction. */
export const pathId = (a: string, b: string) => (a <= b ? `${a}--${b}` : `${b}--${a}`);

export const pathIds = (nodes: string[]) => new Set(nodes.slice(1).map((n, i) => pathId(nodes[i], n)));
