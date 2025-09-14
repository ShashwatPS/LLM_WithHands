export interface PaymentRecord {
  id: number;
  user_id: string;
  stripe_payment_intent_id: string;
  amount_paise: number;
  stripe_customer_di: string;
  currency: string;
  credits_purchased: number;
  payment_method: string;
  status: string;
  description: string;
  completed_at: string;
}
