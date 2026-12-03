'use client';

import { useState } from 'react';
import {
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  Download,
  Printer,
  X,
  Sparkles,
  Lock,
  Stethoscope,
  Plane,
  FileCheck,
} from 'lucide-react';
import { PriceDisplay } from '@/components/price-display';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'tier_upgrade' | 'teleconsult';
  caseId?: string;
  targetTier?: 'Assisted' | 'Concierge';
  doctor?: {
    id: string;
    full_name: string;
    specialty: string;
    teleconsult_fee_usd?: number | null;
  };
  customAmountUsd?: number;
  onSuccess?: (receipt: any) => void;
}

export function CheckoutModal({
  isOpen,
  onClose,
  mode,
  caseId,
  targetTier = 'Assisted',
  doctor,
  customAmountUsd,
  onSuccess,
}: CheckoutModalProps) {
  const [selectedTier, setSelectedTier] = useState<'Assisted' | 'Concierge'>(targetTier);
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('888');
  const [cardHolder, setCardHolder] = useState('International Patient');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<any>(null);

  if (!isOpen) return null;

  const tierPrices = {
    Assisted: 99,
    Concierge: 499,
  };

  const amountUsd =
    mode === 'tier_upgrade'
      ? tierPrices[selectedTier]
      : customAmountUsd || doctor?.teleconsult_fee_usd || 60;

  const itemName =
    mode === 'tier_upgrade'
      ? `${selectedTier} Care Facilitation Plan`
      : `Specialist Video Consultation · ${doctor?.full_name || 'Senior Specialist'}`;

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    try {
      if (mode === 'tier_upgrade' && caseId) {
        const res = await fetch('/api/cases/upgrade-tier', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            caseId,
            tier: selectedTier,
            paymentMethod: 'visa_card',
          }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Payment processing failed');

        setReceipt({
          invoiceNumber: data.receipt?.invoiceNumber || `INV-MB-2026-${Math.floor(10000 + Math.random() * 90000)}`,
          itemName: `${selectedTier} Care Plan Upgrade`,
          amountUsd,
          date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
          cardLast4: '4242',
        });

        if (onSuccess) onSuccess(data.receipt);
      } else {
        // Teleconsult payment simulation
        const invoiceNumber = `INV-MB-2026-${Math.floor(10000 + Math.random() * 90000)}`;
        setReceipt({
          invoiceNumber,
          itemName,
          amountUsd,
          date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
          cardLast4: '4242',
        });

        if (onSuccess) onSuccess({ invoiceNumber, amountUsd });
      }
    } catch (err: any) {
      alert('Checkout error: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150 text-xs">
        {/* Header */}
        <div className="flex items-center justify-between border-b pb-3.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#f0fdfa] text-[#2f7b62] flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-gray-900">
                {receipt ? 'Official Tax Invoice & Receipt' : 'Secure Service Checkout'}
              </h3>
              <p className="text-[11px] text-gray-500">
                {receipt ? 'Payment Confirmed · Indian GST Registered' : '256-Bit Encrypted International Gateway'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 p-1 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {receipt ? (
          // RECEIPT VIEW
          <div className="space-y-4">
            <div className="bg-[#f0fdfa] border border-[#2f7b62]/30 p-5 rounded-2xl space-y-3 print:border-none">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#2f7b62]">
                    MedBridge India Facilitation Services
                  </div>
                  <h4 className="font-black text-sm text-gray-900 mt-0.5">{receipt.itemName}</h4>
                  <div className="text-[10px] text-gray-500 font-mono mt-0.5">
                    Invoice: <strong className="text-gray-800">{receipt.invoiceNumber}</strong>
                  </div>
                </div>

                <div className="text-right">
                  <span className="bg-emerald-600 text-white font-black text-[10px] uppercase px-2.5 py-0.5 rounded-md inline-block shadow-2xs">
                    PAID
                  </span>
                  <div className="text-[10px] text-gray-400 mt-1">{receipt.date}</div>
                </div>
              </div>

              <div className="border-t border-emerald-100 pt-3 flex items-center justify-between">
                <span className="text-gray-600 font-medium">Total Amount Settled:</span>
                <PriceDisplay amount={receipt.amountUsd} className="font-black text-lg text-[#2f7b62]" />
              </div>

              <div className="text-[10px] text-gray-500 bg-white/70 p-2.5 rounded-xl border border-emerald-100/50 flex justify-between">
                <span>Payment Method: <strong>Card ending in {receipt.cardLast4}</strong></span>
                <span>GST Registration: <strong>07AABCM8291P1Z0</strong></span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-4 py-2 rounded-xl font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="bg-[#2f7b62] hover:bg-[#266450] text-white px-5 py-2 rounded-xl font-bold text-xs shadow transition cursor-pointer"
              >
                Done & Return
              </button>
            </div>
          </div>
        ) : (
          // CHECKOUT FORM
          <form onSubmit={handlePay} className="space-y-4">
            {/* Mode: Tier Selection */}
            {mode === 'tier_upgrade' && (
              <div className="space-y-2">
                <label className="block font-bold text-gray-700">Select Care Plan Tier</label>
                <div className="grid grid-cols-2 gap-3">
                  <div
                    onClick={() => setSelectedTier('Assisted')}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition ${
                      selectedTier === 'Assisted'
                        ? 'border-[#2f7b62] bg-[#f0fdfa] ring-2 ring-[#2f7b62]/20'
                        : 'border-gray-200 bg-gray-50 hover:bg-gray-100/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-sm text-gray-900">Assisted Care</span>
                      <PriceDisplay amount={99} className="font-black text-[#2f7b62]" />
                    </div>
                    <p className="text-[10px] text-gray-500 mt-1 leading-snug">
                      Dedicated nurse coordinator, free airport pickup, and hospital visa facilitation.
                    </p>
                  </div>

                  <div
                    onClick={() => setSelectedTier('Concierge')}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition ${
                      selectedTier === 'Concierge'
                        ? 'border-[#2f7b62] bg-[#f0fdfa] ring-2 ring-[#2f7b62]/20'
                        : 'border-gray-200 bg-gray-50 hover:bg-gray-100/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-sm text-gray-900">VIP Concierge</span>
                      <PriceDisplay amount={499} className="font-black text-[#2f7b62]" />
                    </div>
                    <p className="text-[10px] text-gray-500 mt-1 leading-snug">
                      24/7 private vehicle + driver, luxury suite discounts, dedicated clinical translator.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Price Preview Card */}
            <div className="bg-gray-50 p-3.5 rounded-2xl border border-gray-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-gray-400 block font-semibold">Service:</span>
                <span className="font-bold text-gray-900">{itemName}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-gray-400 block font-semibold">Total Due:</span>
                <PriceDisplay amount={amountUsd} className="text-base font-black text-[#2f7b62]" />
              </div>
            </div>

            {/* Payment Fields */}
            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Cardholder Name</label>
                <input
                  type="text"
                  required
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Card Number (Demo Sandbox)</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl pl-9 pr-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none font-mono"
                  />
                  <CreditCard className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Expiry</label>
                  <input
                    type="text"
                    required
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    placeholder="MM/YY"
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">CVV</label>
                  <input
                    type="password"
                    required
                    maxLength={4}
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#2f7b62] focus:outline-none font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between">
              <span className="text-[10px] text-gray-400 flex items-center gap-1">
                <Lock className="w-3 h-3 text-[#2f7b62]" />
                <span>Instant tax invoice issued upon settlement</span>
              </span>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border rounded-xl text-gray-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#2f7b62] hover:bg-[#266450] text-white px-5 py-2 rounded-xl font-bold flex items-center gap-1.5 shadow transition cursor-pointer"
                >
                  {submitting ? 'Processing Payment...' : 'Pay & Generate Receipt'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
