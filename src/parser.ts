export interface CookieRecord {
  name: string;
  value: string;
  path: string;
  domain: string;
  expires: string | null;
  maxAge: number | null;
  secure: boolean;
  httpOnly: boolean;
  sameSite: string | null;
  partitioned: boolean;
  priority: string | null;
  raw: string;
}

function unquote(value: string): string {
  if (value.length >= 2 && value.charCodeAt(0) === 34 && value.charCodeAt(value.length - 1) === 34) {
    return value.slice(1, -1);
  }
  return value;
}

function normalizeExpiry(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString();
}

function parseMaxAge(value: string): number | null {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function parseSetCookie(rawLine: string): CookieRecord {
  const raw = rawLine.trim();
  if (!raw) throw new Error('empty header line');
  const header = raw.replace(/^set-cookie:\s*/i, '');
  const parts = header.split(';').map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) throw new Error('empty header line');
  const first = parts.shift() as string;
  const eq = first.indexOf('=');
  if (eq <= 0) throw new Error('expected name=value');
  const name = first.slice(0, eq).trim();
  if (!name) throw new Error('expected cookie name');
  const value = unquote(first.slice(eq + 1).trim());
  const record: CookieRecord = {
    name,
    value,
    path: '/',
    domain: '',
    expires: null,
    maxAge: null,
    secure: false,
    httpOnly: false,
    sameSite: null,
    partitioned: false,
    priority: null,
    raw: header,
  };

  for (const part of parts) {
    const attrEq = part.indexOf('=');
    const key = (attrEq === -1 ? part : part.slice(0, attrEq)).trim().toLowerCase();
    const attrValue = attrEq === -1 ? '' : part.slice(attrEq + 1).trim();
    switch (key) {
      case 'path':
        record.path = attrValue || '/';
        break;
      case 'domain':
        record.domain = attrValue;
        break;
      case 'expires':
        record.expires = normalizeExpiry(attrValue);
        break;
      case 'max-age':
        record.maxAge = parseMaxAge(attrValue);
        break;
      case 'secure':
        record.secure = true;
        break;
      case 'httponly':
        record.httpOnly = true;
        break;
      case 'samesite':
        record.sameSite = attrValue || null;
        break;
      case 'partitioned':
        record.partitioned = true;
        break;
      case 'priority':
        record.priority = attrValue || null;
        break;
      default:
        break;
    }
  }
  return record;
}

function truncate(value: string, max: number): string {
  return value.length <= max ? value : `${value.slice(0, max - 1)}~`;
}

function flagsFor(record: CookieRecord): string {
  const flags: string[] = [];
  if (record.secure) flags.push('secure');
  if (record.httpOnly) flags.push('httpOnly');
  if (record.sameSite) flags.push(`sameSite=${record.sameSite}`);
  if (record.partitioned) flags.push('partitioned');
  if (record.priority) flags.push(`priority=${record.priority}`);
  if (record.maxAge !== null) flags.push(`maxAge=${record.maxAge}`);
  return flags.join(', ');
}

export function formatTable(records: CookieRecord[]): string {
  if (records.length === 0) return 'No cookies found.';
  const headers = ['NAME', 'VALUE', 'PATH', 'EXPIRES', 'FLAGS'];
  const rows = records.map((record) => [
    record.name,
    truncate(record.value, 28),
    record.path || '-',
    record.expires ?? (record.maxAge !== null ? `max-age=${record.maxAge}` : '-'),
    flagsFor(record) || '-',
  ]);
  const widths = headers.map((header, index) => Math.max(header.length, ...rows.map((row) => row[index].length)));
  const line = (cells: string[]): string => cells.map((cell, index) => cell.padEnd(widths[index], ' ')).join('  ').trimEnd();
  return [line(headers), widths.map((width) => '-'.repeat(width)).join('  '), ...rows.map(line)].join('\n');
}

export function toJsonl(records: CookieRecord[]): string {
  return records.map((record) => JSON.stringify(record)).join('\n') + (records.length > 0 ? '\n' : '');
}

export function parseHeaderLines(lines: string[]): CookieRecord[] {
  const records: CookieRecord[] = [];
  lines.forEach((line, index) => {
    if (!line.trim()) return;
    try {
      records.push(parseSetCookie(line));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`line ${index + 1}: ${message}`);
    }
  });
  return records;
}
