export type VideoSource = {
  kind: "iframe" | "file" | "external";
  src: string;
  originalUrl: string;
  posterUrl?: string;
  posterFallbackUrl?: string;
};

export function getHostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "sumber video";
  }
}

function extractYouTubeId(url: string): string | null {
  const trimmed = url.trim();

  if (/^[\w-]{11}$/.test(trimmed)) return trimmed;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      return parsed.pathname.split("/")[1] || null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const fromQuery = parsed.searchParams.get("v");
      if (fromQuery) return fromQuery;

      const match = parsed.pathname.match(/\/(embed|shorts|live)\/([^/?#]+)/);
      if (match) return match[2];
    }

    return null;
  } catch {
    return null;
  }
}

function extractVimeoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith("vimeo.com")) return null;

    const match = parsed.pathname.match(/(\d+)\/?$/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

function extractDailymotionId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");

    if (host === "dai.ly") {
      return parsed.pathname.split("/")[1] || null;
    }

    if (host === "dailymotion.com" || host === "m.dailymotion.com") {
      const match = parsed.pathname.match(/\/video\/([^/?#]+)/);
      return match ? match[1] : null;
    }

    return null;
  } catch {
    return null;
  }
}

function extractGoogleDriveId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.replace(/^www\./, "") !== "drive.google.com") return null;

    const pathMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
    return pathMatch?.[1] ?? parsed.searchParams.get("id");
  } catch {
    return null;
  }
}

function extractLoomId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith("loom.com")) return null;

    return parsed.pathname.match(/(?:share|embed)\/([A-Za-z0-9]+)/)?.[1] ?? null;
  } catch {
    return null;
  }
}

function extractStreamableId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith("streamable.com")) return null;

    return parsed.pathname.match(/^\/(?:e\/)?([A-Za-z0-9]+)/)?.[1] ?? null;
  } catch {
    return null;
  }
}

function extractTikTokId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith("tiktok.com")) return null;

    return parsed.pathname.match(/\/video\/(\d+)/)?.[1] ?? null;
  } catch {
    return null;
  }
}

function extractInstagramEmbed(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith("instagram.com")) return null;

    const match = parsed.pathname.match(/\/(p|reel|tv)\/([^/?#]+)/);
    return match
      ? `https://www.instagram.com/${match[1]}/${match[2]}/embed/`
      : null;
  } catch {
    return null;
  }
}

function extractWistiaId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith("wistia.com") && !parsed.hostname.endsWith("wistia.net")) {
      return null;
    }

    return parsed.pathname.match(/\/(?:medias|embed\/iframe)\/([A-Za-z0-9]+)/)?.[1] ?? null;
  } catch {
    return null;
  }
}

function getArchiveEntry(url: string): { id: string; file?: string } | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host !== "archive.org") return null;

    const details = parsed.pathname.match(/^\/details\/([^/?#]+)/);
    if (details) return { id: details[1] };

    const download = parsed.pathname.match(/^\/download\/([^/?#]+)\/(.+)$/);
    if (download) return { id: download[1], file: decodeURIComponent(download[2]) };

    return null;
  } catch {
    return null;
  }
}

function getFacebookEmbed(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host !== "facebook.com" && host !== "fb.watch") return null;

    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false`;
  } catch {
    return null;
  }
}

export function resolveVideoSource(url: string, embedOverride?: string): VideoSource | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  if (embedOverride?.trim()) {
    return { kind: "iframe", src: embedOverride.trim(), originalUrl: trimmed };
  }

  const youtubeId = extractYouTubeId(trimmed);
  if (youtubeId) {
    return {
      kind: "iframe",
      src: `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`,
      originalUrl: trimmed,
      posterUrl: `https://i.ytimg.com/vi/${youtubeId}/maxresdefault.jpg`,
      posterFallbackUrl: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`
    };
  }

  const vimeoId = extractVimeoId(trimmed);
  if (vimeoId) {
    return {
      kind: "iframe",
      src: `https://player.vimeo.com/video/${vimeoId}?autoplay=1`,
      originalUrl: trimmed
    };
  }

  const dailymotionId = extractDailymotionId(trimmed);
  if (dailymotionId) {
    return {
      kind: "iframe",
      src: `https://www.dailymotion.com/embed/video/${dailymotionId}?autoplay=1`,
      originalUrl: trimmed
    };
  }

  const driveId = extractGoogleDriveId(trimmed);
  if (driveId) {
    return {
      kind: "iframe",
      src: `https://drive.google.com/file/d/${driveId}/preview`,
      originalUrl: trimmed
    };
  }

  const loomId = extractLoomId(trimmed);
  if (loomId) {
    return {
      kind: "iframe",
      src: `https://www.loom.com/embed/${loomId}`,
      originalUrl: trimmed
    };
  }

  const streamableId = extractStreamableId(trimmed);
  if (streamableId) {
    return {
      kind: "iframe",
      src: `https://streamable.com/e/${streamableId}`,
      originalUrl: trimmed
    };
  }

  const tiktokId = extractTikTokId(trimmed);
  if (tiktokId) {
    return {
      kind: "iframe",
      src: `https://www.tiktok.com/embed/v2/${tiktokId}`,
      originalUrl: trimmed
    };
  }

  const instagramEmbed = extractInstagramEmbed(trimmed);
  if (instagramEmbed) {
    return { kind: "iframe", src: instagramEmbed, originalUrl: trimmed };
  }

  const facebookEmbed = getFacebookEmbed(trimmed);
  if (facebookEmbed) {
    return { kind: "iframe", src: facebookEmbed, originalUrl: trimmed };
  }

  const wistiaId = extractWistiaId(trimmed);
  if (wistiaId) {
    return {
      kind: "iframe",
      src: `https://fast.wistia.net/embed/iframe/${wistiaId}`,
      originalUrl: trimmed
    };
  }

  const archiveEntry = getArchiveEntry(trimmed);
  if (archiveEntry) {
    const posterUrl = `https://archive.org/services/img/${archiveEntry.id}`;

    if (!archiveEntry.file) {
      return {
        kind: "iframe",
        src: `https://archive.org/embed/${archiveEntry.id}?autoplay=1`,
        originalUrl: trimmed,
        posterUrl
      };
    }

    if (/\.(mp4|webm|ogg|ogv|m4v|mov)$/i.test(archiveEntry.file)) {
      return { kind: "file", src: trimmed, originalUrl: trimmed, posterUrl };
    }
  }

  if (/\.(mp4|webm|ogg|ogv|m4v|mov)(?:[?#].*)?$/i.test(trimmed)) {
    return { kind: "file", src: trimmed, originalUrl: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }

    const isEmbedPath =
      /\/(embed|player|iframe)(\/|$)/i.test(parsed.pathname) ||
      parsed.hostname.startsWith("player.") ||
      parsed.hostname.startsWith("iframe.");

    return {
      kind: isEmbedPath ? "iframe" : "external",
      src: trimmed,
      originalUrl: trimmed
    };
  } catch {
    return null;
  }
}
