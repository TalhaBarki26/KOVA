export function formatPKR(amount) {
  const num = Number(amount || 0);
  return `PKR ${num.toLocaleString('en-PK')}`;
}

export function formatDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString.includes('T') ? isoString : `${isoString}Z`);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
