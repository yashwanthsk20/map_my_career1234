import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api.js';
import { loadRazorpayScript, openRazorpay } from '../../utils/razorpay.js';
import { useAuth } from '../../context/useAuth.js';
import './PredictorPaywall.css';

// Dev/demo only - see the matching server-side ALLOW_DEV_SKIP_PAYMENT flag.
// The env flag alone does nothing without that server-side flag also being
// set, so this can never grant real access in production even if left on.
const ALLOW_DEV_SKIP_PAYMENT = import.meta.env.VITE_ALLOW_DEV_SKIP_PAYMENT === 'true';

const FALLBACK_PLANS = [
  { _id: 'monthly', name: 'Monthly', price: 1, durationInDays: 30 },
  { _id: 'quarterly', name: 'Quarterly', price: 1, durationInDays: 90 },
  { _id: 'yearly', name: 'Yearly', price: 1, durationInDays: 365 },
];

// Prices are EXCLUDING GST. 18% is added at payment (the server does the real charge).
const GST_RATE = 0.18;
function totalWithGst(base) {
  const basePaise = Math.round(Number(base) * 100);
  return (basePaise + Math.round(basePaise * GST_RATE)) / 100;
}

export default function PredictorPaywall({ predictorName, oneTimeFee, formData, predictorEndpoint, onUnlocked }) {
  const [plans, setPlans] = useState(FALLBACK_PLANS);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [oneTimeProcessing, setOneTimeProcessing] = useState(false);
  const [devSkipping, setDevSkipping] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { student } = useAuth();

  // "KCET" -> "kcet", "PGCET" -> "pgcet": tells the server which exam's price to charge
  const examType = String(predictorName || '').toLowerCase() === 'pgcet' ? 'pgcet' : 'kcet';

  useEffect(() => {
    api.get('/subscription-plans').then((res) => {
      if (res.data.plans?.length) { setPlans(res.data.plans); setSelectedPlan(res.data.plans[0]._id); }
      else setSelectedPlan(FALLBACK_PLANS[0]._id);
    }).catch(() => setSelectedPlan(FALLBACK_PLANS[0]._id));
  }, []);

  const plan = plans.find((p) => p._id === selectedPlan) || plans[0];
  const fee = oneTimeFee ?? 99;

  // Re-run the predictor call now that access has been granted (either via
  // subscription or one-time payment), so results appear without a page reload
  // and without losing anything the student typed into the form.
  const unlockAndFetch = async (extra = {}) => {
    const res = await api.post(predictorEndpoint, { ...formData, ...extra });
    if (onUnlocked) onUnlocked(res.data);
  };

  const subscribe = async (e) => {
    e.preventDefault();
    setError(''); setProcessing(true);
    try {
      const order = await api.post('/subscriptions/purchase', { planId: selectedPlan });
      const { payment, razorpayOrderId, razorpayKeyId, amount, currency } = order.data;

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setError('Could not load payment gateway. Check your connection and try again.');
        setProcessing(false);
        return;
      }

      const options = {
        key: razorpayKeyId,
        amount,
        currency,
        name: 'MapMyCareer360',
        description: `${plan?.name || 'Subscription'}: ₹${payment.baseAmount} + 18% GST ₹${payment.gstAmount}`,
        order_id: razorpayOrderId,
        handler: async (response) => {
          try {
            const verify = await api.post('/payments/verify', {
              paymentId: payment._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              planId: selectedPlan,
            });
            if (verify.data.success) {
              setDone(true);
              await unlockAndFetch();
            } else {
              setError('Payment verification failed. Please contact support if money was deducted.');
            }
          } catch (err) {
            setError('Payment verification failed. Please contact support if money was deducted.');
          } finally {
            setProcessing(false);
          }
        },
        modal: { ondismiss: () => setProcessing(false) },
        prefill: { name: student?.fullName || formData?.name, email: student?.email || formData?.email, contact: student?.phone || formData?.phone },
        theme: { color: '#0174cc' },
      };

      openRazorpay(options, setError);
    } catch (err) {
      setError(err.response?.data?.message || 'Subscription failed. Please try again.');
      setProcessing(false);
    }
  };

  const payOneTime = async () => {
    setError(''); setOneTimeProcessing(true);
    try {
      // examType makes the server charge the price the admin set for THIS exam
      const payRes = await api.post('/predictors/pay', { examType });
      const { payment, razorpayOrderId, razorpayKeyId, amount, currency } = payRes.data;

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setError('Could not load payment gateway. Check your connection and try again.');
        setOneTimeProcessing(false);
        return;
      }

      const options = {
        key: razorpayKeyId,
        amount,
        currency,
        name: 'MapMyCareer360',
        description: `${predictorName} Predictor: ₹${payment.baseAmount} + 18% GST ₹${payment.gstAmount}`,
        order_id: razorpayOrderId,
        handler: async (response) => {
          try {
            const verify = await api.post('/payments/verify', {
              paymentId: payment._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            if (verify.data.success) {
              setDone(true);
              await unlockAndFetch({ paymentId: payment._id });
            } else {
              setError('Payment verification failed. Please contact support if money was deducted.');
            }
          } catch (err) {
            setError('Payment verification failed. Please contact support if money was deducted.');
          } finally {
            setOneTimeProcessing(false);
          }
        },
        modal: { ondismiss: () => setOneTimeProcessing(false) },
        prefill: { name: student?.fullName || formData?.name, email: student?.email || formData?.email, contact: student?.phone || formData?.phone },
        theme: { color: '#0174cc' },
      };

      openRazorpay(options, setError);
    } catch (err) {
      setError(err.response?.data?.message || 'Payment failed. Please try again.');
      setOneTimeProcessing(false);
    }
  };

  const skipPaymentDev = async () => {
    setError(''); setDevSkipping(true);
    try {
      setDone(true);
      await unlockAndFetch({ devSkipPayment: true });
    } catch (err) {
      setDone(false);
      setError(err.response?.data?.message || 'Dev skip failed - is ALLOW_DEV_SKIP_PAYMENT set on the server?');
    } finally {
      setDevSkipping(false);
    }
  };

  return (
    <div className="card mmc-paywall">
      <span className="mmc-paywall-icon">🔒</span>
      <h3>Unlock Your {predictorName} Results</h3>
      <p>Your rank and category are saved - subscribe for full access to KCET, PGCET, Career
        Assessment and your dashboard, or pay once just to see this result.</p>

      {done ? (
        <p className="mmc-success-msg">Unlocked! Loading your results...</p>
      ) : (
        <>
          {error && <p className="error-state">{error}</p>}

          <form onSubmit={subscribe} className="mmc-paywall-form">
            <div className="mmc-paywall-plans">
              {plans.map((p) => (
                <label key={p._id} className={`mmc-paywall-plan ${selectedPlan === p._id ? 'selected' : ''}`}>
                  <input type="radio" name="plan" checked={selectedPlan === p._id} onChange={() => setSelectedPlan(p._id)} />
                  <span className="mmc-paywall-plan-name">{p.name}</span>
                  <span className="mmc-paywall-plan-price">
                    {Number(p.mrp) > Number(p.price) && <s className="mmc-paywall-plan-mrp">₹{p.mrp}</s>}
                    ₹{p.price} <small>+ 18% GST</small>
                  </span>
                  <span className="mmc-paywall-plan-duration">{p.durationInDays} days</span>
                </label>
              ))}
            </div>
            <p>
              {plan?.name}: ₹{plan?.price || 1} + 18% GST (₹{(totalWithGst(plan?.price || 1) - (plan?.price || 1)).toFixed(2)})
              <strong style={{ display: 'block' }}>Total payable: ₹{totalWithGst(plan?.price || 1).toFixed(2)}</strong>
            </p>
            <button className="btn btn-primary" disabled={processing || oneTimeProcessing || !selectedPlan}>
              {processing ? 'Processing...' : `Pay ₹${totalWithGst(plan?.price || 1).toFixed(2)} & Unlock`}
            </button>
            <button type="button" className="mmc-paywall-later" onClick={() => navigate('/subscription')}>
              See full plan details first →
            </button>
          </form>

          <div className="mmc-paywall-divider">OR</div>

          <div className="mmc-paywall-onetime">
            <h4>Just want this one result?</h4>
            <p>Skip the subscription and pay a one-time fee to view this prediction only.</p>
            <p>
              ₹{fee} + 18% GST (₹{(totalWithGst(fee) - fee).toFixed(2)})
              <strong style={{ display: 'block' }}>Total payable: ₹{totalWithGst(fee).toFixed(2)}</strong>
            </p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={payOneTime}
              disabled={processing || oneTimeProcessing}
            >
              {oneTimeProcessing ? 'Processing...' : `Pay ₹${totalWithGst(fee).toFixed(2)} & View Results`}
            </button>
          </div>

          {ALLOW_DEV_SKIP_PAYMENT && (
            <button
              type="button"
              className="btn btn-outline mmc-paywall-dev-skip"
              onClick={skipPaymentDev}
              disabled={processing || oneTimeProcessing || devSkipping}
            >
              {devSkipping ? 'Skipping...' : '⚡ Skip Payment (Dev/Demo)'}
            </button>
          )}
        </>
      )}
    </div>
  );
}