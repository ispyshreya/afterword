import { canon } from "../../content/canon";
export function validatePassword(
  kind: "lockbox" | "session" | "tidepool",
  value: string,
) {
  if (kind === "lockbox")
    return [
      "01192024",
      "01-19-2024",
      "1/19/2024",
      "01/19/2024",
      "1192024",
    ].includes(value.trim());
  if (kind === "session")
    return value.trim().toLowerCase() === canon.passwords.session.toLowerCase();
  return value.replace(/[\s-]/g, "").toUpperCase() === canon.passwords.tidepool;
}
