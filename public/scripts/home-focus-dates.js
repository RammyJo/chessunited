export function activeHomeFocus(today) {
  if (today >= '2027-01-01' && today <= '2027-01-31') {
    return ['la-union', 'center', 'school', 'coaching', ...(today <= '2027-01-15' ? ['january'] : [])];
  }
  if (today >= '2026-12-14' && today < '2027-01-01') return ['manila', 'school', 'coaching', 'january'];
  return ['school', 'coaching'];
}
