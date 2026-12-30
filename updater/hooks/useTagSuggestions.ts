"use client";

import { useEffect, useState } from "react";
import { listAll } from "@/lib/api";

interface StringArrayRecord {
  [key: string]: unknown;
}

export function useArraySuggestions(path: string, field: string) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void listAll(path)
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new TypeError("The tag suggestion response must be an array.");
        }
        const values = data.flatMap((record: StringArrayRecord) =>
          Array.isArray(record[field])
            ? record[field].filter(
                (tag: unknown): tag is string =>
                  typeof tag === "string" && Boolean(tag.trim()),
              )
            : [],
        );
        if (active) {
          setSuggestions([...new Set(values)].sort((left, right) =>
            left.localeCompare(right),
          ));
          setError("");
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Saved tag suggestions could not be loaded.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [field, path]);

  return { suggestions, error };
}

export function useTagSuggestions(path: string) {
  return useArraySuggestions(path, "tags");
}
