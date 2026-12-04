import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getLearningContents } from "@/lib/queries";
import { youTubeEmbedUrl } from "@/lib/youtube";
import { LearningBoard } from "./learning-board";

export const metadata: Metadata = { title: "学習コンテンツ" };

export default async function LearningPage() {
  const [user, contents] = await Promise.all([requireUser(), getLearningContents()]);

  return (
    <LearningBoard
      contents={contents}
      isAdmin={user.role === "admin"}
      embeds={Object.fromEntries(
        contents.map((content) => [
          content.id,
          content.kind === "youtube" ? (youTubeEmbedUrl(content.youtube_url) ?? "") : "",
        ]),
      )}
    />
  );
}
