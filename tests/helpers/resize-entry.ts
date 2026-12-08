export function resizeEntry(target: Element, width: number, height: number): ResizeObserverEntry {
  const size = [{ inlineSize: width, blockSize: height }]
  return {
    target,
    borderBoxSize: size,
    contentBoxSize: size,
    devicePixelContentBoxSize: size,
    contentRect: new DOMRectReadOnly(0, 0, width, height),
  }
}

// jsdom has no layout or observer delivery. Mirror the fixture's initial size.
export function deliverFixtureSize(callback: ResizeObserverCallback, target: Element) {
  const { width, height } = target.getBoundingClientRect()
  queueMicrotask(() => callback([resizeEntry(target, width, height)], {} as ResizeObserver))
}
