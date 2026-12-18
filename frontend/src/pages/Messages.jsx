import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Mail,
  MailOpen,
  MessageSquare,
  RefreshCw,
  Search,
  User,
  X,
} from "lucide-react";

import api from "../services/api";
import AdminLayout from "../portfolio_admin/AdminLayout";

const ITEMS_PER_PAGE = 8;

export default function Messages() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedMessage, setSelectedMessage] = useState(null);

  const navigate = useNavigate();

  const fetchMessages = async () => {
    try {
      setRefreshing(true);

      const res = await api.get("/api/admin/messages");

      const data = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.messages)
          ? res.data.messages
          : [];

      setMessages(data);
    } catch (error) {
      console.error("Failed to load messages:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  useEffect(() => {
    const socketUrl = import.meta.env.VITE_API_URL;

    if (!socketUrl) {
      console.warn("VITE_API_URL is not configured.");
      return;
    }

    const socket = io(`${socketUrl}/admin`, {
      transports: ["websocket"],
    });

    socket.on("connect", () => {
      console.log("Connected to admin socket");
    });

    socket.on("new_message", (message) => {
      setMessages((prev) => {
        if (
          message?.id &&
          prev.some((item) => item.id === message.id)
        ) {
          return prev;
        }

        return [message, ...prev];
      });

      /*
       * New messages should immediately appear on page 1.
       */
      setCurrentPage(1);
    });

    socket.on("connect_error", (error) => {
      console.error("Admin socket error:", error);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const filteredMessages = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return messages;
    }

    return messages.filter((message) => {
      const name = message?.name?.toLowerCase() || "";
      const email = message?.email?.toLowerCase() || "";
      const content = message?.message?.toLowerCase() || "";

      return (
        name.includes(query) ||
        email.includes(query) ||
        content.includes(query)
      );
    });
  }, [messages, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredMessages.length / ITEMS_PER_PAGE)
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedMessages = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;

    return filteredMessages.slice(
      start,
      start + ITEMS_PER_PAGE
    );
  }, [filteredMessages, currentPage]);

  const startItem =
    filteredMessages.length === 0
      ? 0
      : (currentPage - 1) * ITEMS_PER_PAGE + 1;

  const endItem = Math.min(
    currentPage * ITEMS_PER_PAGE,
    filteredMessages.length
  );

  const formatDate = (date) => {
    if (!date) return "Unknown date";

    try {
      return new Date(date).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
    } catch {
      return "Unknown date";
    }
  };

  const formatShortDate = (date) => {
    if (!date) return "";

    try {
      return new Date(date).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "";
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="min-h-screen bg-[#080b12] px-4 py-6 md:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">

            <div className="mb-8">
              <div className="h-8 w-48 animate-pulse rounded-lg bg-white/[0.06]" />
              <div className="mt-3 h-4 w-72 animate-pulse rounded bg-white/[0.04]" />
            </div>

            <div className="rounded-2xl border border-white/[0.07] bg-[#0d1118]">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-4 border-b border-white/[0.05] p-5 last:border-0"
                >
                  <div className="h-10 w-10 animate-pulse rounded-full bg-white/[0.05]" />

                  <div className="flex-1">
                    <div className="h-3 w-40 animate-pulse rounded bg-white/[0.06]" />
                    <div className="mt-2 h-3 w-64 animate-pulse rounded bg-white/[0.04]" />
                  </div>
                </div>
              ))}
            </div>

          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#080b12] text-gray-100">

        <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 lg:px-8">

          {/* ======================================================
              HEADER
          ======================================================= */}

          <div className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">

            <div>
              <div className="mb-2 flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/10">
                  <MessageSquare
                    size={15}
                    className="text-indigo-400"
                  />
                </div>

                <span className="text-xs font-semibold uppercase tracking-[0.15em] text-gray-600">
                  Communication
                </span>
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-white">
                Contact Messages
              </h1>

              <p className="mt-2 text-sm text-gray-500">
                Manage messages and business inquiries received
                through the website.
              </p>
            </div>

            <button
              type="button"
              onClick={fetchMessages}
              disabled={refreshing}
              className="
                inline-flex items-center justify-center gap-2
                rounded-xl border border-white/[0.08]
                bg-white/[0.03]
                px-4 py-2.5
                text-sm font-medium text-gray-300
                transition
                hover:bg-white/[0.07]
                hover:text-white
                disabled:opacity-50
              "
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />

              {refreshing ? "Refreshing..." : "Refresh"}
            </button>

          </div>

          {/* ======================================================
              SUMMARY
          ======================================================= */}

          <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">

            <SummaryCard
              icon={Mail}
              label="Total Messages"
              value={messages.length}
            />

            <SummaryCard
              icon={MessageSquare}
              label="Showing"
              value={filteredMessages.length}
            />

            <SummaryCard
              icon={User}
              label="Current Page"
              value={`${currentPage} / ${totalPages}`}
            />

          </div>

          {/* ======================================================
              SEARCH
          ======================================================= */}

          <div className="mb-5 flex flex-col gap-3 sm:flex-row">

            <div className="relative flex-1">

              <Search
                size={17}
                className="
                  pointer-events-none
                  absolute left-4 top-1/2
                  -translate-y-1/2
                  text-gray-600
                "
              />

              <input
                type="text"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search by name, email or message..."
                className="
                  w-full rounded-xl
                  border border-white/[0.07]
                  bg-[#0d1118]
                  py-3 pl-11 pr-10
                  text-sm text-white
                  placeholder:text-gray-600
                  outline-none
                  transition
                  focus:border-indigo-500/40
                  focus:ring-2
                  focus:ring-indigo-500/10
                "
              />

              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCurrentPage(1);
                  }}
                  className="
                    absolute right-3 top-1/2
                    -translate-y-1/2
                    rounded-lg p-1.5
                    text-gray-600
                    transition
                    hover:bg-white/[0.05]
                    hover:text-gray-300
                  "
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}

            </div>

          </div>

          {/* ======================================================
              MESSAGE LIST
          ======================================================= */}

          <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0d1118]">

            {/* List Header */}

            <div className="
              hidden border-b border-white/[0.06]
              px-5 py-3
              text-[10px] font-semibold uppercase
              tracking-[0.15em] text-gray-600
              md:grid md:grid-cols-[2fr_1fr_100px]
            ">
              <span>Message</span>
              <span>Email</span>
              <span className="text-right">Received</span>
            </div>

            {paginatedMessages.length === 0 ? (
              <EmptyMessages search={search} />
            ) : (
              <div className="divide-y divide-white/[0.06]">

                {paginatedMessages.map((message) => (
                  <MessageRow
                    key={message.id}
                    message={message}
                    onClick={() => setSelectedMessage(message)}
                    formatDate={formatDate}
                    formatShortDate={formatShortDate}
                  />
                ))}

              </div>
            )}

          </div>

          {/* ======================================================
              PAGINATION
          ======================================================= */}

          {filteredMessages.length > 0 && (
            <div className="
              mt-5 flex flex-col gap-4
              sm:flex-row sm:items-center
              sm:justify-between
            ">

              <p className="text-xs text-gray-600">
                Showing{" "}
                <span className="text-gray-400">
                  {startItem}
                </span>{" "}
                to{" "}
                <span className="text-gray-400">
                  {endItem}
                </span>{" "}
                of{" "}
                <span className="text-gray-400">
                  {filteredMessages.length}
                </span>{" "}
                messages
              </p>

              <div className="flex items-center gap-2">

                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.max(1, page - 1)
                    )
                  }
                  className="
                    flex h-9 w-9 items-center
                    justify-center rounded-lg
                    border border-white/[0.07]
                    bg-white/[0.02]
                    text-gray-400
                    transition
                    hover:bg-white/[0.06]
                    hover:text-white
                    disabled:cursor-not-allowed
                    disabled:opacity-30
                  "
                  aria-label="Previous page"
                >
                  <ChevronLeft size={17} />
                </button>

                <PaginationNumbers
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.min(totalPages, page + 1)
                    )
                  }
                  className="
                    flex h-9 w-9 items-center
                    justify-center rounded-lg
                    border border-white/[0.07]
                    bg-white/[0.02]
                    text-gray-400
                    transition
                    hover:bg-white/[0.06]
                    hover:text-white
                    disabled:cursor-not-allowed
                    disabled:opacity-30
                  "
                  aria-label="Next page"
                >
                  <ChevronRight size={17} />
                </button>

              </div>

            </div>
          )}

          {/* Back */}

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="
              mt-7 inline-flex items-center gap-2
              text-sm text-gray-500
              transition hover:text-white
            "
          >
            <ArrowLeft size={16} />
            Back
          </button>

        </div>
      </div>

      {/* ==========================================================
          MESSAGE MODAL
      =========================================================== */}

      {selectedMessage && (
        <MessageModal
          message={selectedMessage}
          onClose={() => setSelectedMessage(null)}
          formatDate={formatDate}
        />
      )}

    </AdminLayout>
  );
}

/* ================================================================
   SUMMARY CARD
================================================================ */

function SummaryCard({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="
      flex items-center gap-3
      rounded-xl
      border border-white/[0.07]
      bg-[#0d1118]
      p-4
    ">
      <div className="
        flex h-9 w-9 shrink-0
        items-center justify-center
        rounded-lg
        bg-indigo-500/10
        text-indigo-400
      ">
        <Icon size={17} />
      </div>

      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-600">
          {label}
        </p>

        <p className="mt-0.5 text-lg font-bold text-white">
          {value}
        </p>
      </div>
    </div>
  );
}

/* ================================================================
   MESSAGE ROW
================================================================ */

function MessageRow({
  message,
  onClick,
  formatDate,
  formatShortDate,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="
        group flex w-full
        flex-col gap-3
        px-5 py-4
        text-left
        transition
        hover:bg-white/[0.025]
        md:grid md:grid-cols-[2fr_1fr_100px]
        md:items-center
      "
    >
      {/* Sender + Message */}

      <div className="flex min-w-0 items-start gap-3">

        <div className="
          mt-0.5 flex h-9 w-9
          shrink-0 items-center
          justify-center rounded-full
          bg-indigo-500/10
          text-indigo-400
        ">
          <Mail size={16} />
        </div>

        <div className="min-w-0">

          <div className="flex items-center gap-2">
            <p className="
              truncate text-sm
              font-semibold text-white
            ">
              {message.name || "Unknown sender"}
            </p>
          </div>

          <p className="
            mt-1 overflow-hidden
            text-xs text-gray-500
            line-clamp-2
          ">
            {message.message || "No message content"}
          </p>

        </div>

      </div>

      {/* Email */}

      <div className="pl-12 md:pl-0">
        <p className="
          truncate text-xs
          text-indigo-400/80
        ">
          {message.email || "No email"}
        </p>

        {/* Mobile date */}

        <p className="mt-1 text-[10px] text-gray-600 md:hidden">
          {formatDate(message.created_at)}
        </p>
      </div>

      {/* Date */}

      <div className="hidden text-right md:block">
        <p className="text-[11px] text-gray-500">
          {formatShortDate(message.created_at)}
        </p>

        <span className="
          mt-1 inline-block
          text-[10px] text-gray-700
        ">
          View
        </span>
      </div>

    </button>
  );
}

/* ================================================================
   PAGINATION NUMBERS
================================================================ */

function PaginationNumbers({
  currentPage,
  totalPages,
  onPageChange,
}) {
  const pages = [];

  if (totalPages <= 5) {
    for (let i = 1; i <= totalPages; i++) {
      pages.push(i);
    }
  } else {
    pages.push(1);

    if (currentPage > 3) {
      pages.push("...");
    }

    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (currentPage < totalPages - 2) {
      pages.push("...");
    }

    pages.push(totalPages);
  }

  return (
    <div className="flex items-center gap-1">

      {pages.map((page, index) =>
        page === "..." ? (
          <span
            key={`ellipsis-${index}`}
            className="px-1.5 text-xs text-gray-700"
          >
            ...
          </span>
        ) : (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={`
              flex h-9 min-w-9
              items-center justify-center
              rounded-lg px-2
              text-xs font-medium
              transition
              ${
                currentPage === page
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20"
                  : "text-gray-500 hover:bg-white/[0.06] hover:text-white"
              }
            `}
          >
            {page}
          </button>
        )
      )}

    </div>
  );
}

/* ================================================================
   EMPTY STATE
================================================================ */

function EmptyMessages({ search }) {
  return (
    <div className="
      flex min-h-[300px]
      flex-col items-center
      justify-center px-6
      text-center
    ">
      <div className="
        mb-4 flex h-12 w-12
        items-center justify-center
        rounded-2xl
        bg-white/[0.04]
        text-gray-600
      ">
        {search ? (
          <Search size={21} />
        ) : (
          <MailOpen size={21} />
        )}
      </div>

      <h3 className="text-sm font-semibold text-gray-300">
        {search
          ? "No messages found"
          : "No messages yet"}
      </h3>

      <p className="
        mt-1 max-w-sm
        text-xs leading-5 text-gray-600
      ">
        {search
          ? "Try searching with another name, email address or keyword."
          : "Messages submitted through the website contact form will appear here."}
      </p>
    </div>
  );
}

/* ================================================================
   MESSAGE MODAL
================================================================ */

function MessageModal({
  message,
  onClose,
  formatDate,
}) {
  return (
    <div
      className="
        fixed inset-0 z-[100]
        flex items-center justify-center
        bg-black/70 p-4
        backdrop-blur-sm
      "
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="
        w-full max-w-2xl
        overflow-hidden
        rounded-2xl
        border border-white/[0.08]
        bg-[#0d1118]
        shadow-2xl
      ">

        {/* Modal header */}

        <div className="
          flex items-center justify-between
          border-b border-white/[0.07]
          px-5 py-4
        ">
          <div className="flex items-center gap-3">

            <div className="
              flex h-10 w-10
              items-center justify-center
              rounded-xl
              bg-indigo-500/10
              text-indigo-400
            ">
              <MessageSquare size={18} />
            </div>

            <div>
              <h2 className="text-sm font-semibold text-white">
                Contact Message
              </h2>

              <p className="text-[11px] text-gray-600">
                Received{" "}
                {formatDate(message.created_at)}
              </p>
            </div>

          </div>

          <button
            type="button"
            onClick={onClose}
            className="
              rounded-lg p-2
              text-gray-500
              transition
              hover:bg-white/[0.06]
              hover:text-white
            "
            aria-label="Close message"
          >
            <X size={18} />
          </button>
        </div>

        {/* Sender */}

        <div className="border-b border-white/[0.07] p-5">

          <div className="flex items-center gap-3">

            <div className="
              flex h-11 w-11
              items-center justify-center
              rounded-full
              bg-white/[0.05]
              text-gray-400
            ">
              <User size={19} />
            </div>

            <div className="min-w-0">

              <p className="text-sm font-semibold text-white">
                {message.name || "Unknown sender"}
              </p>

              {message.email ? (
                <a
                  href={`mailto:${message.email}`}
                  className="
                    mt-0.5 block
                    truncate text-xs
                    text-indigo-400
                    transition
                    hover:text-indigo-300
                  "
                >
                  {message.email}
                </a>
              ) : (
                <p className="mt-0.5 text-xs text-gray-600">
                  No email address provided
                </p>
              )}

            </div>

          </div>

        </div>

        {/* Message body */}

        <div className="max-h-[50vh] overflow-y-auto p-5">

          <p className="
            whitespace-pre-wrap
            text-sm leading-7
            text-gray-300
          ">
            {message.message || "No message content."}
          </p>

        </div>

        {/* Footer */}

        <div className="
          flex items-center justify-between
          gap-3
          border-t border-white/[0.07]
          bg-white/[0.015]
          px-5 py-4
        ">

          <span className="text-[10px] text-gray-600">
            Message ID: {message.id ?? "N/A"}
          </span>

          {message.email && (
            <a
              href={`mailto:${message.email}`}
              className="
                inline-flex items-center gap-2
                rounded-xl
                bg-indigo-600
                px-4 py-2.5
                text-xs font-semibold
                text-white
                transition
                hover:bg-indigo-500
              "
            >
              <Mail size={15} />
              Reply by Email
            </a>
          )}

        </div>

      </div>
    </div>
  );
}