"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createInvitationAction, revokeInvitationAction } from "../actions";
import type { ProviderInvitation } from "../types";

export function TeamInvitationManager({
  providerId,
  invitations,
  locale,
}: {
  providerId: string;
  invitations: readonly ProviderInvitation[];
  locale: string;
}) {
  const isZh = locale === "zh";
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleInvite(formData: FormData) {
    setError(null);
    setInviteLink(null);
    startTransition(async () => {
      const res = await createInvitationAction(formData);
      if (!res.ok || !res.token) {
        setError(
          isZh
            ? "发送邀请失败，请确认您是机构所有者且邮箱格式正确。"
            : "Could not create invitation. Only owners can invite staff.",
        );
        return;
      }
      setInviteLink(`/invitations/${res.token}`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <form
        action={handleInvite}
        className="border-border bg-surface space-y-4 rounded-xl border p-5"
      >
        <input type="hidden" name="provider_id" value={providerId} />
        <h2 className="font-semibold">
          {isZh ? "邀请团队成员" : "Invite Team Member"}
        </h2>
        <div className="grid gap-3 sm:grid-cols-[1.5fr_0.8fr_auto] sm:items-end">
          <div className="space-y-1">
            <Label htmlFor="invite-email">{isZh ? "成员邮箱" : "Email"}</Label>
            <Input
              id="invite-email"
              name="email"
              type="email"
              required
              placeholder="coach@example.com"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="invite-role">{isZh ? "角色" : "Role"}</Label>
            <select
              id="invite-role"
              name="role"
              defaultValue="staff"
              className="border-border bg-surface min-h-10 w-full rounded-md border px-3 text-sm"
            >
              <option value="staff">{isZh ? "员工 (Staff)" : "Staff"}</option>
              <option value="owner">
                {isZh ? "共同负责人 (Owner)" : "Owner"}
              </option>
            </select>
          </div>
          <Button type="submit" disabled={isPending}>
            {isPending
              ? isZh
                ? "创建中..."
                : "Inviting..."
              : isZh
                ? "发送邀请"
                : "Invite"}
          </Button>
        </div>
        {error ? <p className="text-danger text-sm">{error}</p> : null}
        {inviteLink ? (
          <p className="bg-surface-muted rounded-md p-3 text-xs break-all">
            {isZh
              ? "邀请链接已生成（7 天内有效）："
              : "Invitation link created (valid 7 days): "}
            <strong>{inviteLink}</strong>
          </p>
        ) : null}
      </form>

      <div className="space-y-3">
        <h2 className="font-semibold">
          {isZh ? "邀请记录" : "Pending & Past Invitations"}
        </h2>
        {invitations.length === 0 ? (
          <p className="text-muted text-sm">
            {isZh ? "暂无邀请记录。" : "No invitations sent yet."}
          </p>
        ) : (
          <ul className="space-y-2">
            {invitations.map((inv) => (
              <li
                key={inv.id}
                className="border-border bg-surface flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm"
              >
                <div>
                  <p className="font-medium">{inv.email}</p>
                  <p className="text-muted text-xs">
                    {inv.role} · {inv.status}
                  </p>
                </div>
                {inv.status === "pending" ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => {
                      startTransition(async () => {
                        await revokeInvitationAction(inv.id, providerId);
                        router.refresh();
                      });
                    }}
                  >
                    {isZh ? "撤销" : "Revoke"}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
