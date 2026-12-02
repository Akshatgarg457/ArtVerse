const priceFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const countFormatter = new Intl.NumberFormat('en-IN');

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

export function formatDateTime(value) {
  if (!value) return '—';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return dateTimeFormatter.format(date);
}

export function formatPrice(value) {
  if (value === null || value === undefined || value === '') return '—';

  const amount = Number(value);
  if (Number.isNaN(amount)) return '—';

  return priceFormatter.format(amount);
}

export function formatCount(value) {
  if (value === null || value === undefined || value === '') return '—';

  const count = Number(value);
  if (Number.isNaN(count)) return '—';

  return countFormatter.format(count);
}
