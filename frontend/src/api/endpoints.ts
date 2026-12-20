/** All backend API paths in one place: callers reference these
 *  instead of scattering path strings across api modules. */

export const endpoints = {
  locations: "/api/v1/locations",
  locationSituations: (locationId: string) =>
    `/api/v1/locations/${encodeURIComponent(locationId)}/situations`,
  situation: (id: string) =>
    `/api/v1/situations/${encodeURIComponent(id)}`,
  authMe: "/api/v1/auth/me",
  authLogout: "/api/v1/auth/logout",
  authGoogle: "/api/v1/auth/google",
};
