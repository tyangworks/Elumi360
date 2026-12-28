# Provider memberships

## REL-20 · 教师排班、请假与签到

教师在 /provider/teaching 查看个人课表和校区课表。请假或撤回只限实际授课教师。/provider/[id]/teaching 供有效机构负责人和员工维护班次主讲、单次安排、请假、代课、时间和签到。教师端不返回家庭名册和备选教师邮箱。

## REL-19 · 校区、教师与团队权限

机构负责人保留唯一有效 owner，员工沿用机构范围的 staff。教师的权限来自已接受且未撤销的 provider_invitations.teacher_location_id，仅能查看对应有效校区已发布的近期课次。教师邀请的兼容 role 为 staff，但接受时不创建机构成员。不能使用邀请的 role 判断权限。多个校区需分别邀请，改为员工前先撤销教师权限。停用员工后通过新邀请恢复。旧共同负责人邀请只能加入为员工，原有负责人不能被邀请改写。普通员工不能查看邀请记录、创建邀请或撤权。早期说明仅作历史记录。

Provider ownership and staff access are domain-scoped facts in
`public.provider_memberships`. They are deliberately separate from the
platform-global `public.platform_role` framework and from `public.profiles`.

Memberships have exactly two roles, `owner` and `staff`, and an `active` or
`inactive` lifecycle. The database permits at most one active owner for a
Provider. Provider and Profile deletion cascades their membership rows.

Membership data is private. An authenticated user may read only their own
membership rows, while anonymous callers have no table grant. No normal
application client can create, change, or delete memberships, so this
foundation does not provide self-assignment, claiming, invitations, or staff
management. A later task must define and authorize any provisioning workflow.

Server authorization helpers derive identity from verified Supabase Auth
claims, require an active membership, and optionally require `owner` or
`staff`. Inactive memberships never authorize Provider access.
