import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import PostDetailClient from "./PostDetailClient";
import { createContentMetadata } from "@/lib/contentMetadata";
import { getPublicContent } from "@/lib/publicContent";
import { site } from "@/lib/site";

type PageProps = { params: { slug: string } };

async function getPost(slug: string) {
  return getPublicContent("post", slug);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const post = await getPost(params.slug);
  if (!post) {
    return {
      title: `Post not found | ${site.name}`,
      robots: { index: false, follow: false },
    };
  }
  const slug = post.slug || params.slug;
  return createContentMetadata(post, {
    kind: "post",
    canonicalPath: `/posts/${encodeURIComponent(slug)}`,
  });
}

export default async function PostPage({ params }: PageProps) {
  const post = await getPost(params.slug);
  if (!post) notFound();
  if (post.slug && post.slug !== params.slug) {
    redirect(`/posts/${encodeURIComponent(post.slug)}`);
  }
  return <PostDetailClient params={params} />;
}
