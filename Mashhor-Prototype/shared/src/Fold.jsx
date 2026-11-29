/**
 * Collapsible side-column card (native <details>). Shared cards placed inside
 * lose their own frame and heading in CSS; the summary line replaces them.
 */
export function Fold({ title, meta, defaultOpen = false, children }) {
  return (
    <details className="card proto-fold" open={defaultOpen}>
      <summary>
        <span className="proto-fold-title">{title}</span>
        {meta && <span className="proto-fold-meta">{meta}</span>}
      </summary>
      {children}
    </details>
  )
}
