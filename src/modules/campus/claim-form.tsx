"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { linkChild } from "./claims";
export function ClaimForm({
  kids,
  zh,
}: {
  kids: { id: string; name: string }[];
  zh: boolean;
}) {
  const t = (a: string, b: string) => (zh ? a : b);
  const [busy, start] = useTransition(),
    [message, say] = useState("");
  const router = useRouter();
  if (!kids.length)
    return (
      <a href="#child-name">{t("请先添加孩子档案", "Add a child first")}</a>
    );
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget,
          data = new FormData(form),
          code = String(data.get("code")).trim(),
          child = kids.find((k) => k.id === data.get("child"));
        if (!child) return;
        form.reset();
        start(async () => {
          say("");
          const preview = await linkChild(code);
          if (!preview || preview === true) {
            say(
              t(
                "请核对认领码及已验证的受邀邮箱，或联系机构重新邀请。",
                "Check the code and verified email or request a new invitation.",
              ),
            );
            return;
          }
          if (
            !confirm(
              [
                preview.provider,
                preview.name,
                preview.code,
                t("确认将所有班级关联到", "Link all classes to"),
                child.name,
              ].join(" · "),
            )
          )
            return;
          if (await linkChild(code, child.id)) {
            say(t("关联成功", "Linked successfully"));
            router.refresh();
          } else
            say(
              t(
                "关联失败，请核对已有档案及邀请状态",
                "Check existing links and invitation status.",
              ),
            );
        });
      }}
    >
      <label>
        {t("机构认领码", "Claim code")}
        <input
          className="block w-full rounded border p-2"
          name="code"
          type="password"
          autoComplete="off"
          required
          maxLength={64}
        />
      </label>
      <label>
        {t("选择孩子", "Choose child")}
        <select
          name="child"
          className="block w-full rounded border p-2"
          defaultValue=""
          required
        >
          <option value="" disabled>
            {t("请选择", "Select")}
          </option>
          {kids.map((k) => (
            <option key={k.id} value={k.id}>
              {k.name}
            </option>
          ))}
        </select>
      </label>
      <button disabled={busy} className="rounded bg-teal-800 p-2 text-white">
        {t("核对并认领", "Review and claim")}
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
