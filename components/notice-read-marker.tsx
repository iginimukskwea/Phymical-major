"use client";

import { useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { markNoticeAsRead } from "@/app/(app)/notices/actions";

export function NoticeReadMarker() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = typeof params?.id === "string" ? params.id : "";
  const markedRef = useRef("");

  useEffect(() => {
    if (!id || markedRef.current === id) return;
    markedRef.current = id;
    void markNoticeAsRead(id).then(() => {
      router.refresh();
    });
  }, [id, router]);

  return null;
}