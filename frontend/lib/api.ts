import axios from "axios";
import { publicApiErrorMessage } from "./publicApiError";

const api = axios.create({
  baseURL: "",
  timeout: 60000, // 60 second timeout like updater
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isCancel(error)) {
      return Promise.reject(new Error("Request cancelled."));
    }

    const status = axios.isAxiosError(error)
      ? error.response?.status
      : undefined;
    return Promise.reject(new Error(publicApiErrorMessage(status)));
  },
);

export interface Post {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content?: string;
  writeUp?: string;
  writeUpPreview?: string;
  tags: string[];
  publishedAt: string;
  published?: boolean;
  featured?: boolean;
  coverImage?: string;
}

export interface Lab {
  id: string;
  slug: string;
  title: string;
  description?: string;
  writeUp?: string;
  writeUpPreview?: string;
  difficulty: string;
  category: string;
  status: string;
  published?: boolean;
  tools: string[];
  url?: string;
  coverImage?: string;
  createdAt: string;
}

export interface Project {
  id: string;
  title: string;
  description?: string;
  writeUp?: string;
  writeUpPreview?: string;
  techStack: string[];
  githubUrl?: string;
  liveUrl?: string;
  coverImage?: string;
  category: string;
  featured?: boolean;
  createdAt: string;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: string;
  source: string;
  message: string;
}

export interface Video {
  id: string;
  slug: string;
  title: string;
  description: string;
  url: string;
  thumbnail?: string;
  duration?: number;
  category?: string;
  tags?: string[];
  createdAt: string;
}

export interface Stats {
  totalPosts: number;
  totalProjects: number;
  totalLabs: number;
  totalViews?: number;
}

export const TIMELINE = [
  { year: "2026", event: "Cloud and Network Security & VAPT" },
  { year: "2025", event: "Web app pentesting focus — OWASP labs" },
  { year: "2024", event: "Cybersecurity Research & Development" },
  { year: "2023", event: "Web Development & Cybersecurity Foundation" },
];

export default api;
