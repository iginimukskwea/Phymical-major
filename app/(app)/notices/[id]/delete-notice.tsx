"use client";

import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteNotice } from "../actions";
import { Button } from "@/components/ui/button";

export function DeleteNotice({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  // 削除後の遷移先をあらかじめ温めておく
  useEffect(() => {
    router.prefetch("/notices");
  }, [router]);

  return (
    <Button
      variant="danger"
      size="sm"
      disabled={pending}
      onClick={() => {
        if (!confirm("このお知らせを削除しますか？")) return;
        startTransition(async () => {
          await deleteNotice(id);
          router.push("/notices");
        });
      }}
    >
      <Trash2 className="pointer-events-none size-4" strokeWidth={1.75} />
      {pending ? "削除中…" : "削除"}
    </Button>
  );
}
