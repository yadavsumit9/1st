import net from 'node:net';

export interface UrlValidationOptions {
  allowHttpLocal?: boolean;
  allowedHosts?: readonly string[];
}

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  reason?: string;
}

function isBlockedIpv4(ip: string): boolean {
  const octets = ip.split('.').map((part) => Number(part));
  if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = octets;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

function isBlockedIpv6(host: string): boolean {
  const clean = host.replace(/^\[|\]$/g, '').toLowerCase();
  if (clean === '::1' || clean === '::') return true;
  if (clean.startsWith('fc') || clean.startsWith('fd')) return true;
  if (clean.startsWith('fe80:')) return true;
  if (clean.startsWith('::ffff:')) {
    const mapped = clean.slice(7);
    if (net.isIP(mapped) === 4) return isBlockedIpv4(mapped);
  }
  return false;
}

export function validateExternalIntegrationUrl(
  rawUrl: string,
  options: UrlValidationOptions = {},
): UrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, reason: 'URL is required.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'URL is malformed.' };
  }

  const protocol = parsed.protocol.toLowerCase();
  if (protocol !== 'https:' && !(options.allowHttpLocal && protocol === 'http:')) {
    return { valid: false, reason: 'Only HTTPS URLs are permitted for external integrations.' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'Embedded URL credentials are not permitted.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    return { valid: false, reason: 'Loopback and internal hostnames are blocked.' };
  }

  const ipType = net.isIP(host.replace(/^\[|\]$/g, ''));
  if (ipType === 4 && isBlockedIpv4(host)) {
    return { valid: false, reason: 'Private, loopback, and link-local IPv4 addresses are blocked.' };
  }
  if (ipType === 6 && isBlockedIpv6(host)) {
    return { valid: false, reason: 'Private, loopback, and link-local IPv6 addresses are blocked.' };
  }

  if (options.allowedHosts && options.allowedHosts.length > 0) {
    const matched = options.allowedHosts.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`),
    );
    if (!matched) {
      return {
        valid: false,
        reason: `Host ${host} is not in the approved destination allowlist.`,
      };
    }
  }

  return {
    valid: true,
    normalizedUrl: parsed.toString().replace(/\/+$/, ''),
  };
}
