const ADVERTISER_ACCESS_TOKEN_KEY =
  "advertiser_access_token";

const ADVERTISER_REFRESH_TOKEN_KEY =
  "advertiser_refresh_token";

export const setAdvertiserTokens = (
  accessToken,
  refreshToken
) => {
  if (accessToken) {
    localStorage.setItem(
      ADVERTISER_ACCESS_TOKEN_KEY,
      accessToken
    );
  }

  if (refreshToken) {
    localStorage.setItem(
      ADVERTISER_REFRESH_TOKEN_KEY,
      refreshToken
    );
  }
};

export const setAdvertiserToken = (token) => {
  if (!token) return;

  localStorage.setItem(
    ADVERTISER_ACCESS_TOKEN_KEY,
    token
  );
};

export const getAdvertiserToken = () => {
  return localStorage.getItem(
    ADVERTISER_ACCESS_TOKEN_KEY
  );
};

export const getAdvertiserRefreshToken = () => {
  return localStorage.getItem(
    ADVERTISER_REFRESH_TOKEN_KEY
  );
};

export const removeAdvertiserTokens = () => {
  localStorage.removeItem(
    ADVERTISER_ACCESS_TOKEN_KEY
  );

  localStorage.removeItem(
    ADVERTISER_REFRESH_TOKEN_KEY
  );

  // Remove the old key too.
  localStorage.removeItem(
    "advertiser_token"
  );
};

export const removeAdvertiserToken = () => {
  removeAdvertiserTokens();
};

export const isAdvertiserAuthenticated = () => {
  return !!getAdvertiserToken();
};

export const logoutAdvertiser = () => {
  removeAdvertiserTokens();

  window.location.href =
    "/advertiser/login";
};