import type { ApiOrder } from '../../lib/api';

export function isCountedOrder(order: Pick<ApiOrder, 'status'>): boolean {
  return order.status !== 'cancelled';
}

export function isRecognizedRevenue(
  order: Pick<ApiOrder, 'status' | 'paymentStatus'>,
): boolean {
  return isCountedOrder(order) && order.paymentStatus === 'paid';
}

export type OrderFinancialBreakdown = {
  merchandise: number;
  delivery: number;
  customerPaid: number;
};

export function orderFinancialBreakdown(
  order: Pick<ApiOrder, 'total' | 'shippingCost'>,
): OrderFinancialBreakdown {
  const customerPaid = Math.max(0, Number(order.total) || 0);
  const delivery = Math.min(customerPaid, Math.max(0, Number(order.shippingCost) || 0));
  return {
    merchandise: Math.max(0, customerPaid - delivery),
    delivery,
    customerPaid,
  };
}

export function ordersOnLocalDay<T extends Pick<ApiOrder, 'createdAt'>>(
  orders: T[],
  day: Date,
): T[] {
  const key = day.toDateString();
  return orders.filter((order) => new Date(order.createdAt).toDateString() === key);
}
