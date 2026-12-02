/**
 * User profile service.
 * GET  /users/me                   — current user's full profile
 * PATCH /users/me                  — update profile
 * GET  /users/{userId}/profile     — public profile
 */
import api from './api.js'

function mapProfile(dto) {
  return {
    id:          dto.id,
    email:       dto.email,
    name:        dto.displayName,
    role:        dto.role,
    status:      dto.status,
    avatarUrl:   dto.avatarUrl ?? null,
    description: dto.profileDescription ?? null,
    designCount: dto.designCount ?? 0,
    createdAt:   dto.createdAt,
  }
}

export const userService = {
  async getMe() {
    const { data } = await api.get('/users/me')
    return mapProfile(data.data)
  },

  async updateProfile({ displayName, avatarUrl, profileDescription }) {
    const { data } = await api.patch('/users/me', { displayName, avatarUrl, profileDescription })
    return mapProfile(data.data)
  },

  async getPublicProfile(userId) {
    const { data } = await api.get(`/users/${userId}/profile`)
    return data.data
  },
}
