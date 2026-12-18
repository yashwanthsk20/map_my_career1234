export function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

// Opens checkout and reports the real reason when a payment fails
export function openRazorpay(options, onFail) {
  const rzp = new window.Razorpay(options);
  rzp.on('payment.failed', ({ error }) => {
    console.error('[Razorpay payment.failed]', error);
    onFail?.(`Payment failed: ${error?.description || error?.reason || 'please try again'}`);
  });
  rzp.open();
}