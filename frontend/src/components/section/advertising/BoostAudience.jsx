import {
  Check,
  ChevronDown,
  Globe2,
  MapPin,
  Users,
} from "lucide-react";
import { countries } from "countries-list";

const AUDIENCE_TYPES = [
  {
    id: "all",
    title: "All eligible users",
    description:
      "Allow the boost to reach eligible Tribe users across the platform.",
    icon: Globe2,
  },
  {
    id: "custom",
    title: "Custom audience",
    description:
      "Define the audience using location, age, gender and Tribe communities.",
    icon: Users,
  },
];

const GENDERS = [
  { value: "all", label: "All genders" },
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
];

export default function BoostAudience({
  value,
  onChange,
  tribes = [],
}) {
  const COUNTRIES = Object.entries(countries)
  .map(([code, country]) => ({
    code,
    name: country.name,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));
  
  const audience = {
    type: value?.type || "all",
    countries: Array.isArray(value?.countries)
      ? value.countries
      : [],
    tribes: Array.isArray(value?.tribes)
      ? value.tribes
      : [],
    ageMin: Number(value?.ageMin) || 18,
    ageMax: Number(value?.ageMax) || 65,
    gender: value?.gender || "all",
  };

  const update = (changes) => {
    onChange({
      ...audience,
      ...changes,
    });
  };

  const handleTypeChange = (type) => {
    if (type === "all") {
      update({
        type,
        countries: [],
        tribes: [],
        ageMin: 18,
        ageMax: 65,
        gender: "all",
      });

      return;
    }

    update({
      type,
    });
  };

  const toggleCountry = (country) => {
    const exists = audience.countries.includes(country);

    update({
      countries: exists
        ? audience.countries.filter(
            (item) => item !== country
          )
        : [...audience.countries, country],
    });
  };

  const toggleTribe = (tribe) => {
    const exists =
      audience.tribes.includes(tribe);

    update({
      tribes: exists
        ? audience.tribes.filter(
            (item) => item !== tribe
          )
        : [...audience.tribes, tribe],
    });
  };

  const setAgeMin = (value) => {
    const age = clampAge(value);

    update({
      ageMin: Math.min(age, audience.ageMax),
    });
  };

  const setAgeMax = (value) => {
    const age = clampAge(value);

    update({
      ageMax: Math.max(age, audience.ageMin),
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        {AUDIENCE_TYPES.map((item) => {
          const Icon = item.icon;
          const selected = audience.type === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTypeChange(item.id)}
              className={`rounded-2xl border p-4 text-left transition ${
                selected
                  ? "border-indigo-500/60 bg-indigo-500/10"
                  : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    selected
                      ? "bg-indigo-500/15 text-indigo-400"
                      : "bg-white/[0.04] text-gray-600"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>

                {selected && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500 text-white">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </div>

              <h3
                className={`mt-4 text-sm font-black ${
                  selected
                    ? "text-white"
                    : "text-gray-300"
                }`}
              >
                {item.title}
              </h3>

              <p className="mt-2 text-xs leading-5 text-gray-600">
                {item.description}
              </p>
            </button>
          );
        })}
      </div>

      {audience.type === "all" ? (
        <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />

          <div>
            <p className="text-sm font-bold text-gray-300">
              Broad Tribe audience
            </p>

            <p className="mt-1 text-xs leading-5 text-gray-600">
              Tribe's advertising system will determine eligible
              users based on the campaign objective and delivery
              rules.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <AudienceSection
            icon={<MapPin className="h-4 w-4" />}
            title="Location"
            description="Choose the countries where the boost can be delivered."
          >
            <div className="max-h-72 overflow-y-auto pr-1">
              <div className="grid gap-2 sm:grid-cols-2">
                {COUNTRIES.map((country) => (
                  <SelectionButton
                    key={country.code}
                    label={country.name}
                    selected={audience.countries.includes(country.code)}
                    onClick={() => toggleCountry(country.code)}
                  />
                ))}
              </div>
            </div>
          </AudienceSection>

          <AudienceSection
            icon={<Users className="h-4 w-4" />}
            title="Tribes"
            description="Choose relevant Tribes for the campaign."
          >
            {tribes.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-gray-950 p-4 text-xs leading-5 text-gray-500">
                The Tribe list could not be loaded. Please reconnect
                to Tribe and try again.
              </p>
            ) : (
              <div className="max-h-72 overflow-y-auto pr-1">
                <div className="grid gap-2 sm:grid-cols-2">
                  {tribes.map((tribe) => (
                    <SelectionButton
                      key={tribe.id}
                      label={tribe.name}
                      selected={audience.tribes.includes(
                        Number(tribe.id)
                      )}
                      onClick={() =>
                        toggleTribe(Number(tribe.id))
                      }
                    />
                  ))}
                </div>
              </div>
            )}
          </AudienceSection>

          <AudienceSection
            title="Age range"
            description="Set the minimum and maximum audience age."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <NumberSelect
                label="Minimum age"
                value={audience.ageMin}
                min={13}
                max={64}
                onChange={setAgeMin}
              />

              <NumberSelect
                label="Maximum age"
                value={audience.ageMax}
                min={14}
                max={100}
                onChange={setAgeMax}
              />
            </div>
          </AudienceSection>

          <AudienceSection
            title="Gender"
            description="Choose whether the boost should target a specific gender."
          >
            <div className="relative">
              <select
                value={audience.gender}
                onChange={(event) =>
                  update({
                    gender: event.target.value,
                  })
                }
                className="h-12 w-full appearance-none rounded-xl border border-white/10 bg-gray-950 px-4 pr-10 text-sm text-white outline-none transition focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10"
              >
                {GENDERS.map((gender) => (
                  <option
                    key={gender.value}
                    value={gender.value}
                  >
                    {gender.label}
                  </option>
                ))}
              </select>

              <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-600" />
            </div>
          </AudienceSection>

          <AudienceSummary
            audience={audience}
            countries={COUNTRIES}
            tribes={tribes}
          />
        </div>
      )}
    </div>
  );
}

function AudienceSection({
  icon,
  title,
  description,
  children,
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
      <div className="flex items-start gap-3">
        {icon && (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
            {icon}
          </div>
        )}

        <div>
          <h3 className="text-sm font-black text-gray-200">
            {title}
          </h3>

          <p className="mt-1 text-xs leading-5 text-gray-600">
            {description}
          </p>
        </div>
      </div>

      <div className="mt-4">{children}</div>
    </div>
  );
}

function SelectionButton({
  label,
  selected,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-11 items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
        selected
          ? "border-indigo-500/50 bg-indigo-500/10"
          : "border-white/10 bg-gray-950 hover:border-white/20"
      }`}
    >
      <span
        className={`text-xs font-bold ${
          selected ? "text-white" : "text-gray-400"
        }`}
      >
        {label}
      </span>

      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
          selected
            ? "border-indigo-500 bg-indigo-500 text-white"
            : "border-white/10 text-transparent"
        }`}
      >
        <Check className="h-3 w-3" />
      </span>
    </button>
  );
}

function NumberSelect({
  label,
  value,
  min,
  max,
  onChange,
}) {
  const options = [];

  for (let age = min; age <= max; age += 1) {
    options.push(age);
  }

  return (
    <label className="block">
      <span className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-gray-600">
        {label}
      </span>

      <div className="relative">
        <select
          value={value}
          onChange={(event) =>
            onChange(Number(event.target.value))
          }
          className="h-11 w-full appearance-none rounded-xl border border-white/10 bg-gray-950 px-4 pr-10 text-sm font-bold text-gray-300 outline-none transition focus:border-indigo-500/50"
        >
          {options.map((age) => (
            <option key={age} value={age}>
              {age} years
            </option>
          ))}
        </select>

        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-600" />
      </div>
    </label>
  );
}

function AudienceSummary({
  audience,
  countries,
  tribes = [],
}) {
  const countryNames =
    audience.countries.length > 0
      ? audience.countries
          .map((code) => {
            const country = countries.find(
              (item) => item.code === code
            );

            return country?.name || code;
          })
          .join(", ")
      : "All countries";

  const tribeNames =
    audience.tribes.length > 0
      ? audience.tribes
          .map((id) => {
            const tribe = tribes.find(
              (item) => Number(item.id) === Number(id)
            );

            return tribe?.name || `Tribe ${id}`;
          })
          .join(", ")
      : "All tribes";

  const gender =
    GENDERS.find(
      (item) => item.value === audience.gender
    )?.label || "All genders";

  return (
    <div className="rounded-2xl border border-indigo-400/15 bg-indigo-500/[0.04] p-4">
      <p className="text-xs font-black uppercase tracking-wider text-indigo-400">
        Audience summary
      </p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <SummaryItem
          label="Countries"
          value={countryNames}
        />

        <SummaryItem
          label="Tribes"
          value={tribeNames}
        />

        <SummaryItem
          label="Age"
          value={`${audience.ageMin}–${audience.ageMax}`}
        />

        <SummaryItem
          label="Gender"
          value={gender}
        />
      </div>
    </div>
  );
}

function SummaryItem({ label, value }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-600">
        {label}
      </p>

      <p className="mt-1 text-xs font-bold leading-5 text-gray-300">
        {value}
      </p>
    </div>
  );
}

function clampAge(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return 18;
  }

  return Math.min(100, Math.max(13, number));
}