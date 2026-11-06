import { useState } from "react";
import { useGame } from "../../engine/state/store";
import { medDropItems, viewOf } from "../../content/visibility";
import { EvidenceReader } from "../AppRouter";
export default function MedDrop() {
  const g = useGame(),
    [detail, setDetail] = useState(false);
  return (
    <div className="meddrop padded">
      <div className="eyebrow">CARE, DELIVERED.</div>
      <h1>MedDrop</h1>
      <p>Order history · Wren Castellano</p>
      <article className="meddrop-order">
        <small>DELIVERED · DEC 29, 2025</small>
        <h2>Order #MD-55120</h2>
        <p>Zolpidem 10mg ×30</p>
        <button onClick={() => setDetail(!detail)}>
          {detail ? "Hide details" : "View order details"}
        </button>
      </article>
      {detail && (
        <>
          {medDropItems(viewOf(g)).map((item) => (
            <EvidenceReader key={item.id} item={item} />
          ))}
        </>
      )}
    </div>
  );
}
