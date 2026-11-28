import { Coffee } from 'lucide-react';

export function ReceiptIllustration() {
  return (
    <figure className="receipt-stage" aria-label="Contoh struk Warung Kopi Gunung untuk meja empat">
      <div className="receipt-printer">
        <div className="receipt-slot" />
        <div className="sample-ticket">
          <Coffee size={34} strokeWidth={1.7} aria-hidden="true" />
          <strong className="ticket-brand">Warung Kopi Gunung</strong>
          <div className="ticket-meta"><span>Meja 04</span><span>#0042</span></div>
          <dl className="ticket-lines">
            <div><dt>2 × Kopi susu</dt><dd>36.000</dd></div>
            <div><dt>1 × Roti bakar</dt><dd>14.000</dd></div>
          </dl>
          <div className="ticket-total"><span>Total</span><strong>Rp50.000</strong></div>
          <div className="ticket-mark" aria-hidden="true" />
        </div>
      </div>
    </figure>
  );
}
