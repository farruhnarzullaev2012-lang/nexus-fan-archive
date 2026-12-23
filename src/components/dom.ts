/** Tiny DOM builder. Text always goes through textContent, so input cannot become HTML. */
type Props = Partial<Record<string, string | boolean | ((e: Event) => void)>>;

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (typeof value === 'function') node.addEventListener(key, value);
    else if (typeof value === 'boolean') { if (value) node.setAttribute(key, ''); }
    else if (value !== undefined) node.setAttribute(key, value);
  }
  node.append(...kids);
  return node;
}

export const $ = <T extends HTMLElement = HTMLElement>(selector: string): T => document.querySelector<T>(selector)!;

/** Rebuilds a container without losing keyboard focus on the matching control. */
export function render(host: HTMLElement, ...kids: Node[]): void {
  const key = host.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.k : undefined;
  host.replaceChildren(...kids);
  if (key) host.querySelector<HTMLElement>(`[data-k="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
}
