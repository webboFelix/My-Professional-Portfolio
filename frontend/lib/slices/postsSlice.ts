import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { type Post } from "../api";
import { getFromCache, saveToCache } from "../cacheUtils";
import { newestFirst } from "../utils";

interface PostsState {
  items: Post[];
  loading: boolean;
  error: string | null;
  lastFetched: number | null;
}

const initialState: PostsState = {
  items: [],
  loading: true,
  error: null,
  lastFetched: null,
};

const CACHE_KEY = "portfolio_cache_posts";

// Normalize backend post to frontend interface
function normalizePost(raw: any): Post {
  return {
    id: raw.$id || raw.id,
    title: raw.title,
    slug: raw.slug,
    excerpt: raw.excerpt || raw.description || "",
    content: raw.content || "",
    writeUp: raw.writeUp || "",
    writeUpPreview: raw.writeUpPreview || "",
    tags: raw.tags || [],
    publishedAt: raw.date || raw.publishedAt || new Date().toISOString(),
    published: raw.published === true,
    featured: raw.featured || false,
    coverImage: raw.coverImage || "",
  };
}

export const fetchPosts = createAsyncThunk(
  "posts/fetchPosts",
  async (_, { rejectWithValue }) => {
    try {
      // Try to get from cache first
      const cached = getFromCache<Post[]>(CACHE_KEY);
      if (cached) {
        return newestFirst(cached);
      }

      // If not in cache, fetch from backend
      const response = await api.get<any[]>("/api/posts");
      const normalized = response.data.map(normalizePost);

      // Save to cache
      saveToCache(CACHE_KEY, normalized);

      return newestFirst(normalized);
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  },
);

export const fetchPostById = createAsyncThunk(
  "posts/fetchPostById",
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await api.get<any>(`/api/posts/id/${id}`);
      return normalizePost(response.data);
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  },
);

export const fetchPostBySlug = createAsyncThunk(
  "posts/fetchPostBySlug",
  async (slug: string, { rejectWithValue }) => {
    try {
      const response = await api.get<any>(`/api/posts/${encodeURIComponent(slug)}`);
      return normalizePost(response.data);
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  },
);

const postsSlice = createSlice({
  name: "posts",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPosts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPosts.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
        state.lastFetched = Date.now();
      })
      .addCase(fetchPosts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchPostById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPostById.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.items.findIndex((p) => p.id === action.payload.id);
        if (index >= 0) {
          state.items[index] = action.payload;
        } else {
          state.items.unshift(action.payload);
        }
        // Update cache with new items
        saveToCache(CACHE_KEY, newestFirst(state.items));
      })
      .addCase(fetchPostById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchPostBySlug.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPostBySlug.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.items.findIndex((p) => p.id === action.payload.id);
        if (index >= 0) {
          state.items[index] = action.payload;
        } else {
          state.items.unshift(action.payload);
        }
        // Update cache with new items
        saveToCache(CACHE_KEY, newestFirst(state.items));
      })
      .addCase(fetchPostBySlug.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError } = postsSlice.actions;
export default postsSlice.reducer;
