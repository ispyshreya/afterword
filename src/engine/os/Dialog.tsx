import { PixelSprite } from "../../art-next/PixelSprite";

type Choice = { label: string; onClick: () => void };

/** A centered modal with Aftie, a question, and cancel / confirm buttons. */
export default function Dialog({
  label,
  title,
  body,
  cancel,
  confirm,
}: {
  /** Accessible name; when given the section is announced as a dialog. */
  label?: string;
  title: string;
  body: string;
  cancel: Choice;
  confirm: Choice;
}) {
  return (
    <div className="modal-overlay">
      <section
        className="dialog"
        {...(label ? { role: "dialog", "aria-label": label } : {})}
      >
        <PixelSprite size={64} />
        <h2>{title}</h2>
        <p>{body}</p>
        <button onClick={cancel.onClick}>{cancel.label}</button>
        <button className="primary" onClick={confirm.onClick}>
          {confirm.label}
        </button>
      </section>
    </div>
  );
}
