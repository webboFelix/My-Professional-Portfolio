import assert from "node:assert/strict";
import { test } from "node:test";
import { createSocialShareLinks } from "./shareLinks.mjs";

test("social share links encode the canonical URL and message", () => {
  const links = createSocialShareLinks({
    url: "https://portfolio.example/posts/api-security?view=full",
    title: "API security & review",
    text: "Read this post",
  });
  const byPlatform = Object.fromEntries(
    links.map((link) => [link.platform, link.href]),
  );

  assert.equal(
    new URL(byPlatform.LinkedIn).searchParams.get("url"),
    "https://portfolio.example/posts/api-security?view=full",
  );
  assert.equal(
    new URL(byPlatform.Facebook).searchParams.get("u"),
    "https://portfolio.example/posts/api-security?view=full",
  );
  assert.equal(
    new URL(byPlatform.Telegram).searchParams.get("text"),
    "Read this post",
  );
  assert.equal(
    new URL(byPlatform.WhatsApp).searchParams.get("text"),
    "Read this post https://portfolio.example/posts/api-security?view=full",
  );
  assert.equal(
    new URL(byPlatform.Email).searchParams.get("subject"),
    "API security & review",
  );
});
