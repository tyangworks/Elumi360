"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createInvitationAction, removeTeamAccess } from "../actions";
import type { ProviderInvitation } from "../types";
import type { getProviderMembers } from "../server";

export function TeamInvitationManager({
  providerId,
  invitations,
  locations,
  members,
  locale,
}: {
  providerId: string;
  invitations: readonly ProviderInvitation[];
  locations: readonly { id: string; name: string; status: string }[];
  members: Awaited<ReturnType<typeof getProviderMembers>>["members"];
  locale: string;
}) {
  const t = (en: string, zh: string, fr: string) =>
    locale === "zh" ? zh : locale === "fr" ? fr : en;
  const [role, setRole] = useState("teacher");
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const active = locations.filter((l) => l.status === "active");
  const teacher = t("Teacher", "教师", "Enseignant"),
    staff = t("Staff", "员工", "Personnel");
  const remove = (id: string, member = false) => {
    if (
      !window.confirm(
        t(
          "Remove this access or invitation?",
          "确认撤销这项权限或邀请？",
          "Révoquer cet accès ou cette invitation ?",
        ),
      )
    )
      return;
    start(async () => {
      setLink("");
      const ok = await removeTeamAccess(providerId, id, member);
      setNote(
        ok
          ? t("Access removed", "已撤销", "Accès retiré")
          : t("Refresh and retry", "请刷新后重试", "Actualisez et réessayez"),
      );
      router.refresh();
    });
  };
  return (
    <div className="space-y-5">
      <form
        className="dashboard-card grid gap-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const data = new FormData(form);
          start(async () => {
            setLink("");
            setNote("");
            const res = await createInvitationAction(data);
            if (!res.ok || !res.token) {
              setNote(
                t(
                  "Check the email, campus and existing memberships or invitations.",
                  "创建失败，请检查邮箱、校区、现有权限及重复邀请。",
                  "Vérifiez le courriel, le lieu et les invitations existantes.",
                ),
              );
              return;
            }
            setLink(window.location.origin + "/invitations/" + res.token);
            form.reset();
            setRole("teacher");
            router.refresh();
          });
        }}
      >
        <input type="hidden" name="provider_id" value={providerId} />
        <h2 className="font-bold">
          {t("Invite a team member", "邀请成员", "Inviter un membre")}
        </h2>
        <label>
          {t("Email", "受邀人邮箱", "Courriel")}
          <Input
            type="email"
            id="invite-email"
            name="email"
            required
            maxLength={254}
          />
        </label>
        <label className="grid gap-1">
          {t("Role", "权限", "Rôle")}
          <select
            className="border-border bg-surface h-11 rounded-lg border p-2"
            name="role"
            id="invite-role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="teacher">{teacher}</option>
            <option value="staff">{staff}</option>
          </select>
        </label>
        {role === "teacher" ? (
          <>
            <p>
              {t(
                "Read-only access to the selected campus’s published schedule. No family records or management access.",
                "只能查看指定校区已发布的课表，无家庭资料或经营管理权限。",
                "Lecture seule du calendrier publié du lieu choisi. Aucun accès aux familles ni à la gestion.",
              )}
            </p>
            <label className="grid gap-1">
              {t("Campus", "校区", "Lieu")}
              <select
                className="border-border bg-surface h-11 rounded-lg border p-2"
                name="teacher_location_id"
                required
                defaultValue=""
              >
                <option value="">
                  {t(
                    "Select an active campus",
                    "选择已启用校区",
                    "Choisir un lieu actif",
                  )}
                </option>
                {active.map((l) => (
                  <option value={l.id} key={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
            {!active.length ? (
              <a
                className="underline"
                href={"/provider/" + providerId + "/locations"}
              >
                {t("Add location", "先添加校区", "Ajouter un lieu")}
              </a>
            ) : null}
          </>
        ) : (
          <p>
            {t(
              "Organization-wide operations, including programs, scheduling and enrollment. Only owners manage access.",
              "全机构经营权限，含课程、排课与招生。只有负责人可管理权限。",
              "Gestion de tous les lieux, cours et inscriptions. Seul le propriétaire gère les accès.",
            )}
          </p>
        )}
        <Button
          disabled={pending || (role === "teacher" && !active.length)}
          type="submit"
        >
          {t("Create invitation", "创建邀请", "Créer une invitation")}
        </Button>
      </form>
      {note ? <p role="status">{note}</p> : null}
      {link ? (
        <div className="dashboard-card space-y-2 p-4">
          <p>
            {t(
              "Share this private link directly. Valid for 7 days. No email was sent.",
              "请自行私下分享链接，7 天内有效。系统未发送邮件。",
              "Partagez ce lien privé valable 7 jours. Aucun courriel envoyé.",
            )}
          </p>
          <input
            readOnly
            aria-label={t("Invitation link", "邀请链接", "Lien")}
            className="w-full rounded border p-2"
            value={link}
            onFocus={(e) => e.target.select()}
          />
          <Button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(link);
                setNote(t("Copied", "已复制", "Copié"));
              } catch {
                setNote(
                  t(
                    "Select and copy manually",
                    "请手动复制",
                    "Copiez manuellement",
                  ),
                );
              }
            }}
          >
            {t("Copy link", "复制链接", "Copier")}
          </Button>
        </div>
      ) : null}
      <h2 className="font-bold">
        {t("Organization access", "机构成员", "Accès à l’établissement")}
      </h2>
      {members
        .filter((m) => m.status === "active")
        .map((m) => (
          <div
            key={m.profile_id}
            className="flex flex-wrap justify-between gap-2"
          >
            <span>
              {m.display_name ||
                invitations.find(
                  (i) => i.accepted_by_profile_id === m.profile_id,
                )?.email ||
                m.profile_id.slice(0, 8)}{" "}
              ·{" "}
              {m.role === "owner"
                ? t("Owner", "负责人", "Propriétaire")
                : staff}
            </span>
            {m.role === "staff" ? (
              <Button
                disabled={pending}
                onClick={() => remove(m.profile_id, true)}
              >
                {t("Remove staff access", "停用员工权限", "Retirer l’accès")}
              </Button>
            ) : null}
          </div>
        ))}
      <h2 className="font-bold">
        {t(
          "Campus access and invitation history",
          "校区权限与邀请记录",
          "Accès aux lieux et invitations",
        )}
      </h2>
      {invitations.map((i) => {
        const status = i.status;
        return (
          <div
            className="dashboard-card flex flex-wrap items-center justify-between gap-3 p-3"
            key={i.id}
          >
            <div className="break-all">
              {i.email} ·{" "}
              {i.teacher_location_id
                ? teacher +
                  " · " +
                  locations.find((l) => l.id === i.teacher_location_id)?.name
                : staff}{" "}
              ·{" "}
              {
                {
                  pending: t("Pending", "待接受", "En attente"),
                  accepted: t("Accepted", "已接受", "Acceptée"),
                  expired: t("Expired", "已过期", "Expirée"),
                  revoked: t("Revoked", "已撤销", "Révoquée"),
                }[status]
              }
            </div>
            {status === "pending" ||
            (status === "accepted" && i.teacher_location_id) ? (
              <Button disabled={pending} onClick={() => remove(i.id)}>
                {t("Revoke", "撤销", "Révoquer")}
              </Button>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
