
"use client";

import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  ExternalLink,
  Filter,
  Globe2,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";

import { backend, isBackendConfigured } from "@/lib/backend";
import type { Bookmark as BookmarkRow } from "@/types/bookmark";

type SessionUser = {
  id: string;
  email?: string;
  name?: string;
};

const palette = [
  "#e9f1e9",
  "#f4eee3",
  "#e9eef6",
  "#f4e9eb",
  "#e9eff0",
];

export function Dashboard() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);
  const [rows, setRows] = useState<BookmarkRow[]>([]);

  const [query, setQuery] = useState("");
  const [tagFilter, setTagFilter] = useState("All bookmarks");

  const [modal, setModal] = useState(false);

  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");


  async function testUnauthorizedUpdate() {
    const { data, error } = await backend()
        .from("bookmarks")
        .update({ title: "UNAUTHORIZED_UPDATE_TEST" })
        .eq("id", "32403ce5-3bcf-44f7-8a4a-5ecd09dd8b43")
        .select();

    console.log("Preview unauthorized update:", { data, error });
  }

  async function testUnauthorizedDelete() {
    const { data, error } = await backend()
        .from("bookmarks")
        .delete()
        .eq("id", "32403ce5-3bcf-44f7-8a4a-5ecd09dd8b43")
        .select();

    console.log("Preview unauthorized delete:", { data, error });
  }

  async function testOwnerSpoofing() {
    const { data, error } = await backend()
        .from("bookmarks")
        .insert({
          owner_id: "mrEOz0tREyPBkAvmUbLYFtb6YMlnG1Io",
          title: "PREVIEW_OWNER_SPOOFING_TEST",
          url: "https://example.com/preview-security-test",
          notes: "Temporary preview RLS security test",
          tags: ["security"],
        })
        .select();

    console.log("Preview owner spoofing:", { data, error });
  }

  // Load bookmarks belonging to the currently authenticated user.
  // Database-level RLS determines which records are returned.
  const load = useCallback(async () => {
    if (!isBackendConfigured()) {
      setError(
          "Amplify backend is not configured. Run `aws amplifygen3 local run`."
      );
      return;
    }

    try {
      const { data, error: queryError } = await backend()
          .from("bookmarks")
          .select(
              "id, owner_id, title, url, notes, tags, created_at"
          )
          .order("created_at", { ascending: false });

      if (queryError) {
        setError(queryError.message);
        return;
      }

      setRows((data ?? []) as BookmarkRow[]);
    } catch (err) {
      setError(
          err instanceof Error
              ? err.message
              : "Could not load your bookmarks."
      );
    }
  }, []);

  // Restore the authenticated session when the dashboard opens.
  useEffect(() => {
    let active = true;

    async function init() {
      if (!isBackendConfigured()) {
        if (active) {
          setReady(true);
          setError(
              "Amplify backend is not configured. Run `aws amplifygen3 local run`."
          );
        }
        return;
      }

      try {
        const { data, error: sessionError } =
            await backend().auth.getSession();

        if (!active) return;

        if (sessionError) {
          setError(sessionError.message);
        }

        const session = data?.session;

        const currentUser = session?.user
            ? {
              id: session.user.id,
              email: session.user.email,
              name: session.user.name,
            }
            : null;

        setUser(currentUser);

        if (currentUser) {
          await load();
        }
      } catch (err) {
        if (active) {
          setError(
              err instanceof Error
                  ? err.message
                  : "Could not restore your session."
          );
        }
      } finally {
        if (active) {
          setReady(true);
        }
      }
    }

    void init();

    return () => {
      active = false;
    };
  }, [load]);

  // Collect all unique tags.
  const allTags = useMemo(
      () =>
          Array.from(
              new Set(rows.flatMap((row) => row.tags ?? []))
          ).sort(),
      [rows]
  );

  // Search and filter bookmarks.
  const visible = useMemo(() => {
    return rows.filter((row) => {
      const q = query.trim().toLowerCase();

      const matchesQuery =
          !q ||
          [
            row.title,
            row.url,
            row.notes ?? "",
            ...(row.tags ?? []),
          ].some((value) => value.toLowerCase().includes(q));

      const matchesTag =
          tagFilter === "All bookmarks" ||
          row.tags?.includes(tagFilter);

      return matchesQuery && matchesTag;
    });
  }, [rows, query, tagFilter]);

  // Add a bookmark.
  async function addBookmark(
      event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setNotice("");
    setSaving(true);

    if (!isBackendConfigured()) {
      setError("Backend unavailable.");
      setSaving(false);
      return;
    }

    try {
      const parsedUrl = new URL(url);

      if (!/^https?:$/.test(parsedUrl.protocol)) {
        throw new Error(
            "Only HTTP and HTTPS links are supported."
        );
      }

      const cleanTags = Array.from(
          new Set(
              tags
                  .split(",")
                  .map((tag) => tag.trim().replace(/^#/, ""))
                  .filter(Boolean)
          )
      );

      const { error: insertError } = await backend()
          .from("bookmarks")
          .insert({
            title: title.trim(),
            url: parsedUrl.toString(),
            notes: notes.trim() || null,
            tags: cleanTags,
          });

      if (insertError) {
        throw insertError;
      }

      setTitle("");
      setUrl("");
      setNotes("");
      setTags("");
      setModal(false);

      setNotice("Bookmark saved to your library.");

      await load();
    } catch (err) {
      setError(
          err instanceof Error
              ? err.message
              : "Could not save bookmark."
      );
    } finally {
      setSaving(false);
    }
  }

  // Delete a bookmark.
  async function removeBookmark(id: string) {
    if (!isBackendConfigured()) return;

    const confirmed = window.confirm(
        "Delete this bookmark? This cannot be undone."
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      const { error: deleteError } = await backend()
          .from("bookmarks")
          .delete()
          .eq("id", id);

      if (deleteError) {
        setError(deleteError.message);
        return;
      }

      setRows((current) =>
          current.filter((row) => row.id !== id)
      );

      setNotice("Bookmark deleted.");
    } catch (err) {
      setError(
          err instanceof Error
              ? err.message
              : "Could not delete bookmark."
      );
    }
  }

  // Sign out.
  async function signOut() {
    if (!isBackendConfigured()) return;

    setError("");
    setNotice("");

    try {
      const { error: signOutError } =
          await backend().auth.signOut();

      if (signOutError) {
        setError(signOutError.message);
        return;
      }

      setUser(null);
      setRows([]);
    } catch (err) {
      setError(
          err instanceof Error
              ? err.message
              : "Could not sign out."
      );
    }
  }

  // Loading state.
  if (!ready) {
    return (
        <div className="flex min-h-screen items-center justify-center text-sm text-[#77827c]">
          <span className="mr-3 h-2 w-2 animate-pulse rounded-full bg-[#176b4b]" />
          Opening your library…
        </div>
    );
  }

  // AuthScreen handles users who are not signed in.
  if (!user) return null;

  const initials = (
      user.name || user.email || "U"
  )
      .slice(0, 1)
      .toUpperCase();

  return (
      <div className="min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-20 border-b border-[#e8ece8] bg-white/90 backdrop-blur">
          <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-[#e9f1eb] p-2.5 text-[#176b4b]">
                <Bookmark size={19} />
              </div>

              <span className="text-lg font-semibold tracking-tight">
              team link
              <span className="text-[#176b4b]">.</span>
            </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2 rounded-full border border-[#e8ece8] px-3 py-2 sm:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e9f1eb] text-xs font-semibold text-[#176b4b]">
                {initials}
              </span>

                <span className="max-w-40 truncate text-xs font-medium text-[#52615a]">
                {user.name || user.email}
              </span>
              </div>

              <button
                  onClick={signOut}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[#68766e] hover:bg-[#f1f4f1]"
                  title="Sign out"
              >
                <LogOut size={16} />
                <span className="hidden sm:inline">
                Sign out
              </span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-5 py-9 sm:px-8 sm:py-12">
          {/* Page heading */}
          <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#eaf2ec] px-3 py-1.5 text-xs font-semibold text-[#176b4b]">
                <Sparkles size={13} />
                YOUR PERSONAL LIBRARY
              </div>

              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Keep the good stuff.
              </h1>

              <p className="mt-2 text-sm text-[#77827c]">
                A tidy home for links you want to come back to.
              </p>
            </div>

            <button
                onClick={() => {
                  setError("");
                  setModal(true);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#176b4b] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#10563b]"
            >
              <Plus size={17} />
              Add a bookmark
            </button>
          </div>


          <div className="mb-6 flex flex-wrap gap-3">
            <button
                onClick={testUnauthorizedUpdate}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white"
            >
              Test Unauthorized Update
            </button>

            <button
                onClick={testUnauthorizedDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white"
            >
              Test Unauthorized Delete
            </button>

            <button
                onClick={testOwnerSpoofing}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white"
            >
              Test Owner Spoofing
            </button>
          </div>


          {/* Error message */}
          {error && (
              <div
                  role="alert"
                  className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <span>{error}</span>

                <button
                    onClick={() => setError("")}
                    aria-label="Dismiss error"
                >
                  <X size={16} />
                </button>
              </div>
          )}

          {/* Success message */}
          {notice && (
              <div className="mb-5 flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <span className="flex items-center gap-2">
              <Check size={15} />
              {notice}
            </span>

                <button
                    onClick={() => setNotice("")}
                    aria-label="Dismiss notification"
                >
                  <X size={15} />
                </button>
              </div>
          )}

          {/* Summary cards */}
          <div className="mb-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#e8ece8] bg-white p-5">
              <p className="text-xs font-medium text-[#849087]">
                SAVED LINKS
              </p>

              <p className="mt-2 text-3xl font-semibold tracking-tight">
                {rows.length}
              </p>
            </div>

            <div className="rounded-2xl border border-[#e8ece8] bg-white p-5">
              <p className="text-xs font-medium text-[#849087]">
                COLLECTIONS / TAGS
              </p>

              <p className="mt-2 text-3xl font-semibold tracking-tight">
                {allTags.length}
              </p>
            </div>

            <div className="rounded-2xl border border-[#e8ece8] bg-white p-5">
              <p className="text-xs font-medium text-[#849087]">
                VISIBILITY
              </p>

              <p className="mt-2 flex items-center gap-2 text-lg font-semibold">
                <ShieldCheck
                    size={19}
                    className="text-[#176b4b]"
                />
                Private to you
              </p>
            </div>
          </div>

          {/* Search and tag filter */}
          <div className="mb-5 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9aa39e]"
              />

              <input
                  value={query}
                  onChange={(event) =>
                      setQuery(event.target.value)
                  }
                  placeholder="Search titles, notes, URLs or tags…"
                  className="w-full rounded-xl border border-[#e5eae5] bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-[#176b4b]"
              />
            </div>

            <div className="relative sm:w-56">
              <Filter
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#849087]"
              />

              <select
                  value={tagFilter}
                  onChange={(event) =>
                      setTagFilter(event.target.value)
                  }
                  className="w-full appearance-none rounded-xl border border-[#e5eae5] bg-white py-3 pl-10 pr-9 text-sm text-[#52615a] outline-none focus:border-[#176b4b]"
              >
                <option>All bookmarks</option>

                {allTags.map((tag) => (
                    <option key={tag} value={tag}>
                      {tag}
                    </option>
                ))}
              </select>

              <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#849087]"
              />
            </div>
          </div>

          {/* Bookmark list heading */}
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              Your bookmarks
              <span className="ml-1 font-normal text-[#98a29b]">
              ({visible.length})
            </span>
            </h2>

            <span className="text-xs text-[#98a29b]">
            Newest first
          </span>
          </div>

          {/* Bookmark cards */}
          {visible.length ? (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visible.map((row, index) => (
                    <article
                        key={row.id}
                        className="group flex min-h-[220px] flex-col rounded-2xl border border-[#e7ebe7] bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#cbd9ce] hover:shadow-[0_12px_35px_-24px_rgba(20,60,46,.35)]"
                    >
                      <div className="mb-5 flex items-start justify-between">
                        <div
                            className="flex h-10 w-10 items-center justify-center rounded-xl"
                            style={{
                              background:
                                  palette[index % palette.length],
                            }}
                        >
                          <Globe2
                              size={18}
                              className="text-[#426b56]"
                          />
                        </div>

                        <div className="flex items-center gap-1">
                          <a
                              href={row.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="Open bookmark"
                              className="rounded-lg p-2 text-[#9aa39e] hover:bg-[#f1f4f1] hover:text-[#176b4b]"
                          >
                            <ExternalLink size={16} />
                          </a>

                          <button
                              onClick={() =>
                                  removeBookmark(row.id)
                              }
                              aria-label={`Delete ${row.title}`}
                              className="rounded-lg p-2 text-[#9aa39e] opacity-100 hover:bg-red-50 hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>

                      <h3 className="line-clamp-1 text-base font-semibold">
                        {row.title}
                      </h3>

                      <a
                          href={row.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 truncate text-xs text-[#176b4b] hover:underline"
                      >
                        {row.url.replace(/^https?:\/\//, "")}
                      </a>

                      {row.notes && (
                          <p className="mt-3 line-clamp-2 text-sm leading-6 text-[#77827c]">
                            {row.notes}
                          </p>
                      )}

                      <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
                        {(row.tags ?? []).map((tag) => (
                            <button
                                key={tag}
                                onClick={() => setTagFilter(tag)}
                                className="rounded-md bg-[#f1f4f1] px-2 py-1 text-[11px] font-medium text-[#607168] hover:bg-[#e5eee7]"
                            >
                              #{tag}
                            </button>
                        ))}

                        <span className="ml-auto text-[11px] text-[#a0aaa3]">
                    {new Date(
                        row.created_at
                    ).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                      </div>
                    </article>
                ))}
              </div>
          ) : (
              <div className="rounded-2xl border border-dashed border-[#dce4dd] bg-white px-6 py-16 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf2ec] text-[#176b4b]">
                  <Bookmark size={21} />
                </div>

                <h3 className="mt-4 font-semibold">
                  {rows.length
                      ? "No matches this time."
                      : "Your library starts here."}
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#849087]">
                  {rows.length
                      ? "Try another search or choose a different tag."
                      : "Save the tools, articles and resources you don't want to lose."}
                </p>

                {!rows.length && (
                    <button
                        onClick={() => setModal(true)}
                        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#176b4b] px-4 py-2.5 text-sm font-semibold text-white"
                    >
                      <Plus size={15} />
                      Save your first link
                    </button>
                )}
              </div>
          )}

          {/* Footer */}
          <footer className="mt-12 flex flex-col justify-between gap-2 border-t border-[#e7ebe7] pt-5 text-xs text-[#9aa39e] sm:flex-row">
            <span>Made for the links worth keeping.</span>

            <span className="flex items-center gap-1.5">
            <ShieldCheck size={13} />
            Protected by database-level row security
          </span>
          </footer>
        </main>

        {/* Add bookmark modal */}
        {modal && (
            <div
                className="fixed inset-0 z-40 flex items-center justify-center bg-[#10251c]/40 p-4 backdrop-blur-sm"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) {
                    setModal(false);
                  }
                }}
            >
              <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="add-title"
                  className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
              >
                <div className="mb-6 flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#176b4b]">
                      ADD TO YOUR LIBRARY
                    </p>

                    <h2
                        id="add-title"
                        className="mt-2 text-2xl font-semibold"
                    >
                      Save a good link.
                    </h2>
                  </div>

                  <button
                      onClick={() => setModal(false)}
                      aria-label="Close dialog"
                      className="rounded-lg p-2 text-[#849087] hover:bg-[#f1f4f1]"
                  >
                    <X size={18} />
                  </button>
                </div>

                <form
                    onSubmit={addBookmark}
                    className="space-y-4"
                >
                  <label className="block text-sm font-medium">
                    Title

                    <input
                        required
                        maxLength={180}
                        value={title}
                        onChange={(event) =>
                            setTitle(event.target.value)
                        }
                        placeholder="e.g. The ultimate TypeScript guide"
                        className="mt-2 w-full rounded-xl border border-[#e3e9e3] px-4 py-3 text-sm outline-none focus:border-[#176b4b]"
                    />
                  </label>

                  <label className="block text-sm font-medium">
                    URL

                    <input
                        required
                        type="url"
                        value={url}
                        onChange={(event) =>
                            setUrl(event.target.value)
                        }
                        placeholder="https://example.com"
                        className="mt-2 w-full rounded-xl border border-[#e3e9e3] px-4 py-3 text-sm outline-none focus:border-[#176b4b]"
                    />
                  </label>

                  <label className="block text-sm font-medium">
                    Notes{" "}
                    <span className="font-normal text-[#9aa39e]">
                  (optional)
                </span>

                    <textarea
                        rows={3}
                        maxLength={2000}
                        value={notes}
                        onChange={(event) =>
                            setNotes(event.target.value)
                        }
                        placeholder="Why is this worth keeping?"
                        className="mt-2 w-full resize-none rounded-xl border border-[#e3e9e3] px-4 py-3 text-sm outline-none focus:border-[#176b4b]"
                    />
                  </label>

                  <label className="block text-sm font-medium">
                    Tags{" "}
                    <span className="font-normal text-[#9aa39e]">
                  (comma separated)
                </span>

                    <div className="relative mt-2">
                      <Tag
                          size={15}
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9aa39e]"
                      />

                      <input
                          value={tags}
                          onChange={(event) =>
                              setTags(event.target.value)
                          }
                          placeholder="engineering, design, reading"
                          className="w-full rounded-xl border border-[#e3e9e3] py-3 pl-10 pr-4 text-sm outline-none focus:border-[#176b4b]"
                      />
                    </div>
                  </label>

                  {error && (
                      <p role="alert" className="text-sm text-red-600">
                        {error}
                      </p>
                  )}

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                        type="button"
                        onClick={() => setModal(false)}
                        className="rounded-xl border border-[#e3e9e3] px-4 py-3 text-sm font-medium text-[#66736b]"
                    >
                      Cancel
                    </button>

                    <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#176b4b] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
                    >
                      {saving ? "Saving…" : "Save bookmark"}
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                </form>
              </div>
            </div>
        )}
      </div>
  );
}
