// Where the page's text sits, so things drawn beside it (the rose, the golden points, the intro's code panel) stay
// clear of it.

/** Where a section's text starts, as an x in RTL page terms (mirrored for LTR): the space before it is free. */
export function textEdge(selector: string, w: number, ltr: boolean): number | null {
  let l = Infinity, r = -Infinity;
  document.querySelectorAll(selector).forEach((el) => {
    // Inline text: the box of the text itself (a heading with max-width may be narrower than its element).
    const range = document.createRange();
    range.selectNodeContents(el);
    const b = el.matches(".who") ? el.getBoundingClientRect() : range.getBoundingClientRect();
    if (!b.width) return;
    l = Math.min(l, b.left);
    r = Math.max(r, b.right);
  });
  if (l === Infinity) return null;
  return ltr ? w - r : l;
}
