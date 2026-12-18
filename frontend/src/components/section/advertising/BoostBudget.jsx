import {
  Calculator,
  Info,
  Wallet,
  AlertCircle,
} from "lucide-react";

const MINIMUM_BOOST_TRBC = 100;

const QUICK_AMOUNTS = [
  100,
  250,
  500,
  1000,
  2500,
];

export default function BoostBudget({
  amount = "",
  trbcBalance = "0",
  onAmountChange,
}) {
  const numericAmount = Number(amount);
  const numericBalance = Number(trbcBalance);

  const hasAmount =
    amount !== "" &&
    Number.isFinite(numericAmount) &&
    numericAmount > 0;

  const meetsMinimum =
    hasAmount &&
    numericAmount >= MINIMUM_BOOST_TRBC;

  const hasEnoughBalance =
    hasAmount &&
    Number.isFinite(numericBalance) &&
    numericAmount <= numericBalance;

  const isValid =
    meetsMinimum &&
    hasEnoughBalance;

  const remainingBalance =
    Number.isFinite(numericBalance) &&
    Number.isFinite(numericAmount)
      ? Math.max(0, numericBalance - numericAmount)
      : numericBalance;

  const handleAmountChange = (event) => {
    const value = event.target.value;

    if (value === "") {
      onAmountChange("");
      return;
    }

    // TRBC amount: maximum 2 decimal places.
    if (!/^\d*\.?\d{0,2}$/.test(value)) {
      return;
    }

    onAmountChange(value);
  };

  const handleQuickAmount = (value) => {
    onAmountChange(String(value));
  };

  return (
    <div className="space-y-5">
      {/* Available TRBC */}
      <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/[0.04] p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Available TRBC
            </p>

            <p className="mt-1 text-2xl font-black text-white">
              {formatTRBC(trbcBalance)}
            </p>
          </div>

          <Wallet className="h-5 w-5 text-indigo-400" />
        </div>

        <p className="mt-2 text-[11px] leading-5 text-gray-600">
          This is the total TRBC available in your Tribe wallet.
        </p>
      </div>

      {/* Boost budget */}
      <label className="block">
        <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-gray-500">
          Boost budget
        </span>

        <div className="relative">
          <input
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={handleAmountChange}
            placeholder="0"
            className={`h-12 w-full rounded-xl border bg-gray-950 px-4 pr-16 text-sm font-bold text-white outline-none transition placeholder:text-gray-700 focus:ring-2 ${
              hasAmount && !isValid
                ? "border-amber-400/40 focus:border-amber-400/50 focus:ring-amber-400/10"
                : "border-white/10 focus:border-indigo-500/50 focus:ring-indigo-500/10"
            }`}
          />

          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-black text-indigo-400">
            TRBC
          </span>
        </div>

        <p className="mt-2 text-[11px] text-gray-600">
          Minimum Boost budget:{" "}
          <span className="font-bold text-gray-500">
            {formatTRBC(MINIMUM_BOOST_TRBC)} TRBC
          </span>
        </p>
      </label>

      {/* Quick amounts */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <Calculator className="h-4 w-4 text-gray-600" />

          <span className="text-xs font-bold uppercase tracking-wider text-gray-600">
            Quick budget
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_AMOUNTS.map((value) => {
            const selected =
              Number(amount) === value;

            const affordable =
              Number.isFinite(numericBalance) &&
              value <= numericBalance;

            return (
              <button
                key={value}
                type="button"
                onClick={() =>
                  handleQuickAmount(value)
                }
                className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
                  selected
                    ? "border-indigo-500/60 bg-indigo-500/10 text-indigo-300"
                    : affordable
                      ? "border-white/10 bg-white/[0.02] text-gray-500 hover:border-white/20 hover:bg-white/[0.04] hover:text-gray-300"
                      : "border-white/5 bg-white/[0.01] text-gray-700"
                }`}
              >
                {formatTRBC(value)} TRBC
              </button>
            );
          })}
        </div>
      </div>

      {/* Budget guidance */}
      <BudgetGuidance
        amount={numericAmount}
        balance={numericBalance}
        remainingBalance={remainingBalance}
        meetsMinimum={meetsMinimum}
        hasEnoughBalance={hasEnoughBalance}
      />

      {/* Wallet information */}
      <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />

        <div>
          <p className="text-sm font-bold text-gray-300">
            Boost uses TRBC
          </p>

          <p className="mt-1 text-xs leading-5 text-gray-600">
            Your selected Boost budget will be deducted from your
            Tribe Coin balance when the Boost is confirmed.
          </p>
        </div>
      </div>

      {/* TRBC information */}
      <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-gray-950 p-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-gray-600" />

        <p className="text-xs leading-5 text-gray-600">
          TRBC is Tribe's internal coin used for Boost and other
          in-app features. You can purchase additional TRBC from
          your Tribe wallet when your balance is insufficient.
        </p>
      </div>
    </div>
  );
}

function BudgetGuidance({
  amount,
  balance,
  remainingBalance,
  meetsMinimum,
  hasEnoughBalance,
}) {
  if (
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    return null;
  }

  if (!meetsMinimum) {
    return (
      <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />

          <div>
            <p className="text-xs font-bold text-amber-300">
              Boost budget is too low
            </p>

            <p className="mt-1 text-xs leading-5 text-gray-600">
              Your Boost budget must be at least{" "}
              <span className="font-bold text-gray-400">
                {formatTRBC(MINIMUM_BOOST_TRBC)} TRBC
              </span>
              .
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!hasEnoughBalance) {
    const required = Math.max(
      0,
      amount - balance
    );

    return (
      <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />

          <div className="min-w-0">
            <p className="text-xs font-bold text-amber-300">
              Insufficient TRBC
            </p>

            <p className="mt-1 text-xs leading-5 text-gray-600">
              You need{" "}
              <span className="font-bold text-gray-400">
                {formatTRBC(required)} TRBC
              </span>{" "}
              more to fund this Boost.
            </p>

            <p className="mt-2 text-[11px] text-gray-700">
              Available:{" "}
              <span className="font-bold text-gray-500">
                {formatTRBC(balance)} TRBC
              </span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-indigo-400/15 bg-indigo-500/[0.04] p-4">
      <p className="text-xs font-bold text-indigo-300">
        Boost budget ready
      </p>

      <p className="mt-1 text-xs leading-5 text-gray-600">
        This Boost will use{" "}
        <span className="font-bold text-gray-400">
          {formatTRBC(amount)} TRBC
        </span>
        .
      </p>

      <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-3">
        <span className="text-[11px] text-gray-600">
          Balance after Boost
        </span>

        <span className="text-xs font-bold text-gray-400">
          {formatTRBC(remainingBalance)} TRBC
        </span>
      </div>
    </div>
  );
}

function formatTRBC(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "0";
  }

  return new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(number);
}