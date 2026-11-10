import { useState } from "react";
import { useGame } from "../state/store";
import { mountedDriveFiles } from "../../content";
import { Icon } from "../../art-next/PixelSprite";
import { audio } from "../audio/AudioEngine";

// Shared attachment control for any form that can carry files off the device.
// It lists only what is on a currently mounted drive, so no filename appears
// in the UI before the drive holding it exists.
export default function AttachPicker({
  value,
  onChange,
  defaultOpen = false,
}: {
  value: string[];
  onChange: (ids: string[]) => void;
  defaultOpen?: boolean;
}) {
  const mounted = useGame((s) => s.mounted),
    [open, setOpen] = useState(defaultOpen);
  const files = mountedDriveFiles(mounted);
  const titleOf = (id: string) => files.find((f) => f.id === id)?.title;
  const attached = value.filter((id) => titleOf(id));
  const toggle = (id: string) =>
    onChange(
      attached.includes(id)
        ? attached.filter((x) => x !== id)
        : [...attached, id],
    );
  return (
    <div className="attach-picker">
      <div className="attach-chips">
        {attached.length === 0 ? (
          <p className="attach-empty">No attachments.</p>
        ) : (
          attached.map((id) => (
            <span className="attachment" key={id}>
              {titleOf(id)}
              <button
                type="button"
                className="bare"
                aria-label={`Remove ${titleOf(id)}`}
                onClick={() => toggle(id)}
              >
                ×
              </button>
            </span>
          ))
        )}
      </div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          audio.sfx("click");
          setOpen(!open);
        }}
      >
        Attach…
      </button>
      {open && (
        <div className="attach-panel" role="dialog" aria-label="Attach files">
          <small className="eyebrow">ATTACH FROM A MOUNTED DRIVE</small>
          {files.length === 0 ? (
            <p className="attach-empty">
              No drives are mounted. Connect or mount a drive to attach its
              files.
            </p>
          ) : (
            <div className="attach-list">
              {files.map((f) => (
                <label key={f.id} className="attach-row">
                  <input
                    type="checkbox"
                    aria-label={f.title}
                    checked={attached.includes(f.id)}
                    onChange={() => toggle(f.id)}
                  />
                  <Icon
                    name={
                      f.kind === "audio"
                        ? "Waveline"
                        : f.kind === "video"
                          ? "Reel"
                          : "Notes"
                    }
                    size={18}
                  />
                  <span>{f.title}</span>
                  <small>{f.folder}</small>
                </label>
              ))}
            </div>
          )}
          <button
            type="button"
            className="primary"
            onClick={() => setOpen(false)}
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}
