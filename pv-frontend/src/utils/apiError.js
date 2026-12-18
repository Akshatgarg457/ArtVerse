const NETWORK_ERROR_MESSAGE = 'Unable to reach the server. Check your connection and try again.';
const FALLBACK_ERROR_MESSAGE = 'Something went wrong. Please try again.';

export function getApiErrorMessage(error) {
  if (!error?.response) {
    return error?.isAxiosError ? NETWORK_ERROR_MESSAGE : error?.message || NETWORK_ERROR_MESSAGE;
  }

  const data = error.response.data;
  if (data?.errors && typeof data.errors === 'object') {
    const details = Object.entries(data.errors)
      .map(([field, message]) => `${field}: ${message}`)
      .join(' · ');
    if (details) return details;
  }
  if (data && typeof data === 'object' && typeof data.message === 'string' && data.message.trim()) {
    return data.message;
  }

  return FALLBACK_ERROR_MESSAGE;
}

export function getApiFieldErrors(error, fields) {
  const data = error?.response?.data;
  const fieldData = data?.errors ?? data;
  if (!fieldData || typeof fieldData !== 'object') {
    return {};
  }

  return fields.reduce((errors, field) => {
    if (typeof fieldData[field] === 'string' && fieldData[field].trim()) {
      errors[field] = fieldData[field];
    }
    return errors;
  }, {});
}
