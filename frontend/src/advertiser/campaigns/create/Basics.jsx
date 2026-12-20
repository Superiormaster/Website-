import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import advertiserApi from "../../../services/advertiserApi";

export default function Basics({
  campaign,
  request,
  onNext,
  mode = "advertiser",
}) {
  const isAdmin = mode === "admin";
  const [name, setName] = useState(
    campaign?.name || ""
  );
  
  const [description, setDescription] = useState(
    campaign?.description ||
    request?.message ||
    ""
  );
  
  const initialParams = new URLSearchParams(
    window.location.search
  );

  const selectedFormat = initialParams.get("format");
  
  const [format, setFormat] = useState(
    campaign?.format ||
      campaign?.ad_format ||
      selectedFormat ||
      ""
  );
  
  const [platformScope, setPlatformScope] = useState(
    campaign?.platform_scope ||
      campaign?.platform ||
      campaign?.targets?.[0]?.platform ||
      request?.platform_scope ||
      request?.platform ||
      (
        initialParams.get("platform") === "both"
          ? "both"
          : initialParams.get("platform") || ""
      )
  );
  
  const [formats, setFormats] = useState([]);
  const [formatsLoading, setFormatsLoading] = useState(false);
  
  const [destinationUrl, setDestinationUrl] = useState(
    campaign?.destination_url || ""
  );
  
  const [adNetwork, setAdNetwork] = useState(
    campaign?.ad_network || "custom_html"
  );
  
  const [codeType, setCodeType] = useState(
    campaign?.code_type || "html"
  );
  
  const [htmlCode, setHtmlCode] = useState(
    campaign?.html_code || ""
  );
  
  const isNetworkCampaign = adNetwork !== "custom_html";
  
  const [error, setError] = useState("");
  
  useEffect(() => {
    setName(campaign?.name || "");
  
    setDescription(
      campaign?.description ||
        request?.message ||
        ""
    );
  
    setDestinationUrl(
      campaign?.destination_url || ""
    );
  
    setFormat(
      campaign?.format ||
        campaign?.ad_format ||
        selectedFormat ||
        ""
    );
  
    setAdNetwork(
      campaign?.ad_network || "custom_html"
    );
  
    setCodeType(
      campaign?.code_type || "html"
    );
  
    setHtmlCode(
      campaign?.html_code || ""
    );

    setPlatformScope(
      campaign?.platform_scope ||
        campaign?.platform ||
        campaign?.targets?.[0]?.platform ||
        request?.platform_scope ||
        request?.platform ||
        (
          initialParams.get("platform") === "both"
            ? "both"
            : initialParams.get("platform") || ""
        )
    );
  
    setError("");
  
  }, [campaign, request]);
  
  useEffect(() => {
    let cancelled = false;
  
    async function loadFormats() {
      if (!platformScope) {
        setFormats([]);
        setFormat("");
        setFormatsLoading(false);
        return;
      }
  
      setFormatsLoading(true);
  
      try {
        const response = await advertiserApi.get(
          "/api/advertising/requests/catalog"
        );
  
        const data = response.data;
  
        if (!data?.success) {
          throw new Error(
            data?.error || "Unable to load advertising formats."
          );
        }
  
        const platforms = Array.isArray(data.platforms)
          ? data.platforms
          : [];
  
        let availableFormats = [];
  
        if (platformScope === "both") {
          availableFormats = Array.isArray(
            data.cross_platform_formats
          )
            ? data.cross_platform_formats
            : [];
        } else {
          const selectedPlatform = platforms.find(
            (item) => item.id === platformScope
          );
  
          availableFormats = Array.isArray(
            selectedPlatform?.formats
          )
            ? selectedPlatform.formats
            : [];
        }
  
        const normalizedFormats = availableFormats.map((item) => ({
          value: item.id,
          label: item.name,
          description: item.description || "",
          availablePlacements: item.available_placements || [],
          mediaTypes: item.media_types || [],
        }));
  
        if (!cancelled) {
          setFormats(normalizedFormats);
  
          setFormat((current) =>
            normalizedFormats.some(
              (item) => item.value === current
            )
              ? current
              : ""
          );
        }
      } catch (error) {
        console.error(
          "[Basics] Unable to load advertising formats:",
          error
        );
  
        if (!cancelled) {
          setFormats([]);
          setFormat("");
          setError(
            "Unable to load advertising formats. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setFormatsLoading(false);
        }
      }
    }
  
    loadFormats();
  
    return () => {
      cancelled = true;
    };
  }, [platformScope]);
  
  const handleSubmit = async () => {
    console.log("[Basics] Continue clicked.");
  
    setError("");
  
    if (!name.trim()) {
      setError("Campaign name is required.");
      return;
    }
  
    if (!description.trim()) {
      setError("Campaign description is required.");
      return;
    }

    if (!format) {
      setError("Please select an advertising format.");
      return;
    }
  
    const trimmedUrl = destinationUrl.trim();
    let normalizedUrl = "";
    
    if (!isAdmin || trimmedUrl) {
      if (!trimmedUrl) {
        setError("Destination URL is required.");
        return;
      }
    
      normalizedUrl = /^https?:\/\//i.test(trimmedUrl)
        ? trimmedUrl
        : `https://${trimmedUrl}`;
    
      let parsedUrl;
    
      try {
        parsedUrl = new URL(normalizedUrl);
      } catch {
        setError("Enter a valid destination URL.");
        return;
      }
    
      if (
        parsedUrl.protocol !== "https:" ||
        !parsedUrl.hostname.includes(".") ||
        parsedUrl.username ||
        parsedUrl.password
      ) {
        setError("Enter a valid HTTPS website URL.");
        return;
      }
    }
    
    const values = {
      name: name.trim(),
      description: description.trim(),
      destination_url: normalizedUrl,
      platform_scope: platformScope,
      format,
    };
    
    if (isAdmin) {
      values.ad_network = adNetwork;
      values.code_type = codeType;
      values.html_code = htmlCode;
    }
  
    console.log("[Basics] Validation passed:", values);
    console.log("[Basics] Calling onNext...");
  
    try {
      await onNext(values);
      console.log("[Basics] onNext completed.");
    } catch (error) {
      console.error("[Basics] onNext failed:", error);
      setError(
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        error?.message ||
        "Unable to save the campaign."
      );
    }
  };

  return (
    <div>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
            Step 1
          </p>
  
          <h2 className="mt-2 text-2xl font-black">
            Tell us about your campaign
          </h2>
    
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
            Give your campaign a clear name, describe what
            you want to promote, and choose where visitors
            should go when they click your advertisement.
          </p>
    
          <div className="mt-8">
            <label
              htmlFor="campaign-name"
              className="text-sm font-bold text-gray-300"
            >
              Campaign Name
            </label>
    
            <input
              id="campaign-name"
              type="text"
              value={name}
              onChange={(event) =>
                setName(event.target.value)
              }
              placeholder="e.g. Superior News Launch"
              maxLength={200}
              required
              className="mt-2 w-full rounded-xl border border-white/10 bg-gray-900 px-4 py-3 text-sm text-white outline-none placeholder:text-gray-700 focus:border-indigo-500"
            />
          </div>
  
          <div className="mt-6">
            <label
              htmlFor="campaign-description"
              className="text-sm font-bold text-gray-300"
            >
              Campaign Description
            </label>
    
            <textarea
              id="campaign-description"
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              rows={7}
              maxLength={5000}
              required
              placeholder="What are you promoting and what would you like this campaign to achieve?"
              className="mt-2 w-full rounded-xl border border-white/10 bg-gray-900 px-4 py-3 text-sm leading-6 text-white outline-none placeholder:text-gray-700 focus:border-indigo-500"
            />
    
            <p className="mt-2 text-xs text-gray-600">
              {description.length}/5000
            </p>
          </div>
    
          <div className="space-y-2">
            <label className="block text-sm font-medium">
              Advertising Platform
            </label>
          
            <select
              value={platformScope}
              onChange={(event) => {
                setPlatformScope(event.target.value);
                setFormat("");
                setError("");
              }}
              className="mt-2 w-full rounded-xl border border-white/10 bg-gray-900 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500"
            >
              <option value="">Select a platform</option>
              <option value="superior-news">Superior News</option>
              <option value="tribe">Tribe</option>
              <option value="both">Both platforms</option>
            </select>
          </div>
    
          <div className="mt-6">
            <label
              htmlFor="campaign-format"
              className="text-sm font-bold text-gray-300"
            >
              Advertising Format
            </label>
          
            <select
              id="campaign-format"
              value={format}
              onChange={(event) => setFormat(event.target.value)}
              required
              disabled={formatsLoading || formats.length === 0}
              className="mt-2 w-full rounded-xl border border-white/10 bg-gray-900 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="">
                {formatsLoading
                  ? "Loading formats..."
                  : formats.length
                    ? "Select an advertising format"
                    : "No formats available"}
              </option>
            
              {formats.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          
            {format && (
              <p className="mt-2 text-xs leading-5 text-gray-500">
                {formats.find((item) => item.value === format)?.description || ""}
              </p>
            )}
          
            <p className="mt-2 text-xs leading-5 text-gray-500">
              Choose the type of campaign you want to run. Compatible
              advertising placements will be selected in the next step.
            </p>
          </div>
    
          <div className="mt-6">
            <label
              htmlFor="destination-url"
              className="text-sm font-bold text-gray-300"
            >
              Destination URL
            </label>
        
            <input
              id="destination-url"
              name="destination_url"
              type="url"
              value={destinationUrl}
              onChange={(event) =>
                setDestinationUrl(event.target.value)
              }
              placeholder="https://example.com/product"
              maxLength={2048}
              required
              className="mt-2 w-full rounded-xl border border-white/10 bg-gray-900 px-4 py-3 text-sm text-white outline-none placeholder:text-gray-700 focus:border-indigo-500"
            />
        
            <p className="mt-2 text-xs leading-5 text-gray-500">
              Visitors will be redirected to this page after
              clicking your advertisement. Use a complete
              HTTPS URL.
            </p>
          </div>
  
          {/* HTML / Ad Network Code */}

          {isAdmin && (
            <div className="mt-8 rounded-2xl border border-indigo-400/20 bg-indigo-500/[0.04] p-5 sm:p-6">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
                Advanced Advertising
              </p>
            
              <h3 className="mt-2 text-xl font-black">
                HTML & Ad Network Code
              </h3>
            
              <p className="mt-2 text-sm leading-6 text-gray-500">
                Configure an HTML creative or advertising network
                integration. Submitted code must be reviewed before
                it can run on Superior News or Tribe.
              </p>
            
              <div className="mt-6">
                <label
                  htmlFor="ad-network"
                  className="text-sm font-bold text-gray-300"
                >
                  Advertising Network
                </label>
            
                <select
                  id="ad-network"
                  value={adNetwork}
                  onChange={(event) => {
                    const selectedNetwork = event.target.value;
                  
                    setAdNetwork(selectedNetwork);
                  
                    if (selectedNetwork !== "custom_html") {
                      setDestinationUrl("");
                    }
                  
                    setError("");
                  }}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-gray-900 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500"
                >
                  <option value="custom_html">Custom HTML</option>
                  <option value="google_adsense">Google AdSense</option>
                  <option value="monetag">Monetag</option>
                  <option value="adsterra">Adsterra</option>
                  <option value="other">Other Network</option>
                </select>
              </div>
            
              <div className="mt-5">
                <label
                  htmlFor="code-type"
                  className="text-sm font-bold text-gray-300"
                >
                  Code Type
                </label>
            
                <select
                  id="code-type"
                  value={codeType}
                  onChange={(event) =>
                    setCodeType(event.target.value)
                  }
                  className="mt-2 w-full rounded-xl border border-white/10 bg-gray-900 px-4 py-3 text-sm text-white outline-none focus:border-indigo-500"
                >
                  <option value="html">HTML Creative</option>
                  <option value="script">JavaScript Snippet</option>
                  <option value="external_script">External Script</option>
                </select>
              </div>
            
              <div className="mt-5">
                <label
                  htmlFor="html-code"
                  className="text-sm font-bold text-gray-300"
                >
                  HTML / Script Code
                </label>
            
                <textarea
                  id="html-code"
                  value={htmlCode}
                  onChange={(event) =>
                    setHtmlCode(event.target.value)
                  }
                  rows={12}
                  maxLength={50000}
                  spellCheck={false}
                  placeholder={
                    "Paste your approved HTML or advertising network snippet here..."
                  }
                  className="mt-2 w-full rounded-xl border border-white/10 bg-[#080b12] px-4 py-3 font-mono text-xs leading-6 text-emerald-300 outline-none placeholder:text-gray-700 focus:border-indigo-500"
                />
            
                <p className="mt-2 text-xs text-gray-500">
                  {htmlCode.length.toLocaleString()}/50,000 characters
                </p>
              </div>
            
              <div className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
                <p className="text-sm font-bold text-amber-300">
                  Security and approval
                </p>
            
                <p className="mt-2 text-xs leading-5 text-gray-400">
                  Submitted scripts will not execute in this form.
                  They must pass server-side validation and administrative
                  review before being displayed to visitors.
                </p>
              </div>
            </div>
          )}
  
          {error && (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
            >
              {error}
            </div>
          )}
    
          <div className="mt-8 flex justify-end">
            <button
              type="submit"
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-bold text-white hover:bg-indigo-500"
            >
              Continue
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
  
        <aside className="h-fit rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-400">
            Campaign
          </p>
    
          <h3 className="mt-3 text-xl font-black">
            {name || "Untitled Campaign"}
          </h3>
    
          <p className="mt-3 text-sm leading-6 text-gray-500">
            {description ||
              "Your campaign description will appear here."}
          </p>
  
          <div className="mt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Advertising Format
            </p>
          
            <p className="mt-2 text-sm font-semibold text-white">
              {formats.find((item) => item.value === format)?.label ||
                "Your campaign format will appear here."}
            </p>
          
            {formats.find((item) => item.value === format)?.description && (
              <p className="mt-2 text-sm leading-6 text-gray-500">
                {formats.find((item) => item.value === format).description}
              </p>
            )}
          </div>
    
          {!isNetworkCampaign ? (
            <div className="mt-5 border-t border-white/10 pt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Destination
              </p>
          
              <p className="mt-2 break-all text-sm text-indigo-400">
                {destinationUrl ||
                  "Your destination URL will appear here."}
              </p>
            </div>
          ) : (
            <div className="mt-5 border-t border-white/10 pt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Advertising Network
              </p>
          
              <p className="mt-2 text-sm font-semibold text-indigo-400">
                {{
                  google_adsense: "Google AdSense",
                  monetag: "Monetag",
                  adsterra: "Adsterra",
                  other: "Other Network",
                }[adNetwork] || "Advertising Network"}
              </p>
          
              <p className="mt-2 text-xs text-gray-500">
                Network integration selected. Your submitted code
                will require administrative approval.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}