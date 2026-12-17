export type OrderStatus =
  | 'received'
  | 'confirmed'
  | 'on_hold'
  | 'processing'
  | 'completed'
  | 'cancelled';

export type PaymentStatus =
  | 'pending'
  | 'cod_pending_approval'
  | 'cod_approved'
  | 'cod_collected'
  | 'authorized'
  | 'captured'
  | 'failed'
  | 'refund_pending'
  | 'partially_refunded'
  | 'refunded';

export type FulfilmentStatus =
  | 'unfulfilled'
  | 'awaiting_packing'
  | 'packing'
  | 'ready_for_dispatch'
  | 'dispatched'
  | 'delivered'
  | 'cancelled';

export type ShipmentStatus =
  | 'not_created'
  | 'shipment_created'
  | 'awb_assigned'
  | 'pickup_scheduled'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'delivery_failed'
  | 'ndr'
  | 'rto_initiated'
  | 'rto_completed'
  | 'cancelled';

export type ReturnStatus =
  | 'none'
  | 'return_requested'
  | 'return_approved'
  | 'return_in_transit'
  | 'return_received'
  | 'inspected'
  | 'closed'
  | 'rejected';

export interface OrderStateSnapshot {
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  fulfilmentStatus: FulfilmentStatus;
  shipmentStatus: ShipmentStatus;
  returnStatus: ReturnStatus;
}

export interface TransitionValidationResult {
  valid: boolean;
  reason?: string;
}

const VALID_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  received: ['confirmed', 'on_hold', 'cancelled'],
  on_hold: ['confirmed', 'processing', 'cancelled'],
  confirmed: ['processing', 'on_hold', 'cancelled'],
  processing: ['completed', 'on_hold', 'cancelled'],
  completed: [],
  cancelled: [],
};

const VALID_FULFILMENT_TRANSITIONS: Record<
  FulfilmentStatus,
  readonly FulfilmentStatus[]
> = {
  unfulfilled: ['awaiting_packing', 'packing', 'cancelled'],
  awaiting_packing: ['packing', 'ready_for_dispatch', 'cancelled'],
  packing: ['ready_for_dispatch', 'cancelled'],
  ready_for_dispatch: ['dispatched', 'cancelled'],
  dispatched: ['delivered'],
  delivered: [],
  cancelled: [],
};

const VALID_SHIPMENT_TRANSITIONS: Record<
  ShipmentStatus,
  readonly ShipmentStatus[]
> = {
  not_created: ['shipment_created', 'cancelled'],
  shipment_created: ['awb_assigned', 'cancelled'],
  awb_assigned: ['pickup_scheduled', 'in_transit', 'cancelled'],
  pickup_scheduled: ['in_transit', 'cancelled'],
  in_transit: ['out_for_delivery', 'delivery_failed', 'ndr', 'rto_initiated'],
  out_for_delivery: ['delivered', 'delivery_failed', 'ndr', 'rto_initiated'],
  delivery_failed: ['out_for_delivery', 'ndr', 'rto_initiated'],
  ndr: ['out_for_delivery', 'rto_initiated', 'delivered'],
  rto_initiated: ['rto_completed'],
  rto_completed: [],
  delivered: [],
  cancelled: [],
};

export function validateOrderTransition(
  current: OrderStateSnapshot,
  patch: Partial<OrderStateSnapshot>,
): TransitionValidationResult {
  if (patch.orderStatus && patch.orderStatus !== current.orderStatus) {
    const allowed = VALID_ORDER_TRANSITIONS[current.orderStatus] ?? [];
    if (!allowed.includes(patch.orderStatus)) {
      return {
        valid: false,
        reason: `Cannot transition order status from "${current.orderStatus}" to "${patch.orderStatus}".`,
      };
    }
    if (
      patch.orderStatus === 'completed' &&
      current.shipmentStatus !== 'delivered' &&
      patch.shipmentStatus !== 'delivered'
    ) {
      return {
        valid: false,
        reason: 'Cannot mark an order completed without verified delivery.',
      };
    }
  }

  if (
    patch.fulfilmentStatus &&
    patch.fulfilmentStatus !== current.fulfilmentStatus
  ) {
    const allowed = VALID_FULFILMENT_TRANSITIONS[current.fulfilmentStatus] ?? [];
    if (!allowed.includes(patch.fulfilmentStatus)) {
      return {
        valid: false,
        reason: `Cannot transition fulfilment status from "${current.fulfilmentStatus}" to "${patch.fulfilmentStatus}".`,
      };
    }
    if (
      patch.fulfilmentStatus === 'delivered' &&
      current.shipmentStatus !== 'delivered' &&
      patch.shipmentStatus !== 'delivered'
    ) {
      return {
        valid: false,
        reason: 'Fulfilment cannot be marked delivered before shipment delivery is verified.',
      };
    }
    const nextPayment = patch.paymentStatus ?? current.paymentStatus;
    if (
      (patch.fulfilmentStatus === 'packing' ||
        patch.fulfilmentStatus === 'ready_for_dispatch' ||
        patch.fulfilmentStatus === 'dispatched') &&
      nextPayment !== 'captured' &&
      nextPayment !== 'cod_approved' &&
      nextPayment !== 'cod_collected'
    ) {
      return {
        valid: false,
        reason: 'Order payment must be captured or COD-approved before packing or dispatch.',
      };
    }
  }

  if (patch.shipmentStatus && patch.shipmentStatus !== current.shipmentStatus) {
    const allowed = VALID_SHIPMENT_TRANSITIONS[current.shipmentStatus] ?? [];
    if (!allowed.includes(patch.shipmentStatus)) {
      return {
        valid: false,
        reason: `Cannot transition shipment status from "${current.shipmentStatus}" to "${patch.shipmentStatus}".`,
      };
    }
  }

  return { valid: true };
}
