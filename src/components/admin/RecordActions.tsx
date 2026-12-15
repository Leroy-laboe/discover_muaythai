"use client";

import { useState, useTransition } from "react";
import { deleteDraft, moveContent, reviewProposal, type SaveState } from "@/app/admin/_actions/content";
import { deleteMedia } from "@/app/admin/_actions/media";
import type { Status } from "@/lib/admin/schema";
import { Message, buttonPlain, buttonQuiet, buttonRed } from "./ui";

/** Runs an action and keeps its answer. */
export function useAct() {
  const [state, setState] = useState<SaveState>(null);
  const [busy, start] = useTransition();
  const act = (run: () => Promise<SaveState>, ask?: string) => {
    if (ask && !confirm(ask)) return;
    start(async () => setState(await run()));
  };
  return { state, busy, act };
}

/** The steps that don't involve the form: approving what is in review, archiving, restoring, deleting. */
export function RecordActions({ type, id, version, status, canDelete, isApprover, canDeleteFile }: {
  type: string; id: string; version: string; status: Status; canDelete: boolean; isApprover: boolean; canDeleteFile: boolean;
}) {
  const { state, busy, act } = useAct();
  const isMedia = type === "media_assets";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3 empty:hidden">
        {status === "in_review" && isApprover && (
          <button type="button" disabled={busy} className={buttonRed} onClick={() => act(() => moveContent(type, id, "publish", version), "Approve and publish this? Your name is recorded as the approver.")}>
            Approve and publish
          </button>
        )}
        {status === "in_review" && (
          <button type="button" disabled={busy} className={buttonPlain} onClick={() => act(() => moveContent(type, id, "return", version))}>Return to draft</button>
        )}
        {status === "archived" && isApprover && (
          <button type="button" disabled={busy} className={buttonPlain} onClick={() => act(() => moveContent(type, id, "return", version))}>Restore as a draft</button>
        )}
        {status === "published" && isApprover && (
          <button type="button" disabled={busy} className={buttonPlain} onClick={() => act(() => moveContent(type, id, "archive", version), "Archive this? It will no longer be published.")}>
            Archive
          </button>
        )}
        {status === "draft" && canDelete && isApprover && (
          <button
            type="button" disabled={busy} className={buttonQuiet}
            onClick={() => act(() => (isMedia ? deleteMedia(id) : deleteDraft(type, id)), "Delete this for good? This can't be undone.")}
          >
            {isMedia ? "Delete file" : "Delete draft"}
          </button>
        )}
        {isMedia && status === "archived" && canDeleteFile && (
          <button type="button" disabled={busy} className={buttonQuiet} onClick={() => act(() => deleteMedia(id), "Delete the file itself for good? This can't be undone. Its record stays in the history.")}>
            Delete the file
          </button>
        )}
      </div>
      <Message state={state} />
    </div>
  );
}

export function ProposalButtons({ id, isApprover, isMine, isOutdated }: { id: string; isApprover: boolean; isMine: boolean; isOutdated: boolean }) {
  const { state, busy, act } = useAct();
  return (
    <div className="mt-4 space-y-3">
      <div className="flex flex-wrap gap-3">
        {isApprover && !isOutdated && (
          <button type="button" disabled={busy} className={buttonRed} onClick={() => act(() => reviewProposal(id, "approve"), "Apply this change to the live version? Your name is recorded as the approver.")}>
            Apply to the live version
          </button>
        )}
        {isApprover && <button type="button" disabled={busy} className={buttonPlain} onClick={() => act(() => reviewProposal(id, "reject"))}>Turn down</button>}
        {isMine && <button type="button" disabled={busy} className={buttonQuiet} onClick={() => act(() => reviewProposal(id, "withdraw"))}>Withdraw</button>}
      </div>
      <Message state={state} />
    </div>
  );
}
