const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateAndMapLead(lead) {
  if (!lead || typeof lead !== 'object' || Array.isArray(lead) || typeof lead.name !== 'string' || !lead.name.trim() || typeof lead.email !== 'string' || !lead.email.trim()) {
    return { valid: false, reason: 'Missing or invalid name or email' };
  }
  if (!EMAIL_RE.test(lead.email.trim())) {
    return { valid: false, reason: 'Invalid email format' };
  }
  return {
    valid: true,
    data: {
      name: lead.name.trim(),
      email: lead.email.trim(),
      company: lead.company ? String(lead.company) : null,
      title: lead.title ? String(lead.title) : null,
      status: 'new',
      source: lead.source ? String(lead.source) : 'csv_import',
      custom_fields: lead.custom_fields ? JSON.stringify(lead.custom_fields) : null
    }
  };
}

export function parseLeadPagination(page, limit) {
  if (![page, limit].every(value => typeof value === 'string' || typeof value === 'number')) return null;
  const pageNum = Number(page);
  const limitNum = Number(limit);
  const offset = (pageNum - 1) * limitNum;
  if (!Number.isSafeInteger(pageNum) || pageNum < 1 || !Number.isSafeInteger(limitNum) || limitNum < 1 || limitNum > 1000 || !Number.isSafeInteger(offset + limitNum - 1)) return null;
  return { pageNum, limitNum, offset };
}
