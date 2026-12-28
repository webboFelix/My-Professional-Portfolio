"use client";

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import api from "@/lib/api";

export interface Stats {
  posts: number;
  labs: number;
  projects: number;
  videos: number;
  contacts: number;
}

interface StatsContextValue {
  stats: Stats;
  loading: boolean;
  error: boolean;
  contentTotal: number;
  unreadContacts: number | null;
  refresh: () => void;
}

const empty: Stats = {
  posts: 0,
  labs: 0,
  projects: 0,
  videos: 0,
  contacts: 0,
};

const StatsContext = createContext<StatsContextValue | null>(null);

export function StatsProvider({ children }: { children: ReactNode }) {
  const [stats, setStats] = useState<Stats>(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [unreadContacts, setUnreadContacts] = useState<number | null>(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await api.get("/stats");
      setStats({
        posts: res.data.posts ?? 0,
        labs: res.data.labs ?? 0,
        projects: res.data.projects ?? 0,
        videos: res.data.videos ?? 0,
        contacts: res.data.contacts ?? 0,
      });
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }

    try {
      const res = await api.get("/contacts");
      if (!Array.isArray(res.data)) {
        throw new TypeError("The contacts endpoint returned an invalid response.");
      }
      setUnreadContacts(
        res.data.filter((contact: { read?: boolean }) => !contact.read).length,
      );
    } catch {
      setUnreadContacts(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const loadInitialStats = async () => {
      const [statsResult, contactsResult] = await Promise.allSettled([
        api.get("/stats"),
        api.get("/contacts"),
      ]);
      if (!active) return;

      if (statsResult.status === "fulfilled") {
        setStats({
          posts: statsResult.value.data.posts ?? 0,
          labs: statsResult.value.data.labs ?? 0,
          projects: statsResult.value.data.projects ?? 0,
          videos: statsResult.value.data.videos ?? 0,
          contacts: statsResult.value.data.contacts ?? 0,
        });
        setError(false);
      } else {
        setError(true);
      }

      if (
        contactsResult.status === "fulfilled" &&
        Array.isArray(contactsResult.value.data)
      ) {
        setUnreadContacts(
          contactsResult.value.data.filter(
            (contact: { read?: boolean }) => !contact.read,
          ).length,
        );
      } else {
        setUnreadContacts(null);
      }
      setLoading(false);
    };

    void loadInitialStats();
    return () => {
      active = false;
    };
  }, []);

  const contentTotal =
    stats.posts + stats.labs + stats.projects + stats.videos;

  return (
    <StatsContext.Provider
      value={{
        stats,
        loading,
        error,
        contentTotal,
        unreadContacts,
        refresh: fetchStats,
      }}
    >
      {children}
    </StatsContext.Provider>
  );
}

export function useStats() {
  const ctx = useContext(StatsContext);
  if (!ctx) throw new Error("useStats must be used within StatsProvider");
  return ctx;
}
