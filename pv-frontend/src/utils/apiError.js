const NETWORK_ERROR_MESSAGE = 'Unable to reach the server. Check your connection and try again.';
const FALLBACK_ERROR_MESSAGE = 'Something went wrong. Please try again.';

export function getApiErrorMessage(error) {
  if (!error?.response) {
    return error?.isAxiosError ? NETWORK_ERROR_MESSAGE : error?.message || NETWORK_ERROR_MESSAGE;
  }

  const data = error.response.data;
  if (data && typeof data === 'object' && typeof data.message === 'string' && data.message.trim()) {
    return data.message;
  }

  return FALLBACK_ERROR_MESSAGE;
}

export function getApiFieldErrors(error, fields) {
  const data = error?.response?.data;
  if (!data || typeof data !== 'object' || typeof data.message === 'string') {
    return {};
  }

  return fields.reduce((errors, field) => {
    if (typeof data[field] === 'string' && data[field].trim()) {
      errors[field] = data[field];
    }
    return errors;
  }, {});
}
