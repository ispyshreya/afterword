import { addDays } from "./dates";
import { browserPages } from "./library";
export const browserHistory = Array.from({ length: 150 }, (_, i) => {
  const page = browserPages[i % browserPages.length];
  return {
    id: "visit_" + i,
    url: page.title,
    date: addDays("2025-06-02", Math.floor(i * 1.6)) + "T12:00:00",
    contentId: page.id,
  };
});
