import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Megaphone,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";

import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  fetchTribePosts,
  exchangeTribeBoostHandoff,
} from "./boostApi";
import TribePostCard from "./TribePostCard";

const DEFAULT_PAGE_SIZE = 20;
const TRIBE_BASE_URL =
  import.meta.env.VITE_TRIBE_APP_URL || "";

export default function PostBoostManager() {
  console.log("🔥 PostBoostManager component rendered");
  const navigate = useNavigate();

  const [posts, setPosts] = useState([]);
  const [boostToken, setBoostToken] = useState(null);
  const [search, setSearch] = useState("");
  const [searchParams] = useSearchParams();
  const requestIdRef = useRef(0);

  const incomingHandoff = searchParams.get("handoff");
  const incomingSource = searchParams.get("source");
  const incomingPostId = searchParams.get("post_id");
  const incomingCampaignId =
    searchParams.get("campaign_id");
  const incomingMode =
    searchParams.get("mode");
  const isEditMode =
    incomingMode === "edit";
  const [submittedSearch, setSubmittedSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const incomingHandledRef = useRef(false);

  const [available, setAvailable] = useState(true);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [next, setNext] = useState(null);
  const [previous, setPrevious] = useState(null);

  const abortRef = useRef(null);

  const reconnectToTribe = useCallback(() => {
    if (!TRIBE_BASE_URL) {
      setError(
        "Tribe website URL is not configured."
      );
      return;
    }
  
    if (!incomingPostId) {
      setError(
        "This Boost request cannot be reconnected because the post information is missing."
      );
      return;
    }
  
    const tribeUrl = new URL(
      "/main/monetization/boost",
      TRIBE_BASE_URL
    );
  
    tribeUrl.searchParams.set(
      "reconnect",
      "1"
    );
  
    tribeUrl.searchParams.set(
      "post_id",
      incomingPostId
    );

    if (incomingCampaignId) {
      tribeUrl.searchParams.set(
        "campaign_id",
        incomingCampaignId,
      );
    }

    if (isEditMode) {
      tribeUrl.searchParams.set("mode", "edit");
    }
  
    console.log(
      "[Boost Manager] Redirecting to Tribe for reconnection",
      {
        postId: incomingPostId,
      }
    );
  
    window.location.assign(
      tribeUrl.toString()
    ); 
  }, [
    incomingPostId,
    incomingCampaignId,
    isEditMode,
  ]);
  
  const loadPosts = useCallback(
    async ({
      pageNumber = 1,
      refresh = false,
    } = {}) => {
      console.log("[Boost] Loading started");
      abortRef.current?.abort();
  
      const controller = new AbortController();
      abortRef.current = controller;
  
      const requestId = ++requestIdRef.current;

      const timeoutId = setTimeout(() => {
        controller.abort();
      }, 20000);
  
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
  
      setError("");
  
      try {
        console.log(
          "[Boost Manager] Fetching Tribe posts",
          {
            page: pageNumber,
            search: submittedSearch,
            hasBoostToken: Boolean(boostToken),
          }
        );
  
        if (!boostToken) {
          return {
            success: false,
            available: true,
            posts: [],
            trbcBalance: null,
            tribes: [],
            pagination: null,
            next: null,
            previous: null,
            sessionExpired: false,
            message: "Your Boost session is missing.",
          };
        }
  
        const result = await fetchTribePosts({
          page: pageNumber,
          limit: DEFAULT_PAGE_SIZE,
          search: submittedSearch,
          signal: controller.signal,
          boostToken,
        });
  
        console.log(
          "[Boost Manager] Tribe posts response:",
          result
        );
  
        if (controller.signal.aborted) {
          return;
        }
  
        if (result?.sessionExpired) {
          setPosts([]);
          setAvailable(true);
          setPagination(null);
          setNext(null);
          setPrevious(null);
          setBoostToken(null);
        
          setError(
            "Your Tribe Boost session has expired. Reconnect to Tribe to continue."
          );
        
          return;
        }
  
        setPosts(
          Array.isArray(result?.posts)
            ? result.posts
            : []
        );
  
        setAvailable(
          result?.available !== false
        );
  
        setPagination(
          result?.pagination || null
        );
  
        setNext(
          result?.next || null
        );
  
        setPrevious(
          result?.previous || null
        );
  
        if (
          !result?.available &&
          result?.message
        ) {
          setError(result.message);
        }
      } catch (err) {
        console.error("[Boost] Request failed", err);
        if (err?.name === "AbortError") {
          return;
        }
  
        if (controller.signal.aborted) {
          return;
        }
  
        setPosts([]);
        setAvailable(false);
        setPagination(null);
        setNext(null);
        setPrevious(null);
  
        setError(
          "We could not load Tribe posts right now. Please try again."
        );
      } finally {
        clearTimeout(timeoutId);
        console.log("[Boost] Request finished", {
          aborted: controller.signal.aborted,
        });

        if (requestIdRef.current === requestId) {
          setLoading(false);
          setRefreshing(false);
  
          if (controller.signal.aborted) {
            setError(
              "Loading Tribe posts took too long. Please try again."
            );
          }
        }
      }
    },
    [
      submittedSearch,
      boostToken,
      incomingPostId,
    ]
  );

  useEffect(() => {
    if (incomingHandoff) {
      return;
    }
  
    loadPosts({
      pageNumber: page,
    });
  
    return () => {
      abortRef.current?.abort();
    };
  }, [loadPosts, page, incomingHandoff]);

  useEffect(() => {
    if (
      !incomingHandoff ||
      incomingHandledRef.current
    ) {
      return;
    }
    
    const controller = new AbortController();
    let isCurrentEffect = true;
    
    async function exchangeHandoff() {
      setLoading(true);
      setError("");
      setAvailable(true);
      
      try {
        console.log(
          "[Boost Manager] Exchanging handoff with Tribe"
        );
      
        const result = await exchangeTribeBoostHandoff(
          incomingHandoff
        );
  
        console.log("TRIBE HANDOFF EXCHANGE RESULT:", result);
      
        if (!isCurrentEffect) {
          return;
        }
      
        console.log(
          "[Boost Manager] Handoff exchange response:",
          result
        );
      
        if (
          !result.success &&
          (
            result.message === "Handoff has already been used." ||
            result.message === "Handoff has expired."
          )
        ) {
          incomingHandledRef.current = true;
        
          setError(
            "Your secure connection has expired or already been used. Reconnect to Tribe to continue editing."
          );
        
          return;
        }
      
        if (
          !result.success ||
          !result.postId ||
          !result.post
        ) {
          setError(
            result.message ||
              "We couldn't verify this Tribe Boost request."
          );
      
          setAvailable(
            result.available !== false
          );
      
          return;
        }
      
        // Mark the handoff as handled only after
        // receiving a valid response.
        incomingHandledRef.current = true;
      
        setBoostToken(result.boostToken || null);
      
        const navigationState = {
          post: result.post,
          source: incomingSource || "tribe",
          tribeUser: result.user || null,
          boostToken: result.boostToken || null,
          expiresIn: result.expiresIn || null,
          trbcBalance: result.trbcBalance,
          tribes: result.tribes || [],
          postId: result.postId || null,
        
          // Editing context
          mode: isEditMode ? "edit" : "create",
          campaignId: isEditMode
            ? incomingCampaignId
            : null,
        };
        
        if (isEditMode) {
          if (!incomingCampaignId) {
            setError("The campaign ID is missing.");
            return;
          }
        
          navigate("/advertising/boost/create", {
            state: navigationState,
            replace: true,
          });
        
          return;
        }
        
        navigate("/advertising/boost/create", {
          state: navigationState,
          replace: true,
        });
      } catch (err) {
        if (
          err?.name === "AbortError" ||
          controller.signal.aborted
        ) {
          return;
        }
      
        console.error(
          "[Boost Manager] Handoff exchange failed:",
          err
        );
      
        setError(
          "We couldn't securely connect this Boost request to Tribe."
        );
      
        setAvailable(false);
      } finally {
        if (
          isCurrentEffect &&
          !controller.signal.aborted
        ) {
          setLoading(false);
        }
      }
    
    }
    
    exchangeHandoff();
    
    return () => {
      isCurrentEffect = false;
      controller.abort();
    };
  }, [
    incomingHandoff,
    incomingSource,
    incomingCampaignId,
    isEditMode,
    navigate,
  ]);

  const handleSearch = (event) => {
    event.preventDefault();

    const value = search.trim();

    setPage(1);
    setSubmittedSearch(value);
  };

  const clearSearch = () => {
    setSearch("");
    setSubmittedSearch("");
    setPage(1);
  };

  const handleRefresh = () => {
    loadPosts({
      pageNumber: page,
      refresh: true,
    });
  };

  const handleBoost = (post) => {
    navigate("/advertising/boost/create", {
      state: {
        post,
        source: "tribe",
        boostToken,
      },
    });
  };

  const hasNextPage =
    Boolean(next) ||
    Boolean(pagination?.next) ||
    posts.length >= DEFAULT_PAGE_SIZE;

  const hasPreviousPage =
    Boolean(previous) ||
    Boolean(pagination?.previous) ||
    page > 1;

  return (
    <main className="min-h-screen bg-gray-900 text-white">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Header
          loading={loading}
          refreshing={refreshing}
          onRefresh={handleRefresh}
        />

        <SearchBar
          search={search}
          submittedSearch={submittedSearch}
          loading={loading}
          onSearchChange={setSearch}
          onSubmit={handleSearch}
          onClear={clearSearch}
        />

        {!loading && !available && (
          <UnavailableState
            message={
              error ||
              "Tribe posts are temporarily unavailable."
            }
            onRetry={handleRefresh}
          />
        )}

        {!loading && available && error && (
          <ErrorBanner message={error} />
        )}

        {error && (
          <div className="mb-4">
        
            {error && (
              <button
                type="button"
                onClick={reconnectToTribe}
                className="mt-3 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white transition hover:bg-blue-700"
              >
                Reconnect to Tribe
              </button>
            )}
          </div>
        )}

        {loading && <LoadingState />}

        {!loading &&
          available &&
          !error &&
          posts.length === 0 && (
            <EmptyState
              hasSearch={Boolean(submittedSearch)}
              onClear={clearSearch}
            />
          )}

        {!loading && posts.length > 0 && (
          <>
            <PostsHeader count={posts.length} />

            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {posts.map((post, index) => (
                <TribePostCard
                  key={getPostKey(post, index)}
                  post={post}
                  onBoost={handleBoost}
                />
              ))}
            </div>

            <Pagination
              page={page}
              hasNext={hasNextPage}
              hasPrevious={hasPreviousPage}
              onPrevious={() =>
                setPage((current) =>
                  Math.max(1, current - 1)
                )
              }
              onNext={() =>
                setPage((current) => current + 1)
              }
            />
          </>
        )}
      </div>
    </main>
  );
}


/* ============================================================
   HEADER
============================================================ */

function Header({
  loading,
  refreshing,
  onRefresh,
}) {
  return (
    <header className="mb-8">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
              <Megaphone className="h-5 w-5" />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400">
                Advertising
              </p>

              <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
                Post Boost Manager
              </h1>
            </div>
          </div>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-gray-400">
            Select a post from Tribe and create a boost
            campaign for it. Posts are loaded directly from
            the Tribe service.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading || refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm font-bold text-gray-300 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${
              refreshing ? "animate-spin" : ""
            }`}
          />

          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>
    </header>
  );
}

function SearchBar({
  search,
  submittedSearch,
  loading,
  onSearchChange,
  onSubmit,
  onClear,
}) {
  return (
    <section className="mb-8 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-3 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-600" />

          <input
            type="search"
            value={search}
            onChange={(event) =>
              onSearchChange(event.target.value)
            }
            placeholder="Search Tribe posts..."
            className="h-12 w-full rounded-xl border border-white/10 bg-gray-950 pl-12 pr-10 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10"
          />

          {search && (
            <button
              type="button"
              onClick={onClear}
              className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-gray-500 transition hover:bg-white/5 hover:text-white"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="h-12 rounded-xl bg-indigo-600 px-6 text-sm font-bold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Search
        </button>
      </form>

      {submittedSearch && (
        <div className="mt-3 flex items-center justify-between gap-3 text-xs text-gray-500">
          <span>
            Showing results for{" "}
            <strong className="text-gray-300">
              "{submittedSearch}"
            </strong>
          </span>

          <button
            type="button"
            onClick={onClear}
            className="font-bold text-indigo-400 hover:text-indigo-300"
          >
            Clear
          </button>
        </div>
      )}
    </section>
  );
}


/* ============================================================
   POSTS HEADER
============================================================ */

function PostsHeader({ count }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <div>
        <p className="text-sm font-bold text-gray-300">
          Tribe Posts
        </p>

        <p className="mt-1 text-xs text-gray-600">
          {count} post
          {count === 1 ? "" : "s"} loaded
        </p>
      </div>

      <div className="hidden items-center gap-2 text-xs text-gray-600 sm:flex">
        <Sparkles className="h-4 w-4" />
        Select a post to start boosting
      </div>
    </div>
  );
}


/* ============================================================
   ERROR
============================================================ */

function ErrorBanner({ message }) {
  return (
    <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

      <div>
        <p className="text-sm font-bold text-amber-300">
          Tribe connection issue
        </p>

        <p className="mt-1 text-sm leading-6 text-gray-500">
          {message}
        </p>
      </div>
    </div>
  );
}


/* ============================================================
   LOADING
============================================================ */

function LoadingState() {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]"
        >
          <div className="aspect-[4/3] animate-pulse bg-white/[0.04]" />

          <div className="space-y-3 p-5">
            <div className="h-4 w-32 animate-pulse rounded bg-white/[0.06]" />
            <div className="h-3 w-full animate-pulse rounded bg-white/[0.05]" />
            <div className="h-3 w-4/5 animate-pulse rounded bg-white/[0.05]" />
            <div className="h-10 w-full animate-pulse rounded-xl bg-white/[0.05]" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({
  hasSearch,
  onClear,
}) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-16 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04] text-gray-600">
        <Search className="h-6 w-6" />
      </div>

      <h2 className="mt-5 text-lg font-black">
        {hasSearch
          ? "No matching Tribe posts"
          : "No Tribe posts found"}
      </h2>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-600">
        {hasSearch
          ? "Try another search term or clear the current search."
          : "There are currently no posts available from the Tribe service."}
      </p>

      {hasSearch && (
        <button
          type="button"
          onClick={onClear}
          className="mt-5 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-bold text-gray-300 transition hover:bg-white/5"
        >
          Clear Search
        </button>
      )}
    </div>
  );
}


/* ============================================================
   UNAVAILABLE
============================================================ */

function UnavailableState({
  message,
  onRetry,
}) {
  return (
    <div className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.03] px-6 py-16 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-400">
        <AlertCircle className="h-6 w-6" />
      </div>

      <h2 className="mt-5 text-lg font-black">
        Tribe is currently unavailable
      </h2>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-600">
        {message}
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-500"
      >
        <RefreshCw className="h-4 w-4" />
        Try Again
      </button>
    </div>
  );
}


/* ============================================================
   PAGINATION
============================================================ */

function Pagination({
  page,
  hasNext,
  hasPrevious,
  onPrevious,
  onNext,
}) {
  return (
    <div className="mt-8 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.02] p-3">
      <button
        type="button"
        onClick={onPrevious}
        disabled={!hasPrevious}
        className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-400 transition hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
      >
        <ChevronLeft className="h-4 w-4" />
        Previous
      </button>

      <span className="text-xs font-bold uppercase tracking-wider text-gray-600">
        Page {page}
      </span>

      <button
        type="button"
        onClick={onNext}
        disabled={!hasNext}
        className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-gray-400 transition hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
      >
        Next
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function getPostKey(post, index) {
  return (
    post?.id ||
    post?.post_id ||
    post?.uuid ||
    post?.pk ||
    `tribe-post-${index}`
  );
}