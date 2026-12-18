import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  Search,
} from "lucide-react";
import { countries } from "countries-list";

const INTERESTS = [
  { id: "technology", label: "Technology" },
  { id: "business", label: "Business" },
  { id: "sports", label: "Sports" },
  { id: "entertainment", label: "Entertainment" },
  { id: "personal-finance", label: "Personal Finance" },
  { id: "news", label: "News" },
  { id: "education", label: "Education" },
  { id: "lifestyle", label: "Lifestyle" },
  { id: "health", label: "Health" },
  { id: "world", label: "World" },
  { id: "politics", label: "Politics" },
  { id: "nigeria", label: "Breaking News" },
];

const GENDERS = [
  { id: "all", label: "All" },
  { id: "male", label: "Male" },
  { id: "female", label: "Female" },
];

const COUNTRIES = Object.entries(countries)
  .map(([code, country]) => ({
    code,
    name: country.name,
  }))
  .sort((a, b) =>
    a.name.localeCompare(b.name)
  );

export default function Targeting({
  campaign,
  onNext,
}) {
  const existing = campaign?.audience || {};

  const [audienceType, setAudienceType] =
    useState(
      existing.audience_type || "broad"
    );

  const [minAge, setMinAge] = useState(
    existing.min_age ?? 18
  );

  const [maxAge, setMaxAge] = useState(
    existing.max_age ?? 65
  );

  const [gender, setGender] = useState(
    existing.gender || "all"
  );

  const [locations, setLocations] =
    useState(
      existing.locations?.length
        ? existing.locations
        : ["NG"]
    );

  const [interests, setInterests] =
    useState(
      existing.interests || []
    );

  const [languages, setLanguages] =
    useState(
      existing.languages?.length
        ? existing.languages
        : ["en"]
    );

  const [optimization, setOptimization] =
    useState(
      existing.optimization ||
        "platform_optimized"
    );

  const [countrySearch, setCountrySearch] =
    useState("");

  const [error, setError] =
    useState("");

  useEffect(() => {
    const audience = campaign?.audience;

    if (!audience) {
      return;
    }

    setAudienceType(
      audience.audience_type || "broad"
    );

    setMinAge(
      audience.min_age ?? 18
    );

    setMaxAge(
      audience.max_age ?? 65
    );

    setGender(
      audience.gender || "all"
    );

    setLocations(
      audience.locations?.length
        ? audience.locations
        : ["NG"]
    );

    setInterests(
      Array.isArray(audience.interests)
        ? audience.interests
        : []
    );

    setLanguages(
      audience.languages?.length
        ? audience.languages
        : ["en"]
    );

    setOptimization(
      audience.optimization ||
        "platform_optimized"
    );
  }, [campaign]);

  const filteredCountries = useMemo(() => {
    const search =
      countrySearch.trim().toLowerCase();

    if (!search) {
      return COUNTRIES;
    }

    return COUNTRIES.filter(
      (country) =>
        country.name
          .toLowerCase()
          .includes(search) ||
        country.code
          .toLowerCase()
          .includes(search)
    );
  }, [countrySearch]);

  const toggleInterest = (interest) => {
    setInterests((current) => {
      if (current.includes(interest)) {
        return current.filter(
          (item) => item !== interest
        );
      }

      return [...current, interest];
    });
  };

  const toggleCountry = (code) => {
    setLocations((current) => {
      if (current.includes(code)) {
        return current.filter(
          (item) => item !== code
        );
      }

      return [...current, code];
    });

    setError("");
  };

  const getCountryName = (code) => {
    return (
      COUNTRIES.find(
        (country) =>
          country.code === code
      )?.name || code
    );
  };

  const handleContinue = () => {
    setError("");

    const min = Number(minAge);
    const max = Number(maxAge);

    if (
      audienceType === "custom" &&
      (!Number.isInteger(min) ||
        !Number.isInteger(max))
    ) {
      setError(
        "Please enter a valid age range."
      );
      return;
    }

    if (
      audienceType === "custom" &&
      (min < 13 ||
        max > 100 ||
        min > max)
    ) {
      setError(
        "Please enter a valid age range between 13 and 100."
      );
      return;
    }

    if (
      audienceType === "custom" &&
      locations.length === 0
    ) {
      setError(
        "Select at least one country."
      );
      return;
    }

    onNext({
      audience: {
        audience_type: audienceType,

        min_age:
          audienceType === "custom"
            ? min
            : null,

        max_age:
          audienceType === "custom"
            ? max
            : null,

        gender:
          audienceType === "custom"
            ? gender
            : "all",

        locations:
          audienceType === "custom"
            ? locations
            : [],

        interests:
          audienceType === "custom"
            ? interests
            : [],

        languages:
          audienceType === "custom"
            ? languages
            : [],

        optimization,
      },
    });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">

      <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">

        <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
          Step 3
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Who should see this campaign?
        </h2>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
          Tell Tribe and Superior News what kind
          of audience your campaign is intended
          to reach.
        </p>

        {error && (
          <div className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {/* Audience type */}

        <div className="mt-8 grid gap-4 sm:grid-cols-2">

          <button
            type="button"
            onClick={() =>
              setAudienceType("broad")
            }
            className={[
              "rounded-2xl border p-5 text-left transition",
              audienceType === "broad"
                ? "border-indigo-500 bg-indigo-500/10"
                : "border-white/10 bg-gray-900/50 hover:border-white/20",
            ].join(" ")}
          >
            <div className="flex items-start justify-between gap-4">

              <div>
                <p className="font-black">
                  Broad audience
                </p>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Let the platforms find relevant
                  eligible users automatically.
                </p>
              </div>

              {audienceType === "broad" && (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600">
                  <Check className="h-3.5 w-3.5" />
                </span>
              )}

            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setAudienceType("custom")
            }
            className={[
              "rounded-2xl border p-5 text-left transition",
              audienceType === "custom"
                ? "border-indigo-500 bg-indigo-500/10"
                : "border-white/10 bg-gray-900/50 hover:border-white/20",
            ].join(" ")}
          >
            <div className="flex items-start justify-between gap-4">

              <div>
                <p className="font-black">
                  Custom audience
                </p>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Define age, gender, interests,
                  locations and languages.
                </p>
              </div>

              {audienceType === "custom" && (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600">
                  <Check className="h-3.5 w-3.5" />
                </span>
              )}

            </div>
          </button>

        </div>

        {/* Custom targeting */}

        {audienceType === "custom" && (
          <div className="mt-8 space-y-8">

            {/* Age */}

            <div>
              <label className="text-sm font-black">
                Age range
              </label>

              <div className="mt-3 grid grid-cols-2 gap-4">

                <div>
                  <label className="text-xs text-gray-600">
                    Minimum age
                  </label>

                  <input
                    type="number"
                    min="13"
                    max="100"
                    value={minAge}
                    onChange={(event) =>
                      setMinAge(
                        event.target.value
                      )
                    }
                    className="mt-2 w-full rounded-xl border border-white/10 bg-gray-900 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-xs text-gray-600">
                    Maximum age
                  </label>

                  <input
                    type="number"
                    min="13"
                    max="100"
                    value={maxAge}
                    onChange={(event) =>
                      setMaxAge(
                        event.target.value
                      )
                    }
                    className="mt-2 w-full rounded-xl border border-white/10 bg-gray-900 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  />
                </div>

              </div>
            </div>

            {/* Gender */}

            <div>
              <label className="text-sm font-black">
                Gender
              </label>

              <div className="mt-3 flex flex-wrap gap-2">

                {GENDERS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setGender(item.id)
                    }
                    className={[
                      "rounded-xl border px-4 py-2.5 text-sm font-bold transition",
                      gender === item.id
                        ? "border-indigo-500 bg-indigo-500/10 text-indigo-300"
                        : "border-white/10 text-gray-500 hover:text-white",
                    ].join(" ")}
                  >
                    {item.label}
                  </button>
                ))}

              </div>
            </div>

            {/* Interests */}

            <div>
              <label className="text-sm font-black">
                Interests
              </label>

              <p className="mt-1 text-xs text-gray-600">
                Select topics relevant to your campaign.
              </p>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">

                {INTERESTS.map((interest) => {
                  const selected =
                    interests.includes(
                      interest.id
                    );

                  return (
                    <button
                      key={interest.id}
                      type="button"
                      onClick={() =>
                        toggleInterest(
                          interest.id
                        )
                      }
                      className={[
                        "flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-bold transition",
                        selected
                          ? "border-indigo-500 bg-indigo-500/10 text-indigo-300"
                          : "border-white/10 text-gray-500 hover:text-white",
                      ].join(" ")}
                    >
                      {interest.label}

                      {selected && (
                        <Check className="h-4 w-4" />
                      )}
                    </button>
                  );
                })}

              </div>
            </div>

            {/* Countries */}

            <div>
              <label className="text-sm font-black">
                Countries
              </label>

              <p className="mt-1 text-xs text-gray-600">
                Select the countries where this
                campaign can be delivered.
              </p>

              {/* Search */}

              <div className="relative mt-3">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-600" />

                <input
                  type="text"
                  value={countrySearch}
                  onChange={(event) =>
                    setCountrySearch(
                      event.target.value
                    )
                  }
                  placeholder="Search countries..."
                  className="w-full rounded-xl border border-white/10 bg-gray-900 py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-gray-700 focus:border-indigo-500"
                />
              </div>

              {/* Selected countries */}

              {locations.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {locations.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() =>
                        toggleCountry(code)
                      }
                      className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-bold text-indigo-300 transition hover:border-red-400/30 hover:bg-red-400/10 hover:text-red-300"
                    >
                      {getCountryName(code)}
                      <span className="ml-1.5">
                        ×
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Country list */}

              <div className="mt-3 max-h-64 overflow-y-auto rounded-xl border border-white/10 bg-gray-900/60">

                {filteredCountries.length === 0 ? (
                  <div className="p-4 text-center text-sm text-gray-600">
                    No countries found.
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2">
                    {filteredCountries.map(
                      (country) => {
                        const selected =
                          locations.includes(
                            country.code
                          );

                        return (
                          <button
                            key={country.code}
                            type="button"
                            onClick={() =>
                              toggleCountry(
                                country.code
                              )
                            }
                            className={[
                              "flex items-center justify-between border-b border-white/5 px-4 py-3 text-left text-sm transition",
                              selected
                                ? "bg-indigo-500/10 text-indigo-300"
                                : "text-gray-400 hover:bg-white/[0.03] hover:text-white",
                            ].join(" ")}
                          >
                            <span>
                              {country.name}
                            </span>

                            {selected && (
                              <Check className="h-4 w-4 shrink-0 text-indigo-400" />
                            )}
                          </button>
                        );
                      }
                    )}
                  </div>
                )}

              </div>

              <p className="mt-2 text-xs text-gray-600">
                {locations.length
                  ? `${locations.length} ${
                      locations.length === 1
                        ? "country"
                        : "countries"
                    } selected`
                  : "No countries selected"}
              </p>
            </div>

            {/* Language */}

            <div>
              <label className="text-sm font-black">
                Language
              </label>

              <div className="mt-3 rounded-xl border border-indigo-500/20 bg-indigo-500/5 px-4 py-3">
                <p className="text-sm font-bold">
                  English
                </p>

                <p className="mt-1 text-xs text-gray-600">
                  English-speaking audience.
                </p>
              </div>
            </div>

          </div>
        )}

        {/* Optimization */}

        <div className="mt-8 border-t border-white/10 pt-8">

          <label className="text-sm font-black">
            Delivery
          </label>

          <button
            type="button"
            onClick={() =>
              setOptimization(
                "platform_optimized"
              )
            }
            className={[
              "mt-3 w-full rounded-2xl border p-5 text-left transition",
              optimization ===
              "platform_optimized"
                ? "border-indigo-500 bg-indigo-500/10"
                : "border-white/10 bg-gray-900/50",
            ].join(" ")}
          >
            <p className="font-black">
              Platform optimized
            </p>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              Tribe and Superior News can optimize
              delivery using the audience information
              and available contextual signals.
            </p>
          </button>

        </div>

        <div className="mt-8 flex justify-end border-t border-white/10 pt-6">

          <button
            type="button"
            onClick={handleContinue}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-bold hover:bg-indigo-500"
          >
            Continue
            <ArrowRight className="h-4 w-4" />
          </button>

        </div>

      </section>

      {/* Summary */}

      <aside className="h-fit rounded-3xl border border-white/10 bg-white/[0.03] p-6">

        <p className="text-xs font-bold uppercase tracking-widest text-indigo-400">
          Audience
        </p>

        <h3 className="mt-3 text-xl font-black">
          {audienceType === "broad"
            ? "Broad discovery"
            : "Custom audience"}
        </h3>

        {audienceType === "custom" ? (
          <div className="mt-5 space-y-3">

            <div className="rounded-xl bg-gray-900/60 p-3">
              <p className="text-xs text-gray-600">
                Age
              </p>

              <p className="mt-1 text-sm font-bold">
                {minAge}–{maxAge}
              </p>
            </div>

            <div className="rounded-xl bg-gray-900/60 p-3">
              <p className="text-xs text-gray-600">
                Gender
              </p>

              <p className="mt-1 text-sm font-bold capitalize">
                {gender}
              </p>
            </div>

            <div className="rounded-xl bg-gray-900/60 p-3">
              <p className="text-xs text-gray-600">
                Countries
              </p>

              <p className="mt-1 text-sm font-bold">
                {locations.length
                  ? locations
                      .map(getCountryName)
                      .join(", ")
                  : "No countries selected"}
              </p>
            </div>

            <div className="rounded-xl bg-gray-900/60 p-3">
              <p className="text-xs text-gray-600">
                Interests
              </p>

              <p className="mt-1 text-sm font-bold">
                {interests.length
                  ? interests
                      .map((item) =>
                        item.replace(
                          /^\w/,
                          (letter) =>
                            letter.toUpperCase()
                        )
                      )
                      .join(", ")
                  : "All interests"}
              </p>
            </div>

          </div>
        ) : (
          <p className="mt-3 text-sm leading-6 text-gray-500">
            Tribe and Superior News can find relevant
            eligible users automatically.
          </p>
        )}

      </aside>

    </div>
  );
}