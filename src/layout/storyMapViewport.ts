export type StoryMapTargetRect = { x: number; width: number };
export type StoryMapViewportAnchor = { storyId: string; offsetRatio: number };

function validRect(rect: StoryMapTargetRect | undefined): rect is StoryMapTargetRect {
  return Boolean(rect && Number.isFinite(rect.x) && Number.isFinite(rect.width) && rect.width > 0);
}

/** Keep a visible book, rather than an old pixel offset, when the horizontal shelf reflows. */
export function getStoryMapViewportAnchor({ entries, rects, scrollX, width, selectedId }: {
  entries: readonly { storyId: string }[];
  rects: ReadonlyMap<string, StoryMapTargetRect>;
  scrollX: number; width: number; selectedId: string | null;
}): StoryMapViewportAnchor | null {
  if (!Number.isFinite(scrollX) || !Number.isFinite(width) || width <= 0) return null;
  const measured = entries.flatMap(({ storyId }) => {
    const rect = rects.get(storyId);
    return validRect(rect) ? [{ storyId, rect }] : [];
  });
  const visible = measured.filter(({ rect }) => rect.x + rect.width > scrollX && rect.x < scrollX + width);
  const selection = visible.find(({ storyId }) => storyId === selectedId);
  // At the beginning, preserve the leading book unless a preview has an explicit focus target.
  if (scrollX <= 0 && !selection) return null;
  const target = selection ?? visible[0] ?? measured.find(({ rect }) => rect.x + rect.width > scrollX) ?? measured.at(-1);
  return target ? { storyId: target.storyId, offsetRatio: (scrollX - target.rect.x) / target.rect.width } : null;
}

/** Preserve the position inside a leading book, including the intentional leading padding.
 * A selected later book is brought into the smaller viewport after a wide-to-phone reflow. */
export function getStoryMapViewportOffset(anchor: StoryMapViewportAnchor, rect: StoryMapTargetRect,
  padding = 0, viewportWidth?: number): number | null {
  if (!validRect(rect) || !Number.isFinite(anchor.offsetRatio) || !Number.isFinite(padding)) return null;
  let offset = Math.max(0, rect.x + anchor.offsetRatio * rect.width);
  if (viewportWidth !== undefined && Number.isFinite(viewportWidth) && viewportWidth > 0) {
    if (anchor.offsetRatio < 0 && rect.x + rect.width > offset + viewportWidth - padding) {
      offset = Math.max(0, rect.x + rect.width + padding - viewportWidth);
    } else if (rect.x + rect.width <= offset + padding || rect.x >= offset + viewportWidth) {
      offset = Math.max(0, rect.x - padding);
    }
  }
  return offset;
}
