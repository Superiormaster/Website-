import {
createContext,
useCallback,
useContext,
useEffect,
useState,
} from "react";

import { jwtDecode } from "jwt-decode";

import advertiserApi from "../services/advertiserApi";

import {
getAdvertiserToken,
getAdvertiserRefreshToken,
removeAdvertiserTokens,
} from "../utils/advertiserAuth";

export const AdvertiserContext = createContext(null);

export function AdvertiserProvider({ children }) {
  const [advertiser, setAdvertiser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Currency state
  const [currencyRates, setCurrencyRates] = useState(null);
  const [currencyLoading, setCurrencyLoading] = useState(false);
  const [currencyError, setCurrencyError] = useState(null);
  const [currencyLastUpdated, setCurrencyLastUpdated] = useState(null);
  
  const refreshAdvertiser = useCallback(async () => {
    const accessToken = getAdvertiserToken();
    const refreshToken = getAdvertiserRefreshToken();
    
    if (!accessToken && !refreshToken) {
      setAdvertiser(null);
      setLoading(false);
      return null;
    }
    
    try {
      if (accessToken) {
        try {
          const decoded = jwtDecode(accessToken);
    
          if (decoded.account_type !== "advertiser") {
            removeAdvertiserTokens();
            setAdvertiser(null);
            setLoading(false);
            return null;
          }
        } catch (decodeError) {
          console.warn(
            "Advertiser access token could not be decoded.",
            decodeError
          );
        }
      }
    
      const response = await advertiserApi.get(
        "/api/advertising/auth/me"
      );
    
      const user = response.data?.user || null;
    
      setAdvertiser(user);
    
      return user;
    } catch (error) {
      console.error("Unable to load advertiser:", error);
    
      removeAdvertiserTokens();
      setAdvertiser(null);
    
      return null;
    } finally {
      setLoading(false);
    }
  
  }, []);
  
  // Fetch the latest currency rates available from the backend.
  const loadCurrencyRates = useCallback(async () => {
    setCurrencyLoading(true);
    setCurrencyError(null);
    
    try {
      const response = await advertiserApi.get(
        "/api/currency/rates"
      );
    
      const data = response.data;
    
      if (!data?.success) {
        throw new Error(
          data?.message || "Unable to load currency rates."
        );
      }
    
      setCurrencyRates(data);
      setCurrencyLastUpdated(
        data.updated_at ||
          data.last_updated ||
          data.updatedAt ||
          null
      );
    
      return data;
    } catch (error) {
      console.error("Unable to load currency rates:", error);
    
      setCurrencyError(
        error.response?.data?.message ||
          error.message ||
          "Unable to load currency rates."
      );
    
      // Keep previously loaded rates if the request fails.
      return null;
    } finally {
      setCurrencyLoading(false);
    }
  
  }, []);
  
  // Explicitly ask the backend to refresh rates, then reload them.
  const refreshCurrencyRates = useCallback(async () => {
    setCurrencyLoading(true);
    setCurrencyError(null);
    
    try {
      const response = await advertiserApi.post(
        "/api/currency/refresh"
      );
    
      const data = response.data;
    
      if (!data?.success) {
        throw new Error(
          data?.message ||
            "Some currency rates could not be refreshed."
        );
      }
    
      setCurrencyRates(data);
      setCurrencyLastUpdated(
        data.updated_at ||
          data.last_updated ||
          data.updatedAt ||
          null
      );
    
      return data;
    } catch (error) {
      console.error("Unable to refresh currency rates:", error);
    
      setCurrencyError(
        error.response?.data?.message ||
          error.message ||
          "Unable to refresh currency rates."
      );
    
      // Do not discard the previous rates on failure.
      return null;
    } finally {
      setCurrencyLoading(false);
    }
  
  }, []);
  
  useEffect(() => {
    refreshAdvertiser();
    loadCurrencyRates();
  }, [refreshAdvertiser, loadCurrencyRates]);
  
  return (
    <AdvertiserContext.Provider
      value={{
        advertiser,
        setAdvertiser,
    
        user: advertiser,
        setUser: setAdvertiser,
    
        loading,
        refreshAdvertiser,
    
        currencyRates,
        currencyLoading,
        currencyError,
        currencyLastUpdated,
    
        loadCurrencyRates,
        refreshCurrencyRates,
      }}
    >
      {children}
    </AdvertiserContext.Provider>
  
  );
}

export function useAdvertiser() {
  const context = useContext(AdvertiserContext);
  
  if (!context) {
    throw new Error(
      "useAdvertiser must be used inside an AdvertiserProvider"
    );
  }
  
  return context;
}