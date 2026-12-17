export type AdminRole =
  | 'super_admin'
  | 'operations_manager'
  | 'customer_support'
  | 'finance_manager'
  | 'packing_fulfilment'
  | 'view_only';

export type AdminPermission =
  | 'dashboard:read'
  | 'orders:read'
  | 'orders:write'
  | 'orders:cancel'
  | 'products:read'
  | 'products:write'
  | 'inventory:read'
  | 'inventory:write'
  | 'combos:read'
  | 'combos:write'
  | 'customers:read'
  | 'customers:write'
  | 'payments:read'
  | 'payments:write'
  | 'refunds:read'
  | 'refunds:write'
  | 'shipping:read'
  | 'shipping:write'
  | 'returns:read'
  | 'returns:write'
  | 'whatsapp:read'
  | 'whatsapp:write'
  | 'coupons:read'
  | 'coupons:write'
  | 'content:read'
  | 'content:write'
  | 'analytics:read'
  | 'integrations:read'
  | 'integrations:write'
  | 'automations:read'
  | 'automations:write'
  | 'team:read'
  | 'team:write'
  | 'settings:read'
  | 'settings:write'
  | 'audit:read'
  | 'system:read'
  | 'system:backup';

export const ALL_PERMISSIONS: readonly AdminPermission[] = [
  'dashboard:read',
  'orders:read',
  'orders:write',
  'orders:cancel',
  'products:read',
  'products:write',
  'inventory:read',
  'inventory:write',
  'combos:read',
  'combos:write',
  'customers:read',
  'customers:write',
  'payments:read',
  'payments:write',
  'refunds:read',
  'refunds:write',
  'shipping:read',
  'shipping:write',
  'returns:read',
  'returns:write',
  'whatsapp:read',
  'whatsapp:write',
  'coupons:read',
  'coupons:write',
  'content:read',
  'content:write',
  'analytics:read',
  'integrations:read',
  'integrations:write',
  'automations:read',
  'automations:write',
  'team:read',
  'team:write',
  'settings:read',
  'settings:write',
  'audit:read',
  'system:read',
  'system:backup',
] as const;

export const ROLE_LABELS: Record<AdminRole, { label: string; description: string }> = {
  super_admin: {
    label: 'Super Admin',
    description:
      'Complete administrative control over commerce operations, integrations, pricing, refunds, staff permissions, security, and business settings.',
  },
  operations_manager: {
    label: 'Operations Manager',
    description:
      'Manages orders, inventory, packing, shipping, returns, and routine fulfilment workflows.',
  },
  customer_support: {
    label: 'Customer Support',
    description:
      'Manages customer inquiries, shared WhatsApp conversations, customer notes, and permitted order assistance.',
  },
  finance_manager: {
    label: 'Finance Manager',
    description:
      'Accesses payment ledgers, refunds, COD reconciliation, financial reports, and settlement exports.',
  },
  packing_fulfilment: {
    label: 'Packing & Fulfilment Staff',
    description:
      'Accesses only orders, packing slips, labels, and fulfilment queues required to pack and dispatch shipments.',
  },
  view_only: {
    label: 'View-Only Staff',
    description:
      'Read-only access to approved dashboards and reports without data modification permissions.',
  },
};

export const ROLE_DEFAULT_PERMISSIONS: Record<AdminRole, readonly AdminPermission[]> = {
  super_admin: ALL_PERMISSIONS,
  operations_manager: [
    'dashboard:read',
    'orders:read',
    'orders:write',
    'orders:cancel',
    'products:read',
    'inventory:read',
    'inventory:write',
    'combos:read',
    'customers:read',
    'shipping:read',
    'shipping:write',
    'returns:read',
    'returns:write',
    'analytics:read',
    'system:read',
  ],
  customer_support: [
    'dashboard:read',
    'orders:read',
    'orders:write',
    'customers:read',
    'customers:write',
    'returns:read',
    'returns:write',
    'shipping:read',
    'whatsapp:read',
    'whatsapp:write',
  ],
  finance_manager: [
    'dashboard:read',
    'orders:read',
    'payments:read',
    'payments:write',
    'refunds:read',
    'refunds:write',
    'coupons:read',
    'analytics:read',
    'audit:read',
  ],
  packing_fulfilment: [
    'dashboard:read',
    'orders:read',
    'orders:write',
    'inventory:read',
    'shipping:read',
    'shipping:write',
  ],
  view_only: [
    'dashboard:read',
    'orders:read',
    'products:read',
    'inventory:read',
    'combos:read',
    'analytics:read',
  ],
};

export function isValidAdminRole(value: unknown): value is AdminRole {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(ROLE_DEFAULT_PERMISSIONS, value)
  );
}

export function resolveEffectivePermissions(
  role: AdminRole,
  customPermissions?: readonly string[] | null,
): AdminPermission[] {
  if (role === 'super_admin') {
    return [...ALL_PERMISSIONS];
  }
  if (Array.isArray(customPermissions) && customPermissions.length > 0) {
    const validSet = new Set<string>(ALL_PERMISSIONS);
    return customPermissions.filter((p): p is AdminPermission => validSet.has(p));
  }
  return [...ROLE_DEFAULT_PERMISSIONS[role]];
}

export function hasAdminPermission(
  role: AdminRole,
  customPermissions: readonly string[] | null | undefined,
  required: AdminPermission,
): boolean {
  if (role === 'super_admin') return true;
  const effective = resolveEffectivePermissions(role, customPermissions);
  return effective.includes(required);
}
