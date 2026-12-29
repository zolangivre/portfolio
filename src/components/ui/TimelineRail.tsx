/**
 * The vertical connector line for `.timeline` (Experience/Education
 * sections): absolutely positioned so it doesn't participate in the layout,
 * drawing itself top-down as the section scrolls (`.timeline-rail` in
 * styles.css). Node markers per row are plain CSS (`.timeline-row::before`)
 * since they need no independent animation — they fade in together with their
 * own row.
 */
export function TimelineRail() {
  return <span aria-hidden="true" className="timeline-rail" />
}
