// Preserve the original 10,000-row scoring cap using API-compatible pages.
export async function collectLeadPages(fetchPage, limit = 500, maxPages = 20) {
  const leads = new Map();
  for (let page = 1; page <= maxPages; page++) {
    const data = await fetchPage(page, limit);
    const rows = Array.isArray(data) ? data : data?.leads;
    if (!Array.isArray(rows)) throw new Error('Invalid lead page');
    for (const row of rows) {
      if (row?.id == null) throw new Error('Lead page is missing an ID');
      leads.set(row.id, row);
    }
    if (rows.length < limit || (!Array.isArray(data) && Number.isInteger(data.totalPages) && page >= data.totalPages)) break;
  }
  return [...leads.values()];
}
