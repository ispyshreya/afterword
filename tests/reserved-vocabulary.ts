/**
 * Words that belong to the investigation. Everyday mail, texts, notes,
 * browsing and the restored production folder must never echo them, so a
 * clue only ever lives in its own file. Shared by the repetition and
 * Recycle Bin content tests.
 */
export const reservedVocabulary =
  /\bscars?\b|eyebrow|\blanterns?\b|doodle|door code|keypad|\bremote(ly)?\b|\bdelet(e|ed|es|ing|ion|ions)\b|offline|\busb\b|original record|sleeping pill|zolpidem|meddrop|telehealth|pharmac|webcam|camera|\bjunk\b|mail rule|rule created|\bforg(e|ed|ery)\b|spyware|afterglow|lossless|confess|real name|identity|tide ?pool|location data|\bgps\b|callie|brandt|kessler|dunleavy|reyes|\bvoss\b|priya|\bowen\b|jetty|\bpiers?\b|wharf/i;
