import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import VideoDetailClient from "./VideoDetailClient";
import { createContentMetadata } from "@/lib/contentMetadata";
import { getPublicContent } from "@/lib/publicContent";
import { site } from "@/lib/site";

type PageProps = { params: { slug: string } };

async function getVideo(identifier: string) {
  return getPublicContent("video", identifier);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const video = await getVideo(params.slug);
  if (!video) {
    return {
      title: `Video not found | ${site.name}`,
      robots: { index: false, follow: false },
    };
  }
  const slug = video.slug || params.slug;
  return createContentMetadata(video, {
    kind: "video",
    canonicalPath: `/videos/${encodeURIComponent(slug)}`,
  });
}

export default async function VideoPage({ params }: PageProps) {
  const video = await getVideo(params.slug);
  if (!video) notFound();
  if (video.slug && video.slug !== params.slug) {
    redirect(`/videos/${encodeURIComponent(video.slug)}`);
  }
  return <VideoDetailClient slug={video.slug || params.slug} />;
}
