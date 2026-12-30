/**
 * @typedef {{platform: string, href: string}} SocialShareLink
 */

/**
 * @param {{url: string, title: string, text: string}} options
 * @returns {SocialShareLink[]}
 */
export function createSocialShareLinks({ url, title, text }) {
  const message = text.trim() || title;
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(message);

  return [
    {
      platform: "WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(`${message} ${url}`)}`,
    },
    {
      platform: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    },
    {
      platform: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
    {
      platform: "Telegram",
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
    },
    {
      platform: "Email",
      href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${message}\n\n${url}`)}`,
    },
  ];
}
