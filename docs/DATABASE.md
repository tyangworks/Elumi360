# Database

## REL-37 · 考勤复核、成长档案与家校沟通

迁移 20270117000000_register_review.sql 增加 mark_reviews 和 lesson_replies，启用 RLS、撤回直接访问权限，按当前身份调用 RPC。单课单学员至多一份待处理更正；复核、流水及通知同事务提交。历史名单链接缺少月份时按课次所在多伦多报表月加载。

## REL-36 · 统一点名、连续停课和课后回执

迁移 20270116000000_class_register.sql 新增 lesson_details、lesson_confirmations，均启用 RLS，客户端无直接读写授权。导入学员走 campus_entries 与 campus_log；线上个人报名沿用 lesson_attendance、student_learning 与现有课时包计量。导入家庭接收调课和换教师站内通知。连续停课复用原有班次排课冲突约束。

## REL-35 · 再次停课、分权签到和实际截止时间

20270115000000_visiting_continuity.sql 为 campus_closures 增加 follow_visitors 触发器。每分钟任务 elumi-close-due-exchanges 每轮最多处理 500 份失效申请，使用 SKIP LOCKED。确认预约还会在持锁后核验时间和可用名额。满员快速拒绝仅用于减少锁等待。撤回与超时共用 withdrawn，过期通知区分原因。未增加数据表或依赖。

## REL-34 · 跨校区补课、批量审批和通知分页

迁移 20270114000000 新增 makeup_requests、campus_nudges，启用 RLS 并收回客户端直写。原预约删除触发未完成申请撤回。最终预约按固定顺序锁定课次，复用共享学员冲突检查、课时流水与考勤纠错。增加通知、待签到、可选位、学员和流水索引，机构审批权限按校区求值。

## REL-33 · 审批、补课选择与家庭回执

20270113000000_family_decisions.sql 新增 closure_receipts、name_checks、name_votes，均使用 RLS 并撤销客户端表权限。通知只授权更新 read_at，确认时间由数据库记录。档案请求绑定副档版本、报名版本、当前孩子与共同监护授权 ID 快照。补课候选由已有课次、预约与日历计算，不复制余额。

## REL-32 · 调账审批、档案合并与停课补课

按顺序应用 20270112000000 和 20270112000100。credit_reviews 保存调账前余额、流水、变动、发起和审批人，identity_links 保存主副档案及原报名 ID，campus_closures 关联停课与补课。三张表开启 RLS 并禁止客户端直接读写。campus_queue.deadline 占用候补保留席位。pg_cron 的 elumi-campus-offers 每分钟回收过期名额。二次迁移使无历史邀请的匹配项明确返回 false。

## REL-31 · 预约、候补和课时对账

20270111000000_booking_reconciliation.sql 增加 campus_queue 和 campus_releases，均启用 RLS 并撤销客户端表权限。旧预约无快照时回读机构现行规则，新预约写入 cancel_policy。取消时在事务内先以版本号保存原预约、原因、操作者和合并关联，再移除活动占位，追加零变化流水并按顺序递补。导入可约席位从机构为名册预留的库存中扣除该课次的活动记录。照常隔离线上公开库存。

## REL-30 · 家庭共享与预约承接

按顺序执行 20270110000000、20270110000100、20270110000200。child_delegates 按孩子和账号唯一，campus_options 绑定报名及课次，两表均启用 RLS 且客户端无直接读写权限。课时变更沿用 campus_log，新增 correction_note。线上与导入在已关联 child 上串行核对时间，预约和调课均检查。撤销共享删除授权关系，保留考勤与余额流水。

## REL-29 · 导入学员认领与多班课时

依次迁移 20270109000000 和 20270109000100。旧 campus_students.id 原样保留并回填为 campus_people.id。机构内学号大小写不敏感，报名按 person、campus、class_id 去重。身份表开启 RLS 并撤销客户端直读写。认领码只存摘要，家长查询同时检查孩子归属和收件账号。调课与排课锁定学员身份，旧批量分班对已经关联或多班的学员整体回滚。

## REL-26/28 · 名册与校区管理

新增 campus_rosters 与 campus_reporting 两份迁移。campus_leads 关联已接受的校区邀请，campus_students 记录初始班级与余额，campus_entries 按学员与真实 occurrence 唯一，campus_log 记录增减及操作人。四表开启 RLS、禁止客户端直接读写。受限 RPC 复核机构、校区和班级。通过 occurrence_inventory.reserved_count 保护名额。未改动家长或 Auth 数据。

## REL-27 · 机构经营与每日工作台

依次应用 `20270107000000_provider_operations.sql` 与 `20270107000100_operations_queues.sql`。enrollment_agents 在确认报名时记录家庭当前有效负责人，不回填历史。instructor_marks 与学生点名分开，记录教师、状态、操作人、更新时间和版本。两个表开启 RLS，无客户端直接权限。operations_month 为内部查询，公开受限 RPC provider_operations 追加今日与逾期清单。

## REL-25 · 学员档案与招生运营

迁移 `20270106000000_student_operations.sql` 增加仅通过 RPC 操作的 family_accounts。机构与家庭联合主键，成员停用或删除自动解除分配。旧查询改为内部函数 admission_base 和 student_board_terms，撤回客户端执行权限，公开入口保持原签名并返回学习及运营数据。沿用现有课时包、转班和通知事务。

## REL-24 · 学员与招生

迁移 `20270105000000_admissions.sql` 增加 admission_events、renewal_settings、admission_alerts，开启 RLS，客户端无直接表权限。公开的三个受限 RPC 负责读写，其他函数仅由数据库触发器和 pg_cron 调用。咨询更新仅授权回复字段和状态。定时任务 `elumi-admissions-hourly` 依赖 pg_cron，部署后检查 cron.job 和 job_run_details。无历史订单改写。

## REL-23 · 预约规则与课时包管理

20270104000000_booking_rules_and_packs.sql 新增 provider_booking_rules 和 pack_changes，启用 RLS 并拒绝客户端直写。扩展 course_packs 版本、有效期和冻结时间，enrollments.booking_rules 记录快照。操作锁定课时包后校验版本并在同一事务发出站内通知。20270104000100_leave_notification_terms.sql 区分不含补课的批假通知和自主取消。旧包不追溯设置期限。

## REL-22 · 课程定价、课时与分类

20270103000000_course_plans.sql 扩展 programs.course_kind 和 pack_size，新增受 RLS 保护的 course_packs，直接读写关闭。按孩子和课程锁定开包数量。通过延迟约束校验报名、签到更正及恢复课次后的额度。更新班次时保留未变化的校区关系。新增分类按已用名称和唯一键去重。

## REL-21 · 多孩报名与学习记录

20270102000000_student_learning.sql 引入 student_learning，按 enrollment_id 记录请假状态、后续报名、教师反馈和并发版本。启用 RLS，禁止客户端直接读写。触发器阻止同一孩子重复报名、关联多人和删除有历史的孩子。保留历史多人订单。

## REL-20 · 教师排班、请假与签到

20270101000000_teaching_operations.sql 使用 btree_gist 排斥约束，以教师账号和左闭右开时间区间限制跨机构、跨校区重叠。class_leads 按班次与校区，lesson_teaching 按课次，lesson_attendance 按确认报名，lesson_events 保留操作。四表开启 RLS，不向客户端直接授权。lesson_board 与 manage_lesson 使用服务端验证身份，在库内校验成员、教师校区授权和版本。课次变更触发冲突检查与通知，撤销教师权限释放未来课次，更新失败整体回滚。

## REL-19 · 校区、教师与团队权限

新增迁移 20261230000000_campus_team_access.sql。邀请增加可空校区外键，限制创建列、撤销直接更新权限、限制邀请读取为有效负责人。接受时锁定邀请行，校验已确认邮箱、有效期、校区归属和邀请人权限。remove_team_access 仅负责人可执行有效变更。my_teaching_schedule 由 auth.uid() 确定范围，不返回家庭信息。没有新增平台角色。生成类型来自隔离库 postgres-meta。

## REL-18 · 商家入驻、多机构与地址

迁移 `20261229000000_private_profile_address.sql` 在 profiles 添加六个可空字段，address_line1、address_line2、city、region 各 120 字符，postal_code 20，country 80。沿用 profiles_select_own 和 profiles_update_own，补充 authenticated 列更新授权。客户端不得指定归属 ID。类型由隔离库 postgres-meta 重新生成。应用可回退并保留可空字段，禁止清库。

## REL-14 待发布迁移

20261226000000_commission_rules.sql 为第 55 份。commission_rules 用唯一的空 provider_id 表示平台，机构行按列继承。RLS 仅允许 admin 查询，客户端无表写权限。admin_save_commission_rule 验证角色与版本并记录最后修改者，provider_commission_bps 只向所属成员或管理员返回当前费率。内部计算函数不对普通会话授权。报名 RPC 在数据库计算并保存佣金和机构应收，乘法中间值使用 bigint。类型由隔离库的 postgres-meta 生成。尚未执行线上迁移。

2026-12-26 只读复核关联云端，54 个迁移版本全部对应。public 类型中 32 个表名和 95 个函数名集合一致。详见 [测试记录](../reports/TEST_REPORT.md)。未核验实际授权或手工结构差异。

## 2026-12-26 仓库快照

supabase/migrations 下有 54 份迁移。auth.users → profiles 以同一 UUID 关联。provider_memberships 连接档案与机构。机构下的 programs → sessions → occurrences 关联 occurrence_inventory。实际部署版本待核对。

20261225000000_commercial_marketplace_loop.sql 为课程和班次加价，并定义 9 表。

| 分组 | 表                                                      | 核对事项                                   |
| ---- | ------------------------------------------------------- | ------------------------------------------ |
| 家庭 | family_children、family_favorites                       | 本人策略与收藏唯一性                       |
| 交易 | provider_payment_accounts、enrollments、payment_records | 费率权限、库存锁、账本与外部结果           |
| 互动 | provider_inquiries、notifications、provider_reviews     | 双方可见性、只读字段、每机构每作者一条评价 |
| 团队 | provider_invitations                                    | 邀请唯一性、过期、邮箱与重复接受           |

九表均有启用 RLS 的语句。列授权和函数权限另审。仅用新增迁移修订，在隔离库验证后 npm run db:types 生成 src/types/database.types.ts。supabase/seed.sql:88 有虚构导入样例，禁止用于上线资料。以下为早期历史。

Database implementation starts in TASK-003.

The planned database is PostgreSQL/Supabase. Future schemas should use UUID identifiers, `timestamptz`, migrations, row-level security (RLS), and audit-sensitive action handling. No business tables are created by TASK-001.

## REL-15 报名流程更新（未发布）

迁移 20261227000000_review_enrollment.sql 增加家庭范围 review_id 唯一索引和报价、复核提交函数。类型由隔离库重新生成。云端上次核对止于第 54 版，55 和 56 未在本次推送。旧客户端直接占位将失败，发布须协调应用与数据库版本。

## REL-16E 机构实测（未发布）

20261228000000_provider_free_enrollment.sql 新增 provider_set_free_enrollment。沿用课程写权限，检查机构归属、成员、版本及原价。只允许未定价和零价之间转换。未修改旧迁移。类型由一次性数据库通过 postgres-meta v0.97.0 再生成，较前版仅增加本函数的 9 行声明。
