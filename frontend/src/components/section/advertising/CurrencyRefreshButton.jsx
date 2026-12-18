import { RefreshCw } from "lucide-react";
import { useAdvertiser } from "../../../context/AdvertiserContext";

export default function CurrencyRefreshButton() {
  const {
    currencyLoading,
    currencyError,
    currencyLastUpdated,
    refreshCurrencyRates,
  } = useAdvertiser();
  
  const handleRefresh = async () => {
    await refreshCurrencyRates();
  };
  
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-white">
          Exchange rates
          </h3>
    
          <p className="mt-1 text-sm text-gray-400">
            Refresh rates used for currency conversions.
          </p>
    
          {currencyLastUpdated && (
            <p className="mt-2 text-xs text-gray-500">
              Last updated:{" "}
              {new Date(currencyLastUpdated).toLocaleString()}
            </p>
          )}
        </div>
    
        <button
          type="button"
          onClick={handleRefresh}
          disabled={currencyLoading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={currencyLoading ? "animate-spin" : ""}
          />
    
          {currencyLoading
            ? "Refreshing..."
            : "Refresh rates"}
        </button>
      </div>
    
      {currencyError && (
        <p
          role="alert"
          className="mt-3 text-sm text-red-400"
        >
          {currencyError}
        </p>
      )}
    </div>
  
  );
}