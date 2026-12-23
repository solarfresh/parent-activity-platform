/** Frontend-used backend API paths in one place: callers
 *  reference these instead of scattering path strings. */

export const endpoints = {
  config: "/api/v1/config",
  vocabulary: "/api/v1/vocabulary",
  locations: "/api/v1/locations",
  locationSituations: (locationId: string) =>
    `/api/v1/locations/${encodeURIComponent(locationId)}/situations`,
  situation: (id: string) =>
    `/api/v1/situations/${encodeURIComponent(id)}`,
  authGoogle: "/api/v1/auth/google",
  authMe: "/api/v1/auth/me",
  authLogout: "/api/v1/auth/logout",
  adminGroups: "/api/v1/admin/groups",
};
