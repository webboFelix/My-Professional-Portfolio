import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { type Lab } from "../api";
import { getFromCache, saveToCache } from "../cacheUtils";
import { newestFirst } from "../utils";

interface LabsState {
  items: Lab[];
  loading: boolean;
  error: string | null;
  lastFetched: number | null;
}

const initialState: LabsState = {
  items: [],
  loading: false,
  error: null,
  lastFetched: null,
};

const CACHE_KEY = "portfolio_cache_labs";

// Normalize backend lab to frontend interface
function normalizeLab(raw: any): Lab {
  return {
    id: raw.$id || raw.id,
    slug: raw.slug || raw.$id || raw.id,
    title: raw.title,
    description: raw.description || raw.content || "",
    writeUp: raw.writeUp || "",
    writeUpPreview: raw.writeUpPreview || "",
    difficulty: raw.difficulty || "Medium",
    category: raw.category || raw.platform || "General",
    status: raw.status || (raw.published ? "active" : "draft"),
    published: raw.published === true,
    tools: raw.tools || [],
    url: raw.url || raw.link,
    coverImage: raw.coverImage,
    createdAt: raw.date || raw.createdAt || new Date().toISOString(),
  };
}

export const fetchLabs = createAsyncThunk(
  "labs/fetchLabs",
  async (_, { rejectWithValue }) => {
    try {
      // Try to get from cache first
      const cached = getFromCache<Lab[]>(CACHE_KEY);
      if (cached) {
        return newestFirst(cached);
      }

      // If not in cache, fetch from backend
      const response = await api.get<any[]>("/api/labs");
      const normalized = response.data.map(normalizeLab);

      // Save to cache
      saveToCache(CACHE_KEY, normalized);

      return newestFirst(normalized);
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  },
);

export const fetchLabById = createAsyncThunk(
  "labs/fetchLabById",
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await api.get<any>(`/api/labs/id/${id}`);
      return normalizeLab(response.data);
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  },
);

export const fetchLabBySlug = createAsyncThunk(
  "labs/fetchLabBySlug",
  async (slug: string, { rejectWithValue }) => {
    try {
      const response = await api.get<any>(`/api/labs/${encodeURIComponent(slug)}`);
      return normalizeLab(response.data);
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  },
);

const labsSlice = createSlice({
  name: "labs",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLabs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLabs.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
        state.lastFetched = Date.now();
      })
      .addCase(fetchLabs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchLabById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLabById.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.items.findIndex((l) => l.id === action.payload.id);
        if (index >= 0) {
          state.items[index] = action.payload;
        } else {
          state.items.unshift(action.payload);
        }
        // Update cache with new items
        saveToCache(CACHE_KEY, newestFirst(state.items));
      })
      .addCase(fetchLabById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchLabBySlug.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLabBySlug.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.items.findIndex((lab) => lab.id === action.payload.id);
        if (index >= 0) {
          state.items[index] = action.payload;
        } else {
          state.items.unshift(action.payload);
        }
        saveToCache(CACHE_KEY, newestFirst(state.items));
      })
      .addCase(fetchLabBySlug.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError } = labsSlice.actions;
export default labsSlice.reducer;
