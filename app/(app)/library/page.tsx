import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getLibraryFiles, getLibraryFolders } from "@/lib/queries";
import { LibraryBoard } from "./library-board";

export const metadata: Metadata = { title: "ライブラリー" };

export default async function LibraryPage() {
  const user = await requireUser();
  const [folders, files] = await Promise.all([
    getLibraryFolders(),
    getLibraryFiles(),
  ]);

  return (
    <LibraryBoard
      folders={folders}
      files={files}
      readOnly={user.role === "guest"}
      isAdmin={user.role === "admin"}
      userId={user.id}
    />
  );
}
