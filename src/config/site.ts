/**
 * ─────────────────────────────────────────────────────────────
 *  ANZA SITE CONFIGURATION
 *  This is the only file you need to edit for routine updates.
 * ─────────────────────────────────────────────────────────────
 *
 *  luaScript
 *    The exact text shown in the "Click to Get Script" popup and
 *    copied by the "Copy Script" button. It is rendered as plain
 *    text (never as HTML) and is never executed, fetched or
 *    modified by the website.
 *
 *    Paste your script between the backticks below. If your script
 *    itself contains a backtick (`) or the sequence ${, escape them
 *    as \` and \${ respectively.
 *
 *    Do NOT put passwords, API keys, tokens or any other secret in
 *    this file: everything here is published to the public website.
 *
 *  socials
 *    Official social links shown in the footer. Leave the array
 *    empty to show none. Only add URLs you own and have verified.
 *    Example:
 *      { label: 'YouTube', url: 'https://www.youtube.com/@your-channel' },
 */

export interface SocialLink {
  /** Visible link text, e.g. "YouTube" */
  label: string;
  /** Full https:// URL */
  url: string;
}

export interface SiteConfig {
  brand: string;
  gameTitle: string;
  luaScript: string;
  socials: SocialLink[];
}

export const site: SiteConfig = {
  brand: 'Anza',

  gameTitle: 'Anime Pixel Legends',

  luaScript: `-- Anime Pixel Legends
-- Placeholder script provided by Anza.
-- Replace this text with your authorized script in src/config/site.ts

local message = "Thanks for Trusting Anza"
print(message)`,

  socials: [],
};
