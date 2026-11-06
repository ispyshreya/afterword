import { useEffect, useState } from "react";
export default function PdfDocument({
  title,
  body,
  textSize,
}: {
  title: string;
  body: string;
  textSize: number;
}) {
  const [page, setPage] = useState(0),
    pages = body.split("\f");
  useEffect(() => setPage(0), [title]);
  return (
    <div className="pdf-document">
      <nav className="pdf-toolbar">
        <button disabled={page === 0} onClick={() => setPage(page - 1)}>
          ← Previous
        </button>
        <span>
          {page + 1} / {pages.length}
        </span>
        <button
          disabled={page === pages.length - 1}
          onClick={() => setPage(page + 1)}
        >
          Next →
        </button>
        <small>READ-ONLY PDF</small>
      </nav>
      <section className="pdf-page" style={{ fontSize: (14 * textSize) / 100 }}>
        <header>{title}</header>
        <div className="document-text">{pages[page]}</div>
        <footer>{page + 1}</footer>
      </section>
    </div>
  );
}
