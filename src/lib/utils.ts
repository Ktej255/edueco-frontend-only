import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Validates if a URL is safe for redirection.
 * A URL is considered safe if it is:
 * 1. A relative path (starts with / but not //)
 * 2. On the same origin as the current page
 * 3. On a list of trusted external domains (e.g., payment providers, SSO IdPs)
 * 4. A safe protocol (tel:, mailto:, sms:)
 */
export function isValidRedirectUrl(url: string | null | undefined): boolean {
  if (!url) return false;

  // Allow relative URLs (but not // which can be protocol-relative)
  if (url.startsWith("/") && !url.startsWith("//")) {
    return true;
  }

  // Allow protocol-specific URIs for communication
  if (url.startsWith("tel:") || url.startsWith("mailto:") || url.startsWith("sms:")) {
    return true;
  }

  try {
    const parsedUrl = new URL(url);

    // Only allow http and https protocols for web redirects
    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      return false;
    }

    const allowedDomains = [
      "razorpay.com",
      "instamojo.com",
      "stripe.com",
      "okta.com",
      "microsoftonline.com",
      "google.com",
      "accounts.google.com",
    ];

    // Allow current origin if in browser
    if (typeof window !== "undefined" && parsedUrl.origin === window.location.origin) {
      return true;
    }

    // In development, allow localhost
    if (process.env.NODE_ENV === "development" && parsedUrl.hostname === "localhost") {
      return true;
    }

    const hostname = parsedUrl.hostname;
    return allowedDomains.some(
      (domain) => hostname === domain || hostname.endsWith("." + domain),
    );
  } catch (e) {
    return false;
  }
}

/**
 * Safely redirects to a URL after validation.
 */
export function safeRedirect(url: string | null | undefined, fallback: string = "/") {
  if (isValidRedirectUrl(url)) {
    window.location.href = url!;
  } else {
    console.error(`Blocked unsafe redirect to: ${url}`);
    window.location.href = fallback;
  }
}
