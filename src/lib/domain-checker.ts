import { DomainResult } from "./store";

const RDAP_SERVERS: Record<string, string> = {
  ".com": "https://rdap.verisign.com/com/v1/domain/",
  ".net": "https://rdap.verisign.com/net/v1/domain/",
  ".io": "https://rdap.nic.io/domain/",
  ".tech": "https://rdap.centralnic.com/tech/domain/",
  ".ai": "https://rdap.nic.ai/domain/",
  ".it": "https://rdap.nic.it/domain/",
};

export function generateDomainHacks(name: string): { domain: string; tld: string }[] {
  const lower = name.toLowerCase();
  const hacks: { domain: string; tld: string }[] = [];
  
  const hackTlds: Record<string, string> = {
    "ai": ".ai",
    "io": ".io",
    "it": ".it",
    "tech": ".tech",
    "com": ".com",
    "is": ".is",
    "ly": ".ly",
    "er": ".er",
    "es": ".es",
    "al": ".al",
    "at": ".at",
    "be": ".be",
    "ch": ".ch",
    "de": ".de",
    "do": ".do",
    "in": ".in",
    "me": ".me",
    "to": ".to",
    "us": ".us",
  };

  for (const [suffix, tld] of Object.entries(hackTlds)) {
    if (lower.endsWith(suffix) && lower.length > suffix.length) {
      const prefix = lower.slice(0, lower.length - suffix.length);
      if (prefix.length >= 1) {
        const domain = `${prefix}${tld}`;
        hacks.push({ domain, tld });
      }
    }

    // Also check for mid-word matches for more creative hacks
    const idx = lower.indexOf(suffix);
    if (idx > 0 && idx < lower.length - suffix.length) {
      const before = lower.slice(0, idx);
      const after = lower.slice(idx + suffix.length);
      if (before.length >= 1 && after.length >= 1 && after.length <= 4) {
        // e.g., "notation" -> "not.at/ion" or similar
        // We'll create: before.tld with path hint
        const domain = `${before}${tld}`;
        // Only add if it looks clean
        if (before.length >= 2 && !hacks.some(h => h.domain === domain)) {
          hacks.push({ domain, tld });
        }
      }
    }
  }

  return hacks;
}

export async function checkDomainRDAP(domain: string): Promise<DomainResult> {
  const tld = "." + domain.split(".").slice(1).join(".");
  const rdapServer = RDAP_SERVERS[tld];
  const name = domain.split(".")[0];

  if (rdapServer) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      
      const resp = await fetch(`${rdapServer}${domain}`, {
        signal: controller.signal,
        headers: { Accept: "application/rdap+json" },
      });
      
      clearTimeout(timeout);

      if (resp.status === 404 || resp.status === 400) {
        return { name, domain, available: true, reason: "rdap_not_found" };
      }
      
      if (resp.ok) {
        return { name, domain, available: false, reason: "rdap_registered" };
      }

      // Some RDAP servers return other codes for not found
      if (resp.status === 204 || resp.status === 410) {
        return { name, domain, available: true, reason: `rdap_status_${resp.status}` };
      }

      return { name, domain, available: null, reason: `rdap_status_${resp.status}` };
    } catch (err: unknown) {
      const errorName = err instanceof Error ? err.name : "Unknown";
      if (errorName === "AbortError") {
        return { name, domain, available: null, reason: "rdap_timeout" };
      }
      return { name, domain, available: null, reason: `rdap_error_${errorName}` };
    }
  }

  // Fallback: DNS check - if no A/AAAA records, likely available
  return await checkDomainDNS(domain);
}

async function checkDomainDNS(domain: string): Promise<DomainResult> {
  const name = domain.split(".")[0];
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    
    const resp = await fetch(
      `https://dns.google/resolve?name=${domain}&type=A`,
      { signal: controller.signal }
    );
    
    clearTimeout(timeout);
    
    if (!resp.ok) {
      return { name, domain, available: null, reason: "dns_error" };
    }
    
    const data = await resp.json();
    
    // Status 3 = NXDOMAIN (domain doesn't exist in DNS)
    if (data.Status === 3) {
      return { name, domain, available: true, reason: "dns_nxdomain" };
    }
    
    // Status 0 = NOERROR with answers means it's registered
    if (data.Status === 0 && data.Answer && data.Answer.length > 0) {
      return { name, domain, available: false, reason: "dns_has_records" };
    }

    // NOERROR but no answers - could be registered but no records
    if (data.Status === 0) {
      return { name, domain, available: null, reason: "dns_noerror_no_records" };
    }

    return { name, domain, available: null, reason: `dns_status_${data.Status}` };
  } catch {
    return { name, domain, available: null, reason: "dns_fetch_error" };
  }
}

export async function checkDomainsInBatches(
  domains: { name: string; domain: string; isDomainHack?: boolean }[],
  concurrency: number = 10,
  onProgress?: (checked: number, total: number) => void
): Promise<DomainResult[]> {
  const results: DomainResult[] = [];
  const total = domains.length;
  let checked = 0;

  // Process in batches
  for (let i = 0; i < domains.length; i += concurrency) {
    const batch = domains.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map(async (d) => {
        const result = await checkDomainRDAP(d.domain);
        result.name = d.name;
        result.isDomainHack = d.isDomainHack;
        return result;
      })
    );
    results.push(...batchResults);
    checked += batch.length;
    onProgress?.(checked, total);
  }

  return results;
}
