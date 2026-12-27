# Admin Console

## REL-14 佣金与体验期

在 /admin 进入“全平台佣金与体验期”。单机构从机构编辑页进入“机构佣金与体验期”。只有平台管理员能读取完整规则和保存。保存冲突时刷新后重新核对。

- 佣金输入百分比，沿用 0–50% 数据约束，支持两位小数。10 表示 10%。机构可单独取消佣金继承并指定比例。
- 体验期输入开始日和整月数。全平台使用统一日历，不能为每个新加入机构自动重新计时。单机构可以指定自己的起始日和月数，或恢复继承。显式设置 0 个月会覆盖平台优惠。
- 工作树用 UTC 日历，起始日有效，到期日恢复常规费率。例如 1 月 31 日起三个月，4 月 30 日开始恢复计佣。按创建报名订单时的规则计费，后续调整不改变历史金额。
- 上线前核对旧机构费率。迁移把旧表中非 10% 的值保留为独立覆盖，等于 10% 的账户默认继承。旧字段不再参与新订单计费。只在单独确认后对线上运行迁移及启用活动。

TASK-023 adds the Provider-level console at `/admin`. It uses the existing
verified Auth claims and database-owned `admin` platform role; non-admin users
are denied without exposing inactive Providers, imports, claims, or Auth data.

Admins can search and filter the canonical TASK-022 Provider catalog, create a
Provider, edit public profile fields, and activate/deactivate a Provider. The
database RPCs use security-definer functions with an empty search path and
optimistic `updated_at` checks so stale edits fail closed. Existing claim and
import operations remain at `/admin/operations` and are linked from the
console.

TODO-BUSINESS-RULE: The current Provider status enum distinguishes only
`active` and `inactive`; TASK-023 treats deactivate/activate as the safe
archive/restore-compatible lifecycle until a product decision defines a
separate archived state and eligibility rules.
