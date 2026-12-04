export function isYouTubeUrl(value: string): boolean {
  return /^https?:\/\/(www\.)?(youtube\.com|youtu\.be|m\.youtube\.com)\//i.test(value);
}

/** 限定公開を含む YouTube URL を埋め込み用 URL に変換する。 */
export function youTubeEmbedUrl(value: string): string | null {
  try {
    const url = new URL(value);
    let id = "";

    if (url.hostname.includes("youtu.be")) {
      id = url.pathname.slice(1);
    } else if (url.pathname.startsWith("/shorts/")) {
      id = url.pathname.split("/")[2] ?? "";
    } else if (url.pathname.startsWith("/embed/")) {
      id = url.pathname.split("/")[2] ?? "";
    } else {
      id = url.searchParams.get("v") ?? "";
    }

    id = id.split(/[?&/]/)[0] ?? "";
    if (!/^[\w-]{11}$/.test(id)) return null;
    return `https://www.youtube-nocookie.com/embed/${id}`;
  } catch {
    return null;
  }
}
