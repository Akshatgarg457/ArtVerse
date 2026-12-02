import api from './api';

function unwrap(response) {
  return response.data?.data ?? response.data;
}

function mapProfile(profile = {}) {
  return {
    ...profile,
    name: profile.displayName ?? profile.name ?? '',
    profileImage: profile.avatarUrl ?? profile.profileImage ?? '',
    username: profile.username ?? '',
  };
}

export async function fetchProfile({ signal } = {}) {
  const { data } = await api.get('/users/me', { signal });
  return mapProfile(unwrap({ data }));
}

export async function updateProfile({ name, profileImage }) {
  const { data } = await api.patch('/users/me', {
    displayName: name,
    avatarUrl: profileImage,
  });
  return mapProfile(unwrap({ data }));
}

export async function changePassword({ currentPassword, newPassword }) {
  await api.post('/auth/change-password', { currentPassword, newPassword });
}
