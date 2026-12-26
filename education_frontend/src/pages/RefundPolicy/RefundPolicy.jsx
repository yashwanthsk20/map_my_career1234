import React from "react";

const POLICY_POINTS = [
  "The subscription fee is a one-time, non-refundable payment.",
  "The subscription is valid only for the specified academic/admission season.",
  "Once payment is completed and subscription access is activated, cancellation or refund requests due to a change of mind, non-utilisation or personal reasons will not be entertained.",
  "The subscription fee does not guarantee admission to any particular college, rank, scholarship or seat.",
  "MapMyCareer360 will remain responsible for delivering the services and benefits explicitly promised under the subscription.",
  "Refunds or other appropriate remedies will be considered in cases of duplicate payments, failure to deliver the promised services or other circumstances where required by applicable law.",
];

export default function RefundPolicy() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 760, lineHeight: 1.7 }}>
        <h1 style={{ fontSize: "clamp(1.5rem, 4vw, 2.1rem)", marginBottom: 24 }}>
          Subscription Fee &amp; Refund Policy – MapMyCareer360
        </h1>
        <ol style={{ paddingLeft: 22 }}>
          {POLICY_POINTS.map((point) => (
            <li key={point} style={{ marginBottom: 14 }}>
              {point}
            </li>
          ))}
        </ol>
        <p style={{ marginTop: 24, fontWeight: 600 }}>
          By completing the payment, the student/parent confirms that they have
          read and accepted the subscription terms and refund policy.
        </p>
      </div>
    </section>
  );
}