import advertiserApi from "../services/advertiserApi";
import {
  removeAdvertiserTokens,
} from "../utils/advertiserAuth";

const handleLogout = async () => {
  try {
    await advertiserApi.post(
      "/api/advertising/auth/logout"
    );
  } catch (error) {
    console.error(
      "Advertiser logout failed:",
      error
    );
  } finally {
    removeAdvertiserTokens();

    window.location.href =
      "/advertiser/login";
  }
};