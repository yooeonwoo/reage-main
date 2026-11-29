export const orderLabels = {
  awaiting_payment: '결제 대기', paid: '결제 완료', preparing: '배송 준비', shipped: '발송', delivered: '배송 완료', cancelled: '취소',
};
export type OrderStatus = keyof typeof orderLabels;

export const orderTransitions: Record<OrderStatus, OrderStatus[]> = {
  awaiting_payment: ['paid','cancelled'], paid: ['preparing'], preparing: ['shipped'], shipped: ['delivered'], delivered: [], cancelled: [],
};

export function isOrderStatus(value: string): value is OrderStatus {
  return Object.hasOwn(orderLabels, value);
}
