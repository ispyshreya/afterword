/** The id of the one description every marked control points at. */
export const NEWS_DESC = "news-desc";
export const NEWS_WITHIN_DESC = "news-within-desc";

/**
 * The red "new" dot. It is drawn, never text: the control it sits on keeps
 * its own name and is described by NewsDescriptions (aria-describedby).
 */
export function NewsDot({
  corner = false,
  within = false,
}: {
  corner?: boolean;
  /** Something new is inside (a folder holding a new folder). */
  within?: boolean;
}) {
  return (
    <span
      className={`news-dot ${corner ? "corner" : ""} ${within ? "within" : ""}`}
      aria-hidden="true"
    />
  );
}

/** Props for a control that may carry a dot. */
export const newsProps = (isNew: boolean, within = false) =>
  isNew || within
    ? {
        "data-new": isNew ? "true" : "within",
        "aria-describedby": isNew ? NEWS_DESC : NEWS_WITHIN_DESC,
      }
    : {};

/** The descriptions marked controls point at (rendered once, hidden). */
export function NewsDescriptions() {
  return (
    <>
      <span id={NEWS_DESC} hidden>
        New since you last looked
      </span>
      <span id={NEWS_WITHIN_DESC} hidden>
        Holds something new
      </span>
    </>
  );
}
