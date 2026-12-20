// src/components/section/advertising/CompanySetup.jsx

import { useEffect, useState } from "react";
import { useAdvertiser } from "../../../context/AdvertiserContext";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Loader2,
  Phone,
  User,
  WalletCards,
  ImagePlus,
  ExternalLink,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import useCompanyProfileImage from "../../../hooks/useCompanyProfileImage";

import advertiserApi from "../../../services/advertiserApi";

const CURRENCIES = [
  {
    code: "NGN",
    name: "Nigerian Naira",
    symbol: "₦",
    flag: "🇳🇬",
  },
  {
    code: "USD",
    name: "US Dollar",
    symbol: "$",
    flag: "🇺🇸",
  },
  {
    code: "EUR",
    name: "Euro",
    symbol: "€",
    flag: "🇪🇺",
  },
  {
    code: "GBP",
    name: "British Pound",
    symbol: "£",
    flag: "🇬🇧",
  },
];

function normalizeProfileUrl(value) {
  const url = value.trim();

  if (!url) {
    return "";
  }

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  return `https://${url}`;
}

export default function CompanySetup() {
  const navigate = useNavigate();
  const { setAdvertiser } = useAdvertiser();

  const [form, setForm] = useState({
    company_name: "",
    contact_name: "",
    phone: "",
    currency: "NGN",
    profile_url: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  
  const {
    imageUrl,
    previewUrl,
    progress,
    uploading,
    error: imageError,
    uploadImage,
    removeImage,
    setImageUrl,
  } = useCompanyProfileImage();

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await advertiserApi.get(
          "/api/advertising/auth/me"
        );

        const user = response.data?.user;

        if (user) {
          setForm({
            company_name: user.company_name || "",
            contact_name: user.contact_name || "",
            phone: user.phone || "",
            currency: user.currency || "NGN",
            profile_url: user.profile_url || "",
          });
        
          setImageUrl(
            user.profile_image_url || "",
          );
        }
      } catch (error) {
        setError(
          error.response?.data?.error ||
            "Unable to load your company information."
        );
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
  
    if (uploading) {
      setError("Please wait for the company logo upload to finish.");
      return;
    }
  
    if (saving) return;
  
    setError("");
  
    if (!form.company_name.trim()) {
      setError("Please enter your company or brand name.");
      return;
    }
  
    if (!form.contact_name.trim()) {
      setError("Please enter your contact name.");
      return;
    }
  
    if (!form.currency) {
      setError("Please select your preferred currency.");
      return;
    }
  
    try {
      setSaving(true);
  
      const response = await advertiserApi.patch(
        "/api/advertising/auth/company",
        {
          company_name: form.company_name.trim(),
          contact_name: form.contact_name.trim(),
          phone: form.phone.trim(),
          currency: form.currency,
          profile_url: normalizeProfileUrl(form.profile_url),
        }
      );
  
      console.log("[COMPANY SETUP] PATCH response:", response.data);
  
      if (response.data?.success === true) {
        const updatedUser = response.data?.user;
      
        if (updatedUser) {
          // Update global advertiser state before navigation.
          setAdvertiser(updatedUser);
        } else {
          // Fallback: retrieve the latest profile.
          const refreshedUser = await advertiserApi.get(
            "/api/advertising/auth/me"
          );
      
          setAdvertiser(refreshedUser.data?.user || null);
        }
      
        navigate("/advertiser/dashboard", {
          replace: true,
        });
      
        return;
      }
  
      setError(
        response.data?.error ||
        response.data?.message ||
        "Your company information was not saved successfully."
      );
  
    } catch (error) {
      console.error("[COMPANY SETUP] Save failed:", error);
  
      setError(
        error.response?.data?.error ||
        error.response?.data?.message ||
        "Unable to save your company information."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-900 px-6 text-white">
        <div className="flex items-center gap-3 text-gray-400">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading your account...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-900 px-6 py-12 text-white sm:py-20">
      <div className="mx-auto max-w-2xl">

        {/* Header */}
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400">
            <Building2 className="h-8 w-8" />
          </div>

          <p className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-indigo-400">
            Advertiser Profile
          </p>

          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
            Tell us about your business.
          </h1>

          <p className="mx-auto mt-5 max-w-xl leading-8 text-gray-500">
            Complete your company information once. We’ll use these details
            when you create advertising campaigns on Superior News and Tribe.
          </p>
        </div>

        {error && (
          <div className="mt-8 rounded-2xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="mt-10 rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8"
        >
          <div>
            <label className="text-sm font-bold text-gray-300">
              Company Logo (Optional)
            </label>
          
            <p className="mt-2 text-sm text-gray-500">
              Upload a JPEG, PNG, or WebP image up to 5 MB.
            </p>
          
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-gray-800">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Company logo preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImagePlus className="h-8 w-8 text-gray-500" />
                )}
              </div>
          
              <div className="flex flex-1 flex-col gap-3">
                <label
                  className={`inline-flex w-fit cursor-pointer items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-bold transition ${
                    uploading
                      ? "cursor-not-allowed opacity-50"
                      : "hover:bg-white/5"
                  }`}
                >
                  <ImagePlus className="h-4 w-4" />
          
                  {uploading
                    ? "Uploading..."
                    : "Choose Image"}
          
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={uploading}
                    onChange={async (event) => {
                      const file =
                        event.target.files?.[0];
          
                      event.target.value = "";
          
                      if (!file) {
                        return;
                      }
          
                      try {
                        await uploadImage(file);
                      } catch {
                        // The hook exposes the error message.
                      }
                    }}
                  />
                </label>
          
                {uploading && (
                  <div>
                    <div className="mb-2 flex justify-between text-xs text-gray-400">
                      <span>Uploading company logo</span>
                      <span>{progress}%</span>
                    </div>
          
                    <div
                      className="h-2 overflow-hidden rounded-full bg-white/10"
                      role="progressbar"
                      aria-valuenow={progress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Company logo upload progress"
                    >
                      <div
                        className="h-full rounded-full bg-indigo-500 transition-all duration-200"
                        style={{
                          width: `${progress}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
          
                {imageUrl && !uploading && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await removeImage();
                      } catch {
                        // The hook exposes the error message.
                      }
                    }}
                    className="inline-flex w-fit items-center gap-2 text-sm text-red-400 hover:text-red-300"
                  >
                    <X className="h-4 w-4" />
                    Remove logo
                  </button>
                )}
              </div>
            </div>
          
            {imageError && (
              <p className="mt-3 text-sm text-red-400">
                {imageError}
              </p>
            )}
          </div>

          <div className="space-y-6">

            {/* Company */}
            <Field
              icon={<Building2 className="h-5 w-5" />}
              label="Company / Brand Name"
              name="company_name"
              value={form.company_name}
              onChange={handleChange}
              placeholder="Your company or brand"
              required
            />

            {/* Contact */}
            <Field
              icon={<User className="h-5 w-5" />}
              label="Contact Name"
              name="contact_name"
              value={form.contact_name}
              onChange={handleChange}
              placeholder="Your full name"
              required
            />

            {/* Phone */}
            <Field
              icon={<Phone className="h-5 w-5" />}
              label="Phone Number"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="Your phone number"
              type="tel"
            />
  
            <Field
              icon={<ExternalLink className="h-5 w-5" />}
              label="Company Website (Optional)"
              name="profile_url"
              value={form.profile_url}
              onChange={handleChange}
              placeholder="https://yourcompany.com"
              type="url"
            />

            {/* Currency */}
            <div>
              <label
                htmlFor="currency"
                className="text-sm font-bold text-gray-300"
              >
                Preferred Currency
              </label>

              <div className="relative mt-2">
                <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-600">
                  <WalletCards className="h-5 w-5" />
                </div>

                <select
                  id="currency"
                  name="currency"
                  value={form.currency}
                  onChange={handleChange}
                  required
                  className="w-full appearance-none rounded-xl border border-white/10 bg-gray-900 py-3.5 pl-12 pr-4 text-sm text-white outline-none focus:border-indigo-500"
                >
                  {CURRENCIES.map((currency) => (
                    <option
                      key={currency.code}
                      value={currency.code}
                      className="bg-gray-900 text-white"
                    >
                      {currency.flag} {currency.code} —{" "}
                      {currency.name} ({currency.symbol})
                    </option>
                  ))}
                </select>
              </div>

              <p className="mt-2 text-xs leading-5 text-gray-600">
                This will be used for advertising prices and payments.
              </p>
            </div>
          </div>

          {/* Information */}
          <div className="mt-8 rounded-2xl border border-indigo-400/10 bg-indigo-500/5 p-4">
            <div className="flex gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-indigo-400" />

              <div>
                <p className="text-sm font-bold text-gray-200">
                  You only need to enter this once.
                </p>

                <p className="mt-1 text-sm leading-6 text-gray-500">
                  Your company details and preferred currency will
                  automatically appear when you create future advertising
                  campaigns.
                </p>
              </div>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={saving || uploading}
            className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 font-bold transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                Continue to Dashboard
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}

function Field({
  icon,
  label,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="text-sm font-bold text-gray-300"
      >
        {label}
      </label>

      <div className="relative mt-2">
        <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-600">
          {icon}
        </div>

        <input
          id={name}
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          className="w-full rounded-xl border border-white/10 bg-gray-900 py-3.5 pl-12 pr-4 text-sm text-white outline-none placeholder:text-gray-700 focus:border-indigo-500"
        />
      </div>
    </div>
  );
}