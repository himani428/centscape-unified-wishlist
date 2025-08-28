import dns from 'dns/promises';
import ipaddr from 'ipaddr.js';

function isPrivate(ip: string) {
  try {
    const parsed = ipaddr.parse(ip);

    if (parsed.kind() === 'ipv6') {
      return parsed.range() === 'loopback' || parsed.range() === 'uniqueLocal' || parsed.range() === 'linkLocal';
    }

    if (parsed.kind() === 'ipv4') {
      return (
        parsed.range() === 'private' ||
        parsed.range() === 'loopback' ||
        parsed.range() === 'linkLocal'
      );
    }
  } catch {
    return false;
  }
  return false;
}

export async function ensurePublicHostname(hostname: string) {
  const addrs = await dns.lookup(hostname, { all: true }).catch(() => {
    throw { status: 400, message: 'Hostname could not be resolved' };
  });

  for (const a of addrs) {
    if (isPrivate(a.address)) {
      throw { status: 400, message: 'URL resolves to a private or loopback IP (blocked)' };
    }
  }

  return true;
}
