import Link from "next/link";
import type { Locale } from "@/lib/i18n/locales";
import type { ProviderClaimRequest } from "../claim/types";
const translate = (locale: Locale) => (en: string, zh: string, fr: string) =>
  locale === "zh" ? zh : locale === "fr" ? fr : en;

export function OnboardingGuide({
  locale,
  id,
  active,
}: {
  locale: Locale;
  id?: string;
  active?: boolean;
}) {
  const t = translate(locale);
  const steps = [
    [
      t("Find your organization", "查找机构", "Trouver votre établissement"),
      t(
        "Search by name before creating a listing.",
        "先按名称搜索，避免重复建档。",
        "Recherchez son nom avant de créer une fiche.",
      ),
      "/provider/claims",
    ],
    [
      t("Claim or create", "认领或新建", "Revendiquer ou créer"),
      t(
        "For an existing listing, submit proof. Otherwise create a profile and add a location.",
        "已有机构请提交认领证明。未收录时新建资料，添加上课地点。",
        "Joignez un justificatif pour une fiche existante. Sinon créez une fiche et ajoutez un lieu.",
      ),
      "/provider/create",
    ],
    [
      t("Check progress", "查看审核进度", "Suivre la demande"),
      t(
        "Track claims and requests for more information. Check new listings in your workspace.",
        "在认领记录查看审核结果和补件要求。新建机构请在工作台查看启用状态。",
        "Consultez les demandes de précisions. Vérifiez l’activation des nouvelles fiches dans votre espace.",
      ),
      "/provider/claims#provider-claims-history-title",
    ],
  ];
  if (!id)
    return (
      <ol className="grid gap-3 sm:grid-cols-3">
        {steps.map(([title, detail, url], i) => (
          <li key={url} className="border-border rounded-xl border p-4">
            <Link className="text-accent font-semibold underline" href={url}>
              {i + 1}. {title}
            </Link>
            <p className="text-muted mt-2 text-sm">{detail}</p>
          </li>
        ))}
      </ol>
    );
  return (
    <section className="bg-surface-muted space-y-3 rounded-xl p-4">
      <h2 className="font-bold">
        {active
          ? t("Organization active", "机构已启用", "Établissement actif")
          : t("Not publicly active", "机构尚未启用", "Établissement non actif")}
      </h2>
      <p className="text-muted text-sm">
        {active
          ? t(
              "Review published classes, dates and available seats before sharing.",
              "分享前请核对已发布课程、上课日期和可报名名额。",
              "Vérifiez les cours publiés, les dates et les places avant de partager.",
            )
          : t(
              "Check your profile and teaching address. Public visibility requires platform activation.",
              "请核对机构资料和上课地址。平台启用后机构才能公开展示。",
              "Vérifiez la fiche et le lieu des cours. La visibilité nécessite une activation par la plateforme.",
            )}
      </p>
      <Link
        href={"/provider?provider=" + id}
        className="text-accent inline-block underline"
      >
        {t("Open setup checklist", "查看入驻清单", "Voir les étapes")}
      </Link>
    </section>
  );
}

export function ClaimProgress({
  claim,
  locale,
}: {
  claim: ProviderClaimRequest;
  locale: Locale;
}) {
  const t = translate(locale);
  const hint = {
    pending: t(
      "Submitted. Check back here for updates.",
      "已提交，请在此查看后续进度，无需重复提交。",
      "Demande envoyée. Consultez son suivi ici.",
    ),
    under_review: t(
      "Review in progress. Check here for requests for information.",
      "正在审核，请留意补件要求。",
      "Examen en cours. Surveillez les demandes de précisions.",
    ),
    needs_information: t(
      "Read the request below and resubmit the missing details.",
      "请查看下方补件说明，补充后重新提交。",
      "Complétez la demande ci-dessous et renvoyez-la.",
    ),
    rejected: t(
      "Review the decision below before applying again.",
      "请先查看下方审核意见，再决定是否重新申请。",
      "Lisez la décision avant toute nouvelle demande.",
    ),
    withdrawn: t(
      "This request is closed.",
      "申请已撤回，审核已结束。",
      "Demande retirée.",
    ),
    approved: t(
      "Approved. Open the workspace to manage this listing.",
      "已批准。请前往工作台管理机构。",
      "Demande approuvée. Ouvrez votre espace.",
    ),
  }[claim.status];
  const labels = [
    t("Submitted", "提交", "Envoi"),
    t("Review", "审核", "Examen"),
    t("Decision", "结果", "Décision"),
  ];
  const index =
    claim.status === "pending"
      ? 0
      : claim.status === "needs_information" || claim.status === "under_review"
        ? 1
        : 2;
  return (
    <div className="my-3 space-y-2">
      <ol className="flex gap-2">
        {labels.map((label, i) => (
          <li
            key={label}
            aria-current={index === i ? "step" : undefined}
            className={
              "flex-1 border-t-4 pt-1 text-xs " +
              (i <= index
                ? "border-accent font-semibold"
                : "border-border text-muted")
            }
          >
            {label}
          </li>
        ))}
      </ol>
      <p className="text-sm">{hint}</p>
    </div>
  );
}
