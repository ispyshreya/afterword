import { browserPages } from "./library";
export const browserHistory = Array.from({ length: 150 }, (_, i) => {
  const page = browserPages[i % browserPages.length];
  const d = new Date("2025-06-02T12:00:00");
  d.setDate(d.getDate() + Math.floor(i * 1.6));
  return {
    id: "visit_" + i,
    url: page.title,
    date: d.toISOString(),
    contentId: page.id,
  };
});
