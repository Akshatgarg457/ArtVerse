import api from './api';

function unwrap(response) {
  return response.data?.data ?? response.data;
}

function mapUser(user = {}) {
  return {
    id: user.id,
    name: user.displayName ?? user.name ?? '',
    username: user.username ?? '',
    email: user.email ?? '',
    role: user.role ?? 'CUSTOMER',
    profileImage: user.avatarUrl ?? user.profileImage ?? null,
    status: user.status,
  };
}

function mapAuth(response) {
  const auth = unwrap(response);
  if (!auth?.accessToken || !auth.user) {
    throw new Error('The server returned an invalid sign-in response.');
  }
  return {
    token: auth.accessToken,
    ...mapUser(auth.user),
  };
}

export async function loginRequest({ emailOrUsername, password }) {
  const { data } = await api.post('/auth/login', {
    identifier: emailOrUsername,
    password,
  });
  return mapAuth({ data });
}

export async function registerRequest({
  name,
  username,
  email,
  password,
  confirmPassword,
  securityQuestion,
  securityAnswer,
}) {
  const { data } = await api.post('/auth/register', {
    displayName: name,
    username,
    email,
    password,
    confirmPassword,
    securityQuestion,
    securityAnswer,
  });
  return mapAuth({ data });
}

export async function fetchSecurityQuestion(identifier) {
  const { data } = await api.get('/auth/security-question', { params: { identifier } });
  return unwrap({ data })?.question ?? '';
}

export async function resetPassword({ identifier, answer, newPassword, confirmPassword }) {
  await api.post('/auth/reset-password', {
    identifier,
    answer,
    newPassword,
    confirmPassword,
  });
}

export async function updateSecurityQuestion({ currentPassword, question, answer }) {
  await api.put('/auth/security-question', { currentPassword, question, answer });
}

export async function fetchCurrentUser() {
  const { data } = await api.get('/users/me');
  return mapUser(unwrap({ data }));
}

export async function changePassword({ currentPassword, newPassword }) {
  const { data } = await api.post('/auth/change-password', { currentPassword, newPassword });
  return data;
}
