export type AdminModuleId =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'inventory'
  | 'combos'
  | 'customers'
  | 'payments'
  | 'refunds'
  | 'shipping'
  | 'returns'
  | 'whatsapp'
  | 'coupons'
  | 'content'
  | 'analytics'
  | 'integrations'
  | 'automations'
  | 'team'
  | 'settings'
  | 'audit-logs'
  | 'system-health';

export interface AdminProfile {
  id: string;
  loginId?: string | null;
  email: string;
  name: string;
  role: string;
  permissions: string[];
  mfaEnabled: boolean;
  mustChangePassword?: boolean;
}

// In-memory Bearer session token ONLY (never persisted to localStorage or sessionStorage).
// Server also sets an HttpOnly session cookie so page refreshes keep the authenticated session safely.
let adminTokenMemory: string | null = null;

const unauthorizedListeners = new Set<() => void>();

export function subscribeAdminUnauthorized(listener: () => void): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

export function setAdminSessionToken(token: string | null): void {
  adminTokenMemory = token;
}

export function getAdminSessionToken(): string | null {
  return adminTokenMemory;
}

export async function adminFetch<T = any>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
  } = {},
): Promise<T> {
  const token = options.token !== undefined ? options.token : adminTokenMemory;
  const headers: Record<string, string> = {
    'X-Requested-With': 'HappiMeAdmin',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let res: Response;
  try {
    res = await fetch(path, {
      method: options.method ?? (options.body !== undefined ? 'POST' : 'GET'),
      headers,
      credentials: 'same-origin',
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new Error(
      'Unable to reach the HappiMe authentication server. Check that the server is running and retry.',
    );
  }

  let data: Record<string, any> = {};
  try {
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = (await res.json()) || {};
    } else {
      const text = await res.text();
      if (text && text.trim().startsWith('{')) {
        data = JSON.parse(text);
      }
    }
  } catch {
    data = {};
  }

  if (!res.ok) {
    if (
      res.status === 401 &&
      !path.startsWith('/api/admin/auth/login') &&
      !path.startsWith('/api/admin/auth/status') &&
      !path.startsWith('/api/admin/auth/recovery-reset')
    ) {
      adminTokenMemory = null;
      for (const listener of unauthorizedListeners) {
        listener();
      }
    }
    const err = new Error(data.error || `Request failed (${res.status})`) as Error & {
      status?: number;
      code?: string;
      mustChangePassword?: boolean;
    };
    err.status = res.status;
    err.code = typeof data.code === 'string' ? data.code : undefined;
    err.mustChangePassword = Boolean(data.mustChangePassword);
    throw err;
  }
  return data as T;
}

export async function adminDownloadCsv(path: string, filename: string): Promise<void> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'HappiMeAdmin',
  };
  if (adminTokenMemory) {
    headers.Authorization = `Bearer ${adminTokenMemory}`;
  }
  const res = await fetch(path, { headers, credentials: 'same-origin' });
  if (!res.ok) {
    throw new Error('Unable to export CSV.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const inrWhole = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatInrPaise(paise: number | null | undefined): string {
  if (paise === null || paise === undefined || !Number.isFinite(paise)) return '—';
  return inrWhole.format(paise / 100);
}

export function formatDateTimeIst(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Kolkata',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function hasPerm(admin: AdminProfile | null, perm: string): boolean {
  if (!admin) return false;
  if (admin.role === 'super_admin') return true;
  return admin.permissions.includes(perm);
}
