interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;

  handler: (response: RazorpayResponse) => void;

  prefill?: {
    name?: string;
    email?: string;
  };

  theme?: {
    color: string;
  };

  modal?: {
    ondismiss: () => void;
  };
}

interface RazorpayInstance {
  open(): void;

  on(
    event: "payment.failed",
    callback: (response: {
      error: {
        description: string;
      };
    }) => void
  ): void;
}

interface Window {
  Razorpay: new (
    options: RazorpayOptions
  ) => RazorpayInstance;
}