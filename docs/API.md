# HTTP 与服务端写入

## REL-37 · 考勤复核、成长档案与家校沟通

work_register 支持 all、today、pending、feedback、review 以及姓名或学号搜索，按课次当地日期取今日，完整学号匹配优先。review_mark 先提交原因和版本，再由所属机构所有者复核。family_growth 汇总关联孩子的课程学习情况。lesson_conversation 以反馈 ID 获取分页回复；提交使用独立请求 UUID，重复提交不重复通知。

## REL-36 · 统一点名、连续停课和课后回执

register_data 按当前身份返回可用课次或指定课次点名页，每页 20 条加一条翻页标记。register_write 带课次版本和 1–20 行记录，支持 present、late、absent、early、feedback，逐行复核，任意失败整体回滚。family_progress 按当前监护关系读取补课进度与反馈，confirm_lesson 只对本人回执幂等写入。

## REL-35 · 再次停课、分权签到和实际截止时间

visiting_roll(p_page) 按当前登录人返回已获授权的跨班未签到名单，20 条加 1 条翻页标记。mark_visitor(p_request,p_slot) 需要同时匹配已确认申请和实际授课课次，返回成功后刷新。审批中心按本页批量发送本人申请催办或未确认回执提醒，沿用每日去重。close_due_exchanges 只供后台任务调用。

## REL-34 · 跨校区补课、批量审批和通知分页

exchange_action 支持 apply、withdraw、approve、decline、book、present。exchange_queue 仅机构所有者查询待处理和已预约未签到的跨班申请。review_batch 每批最多 20 条，课时审批走 decide_credits，跨班审批走 exchange_action，失败整批回滚。nudge 和 receipt 只发送站内消息，按数据库日期、关联记录及收件人去重。通知列表按 created_at 和 id 降序，cursor 使用时间与 UUID，读取 21 条展示 20 条。

## REL-33 · 审批、补课选择与家庭回执

机构在 /provider/campus 使用 org_inbox 按机构、授权校区、分类与页码加载审批、异常、历史、授权及回执，每页 20 条。verify_identity 发起、撤回或完成核验，vote_identity 仅允许被邀请的当前监护人表决。inbox_tasks 返回自己的核验任务和停课回执，confirm_receipt 幂等确认。campus_statement 返回 makeups，choose_makeup 以原预约版本和目标时间提交。

## REL-32 · 调账审批、档案合并与停课补课

校区工作台使用 campus_review 查询、decide_credits 申请及审批、group_identity 合并或撤销、closure_choices 读取可停课课次、close_and_replace 批量顺延。offer_campus 的 grace 为分钟，0 沿用直接递补。家庭通过 campus_statement 的 deadline 查看保留截止时间，在 manage_campus_booking 使用 confirm 确认。P0033 表示候补已失效。

## REL-31 · 预约、候补和课时对账

家长在已认领档案展开预约与流水。campus_statement(p_student,p_owner) 按角色返回报名版本、可选课次、原预约、重复候选和两种来源流水。manage_campus_booking 接受 book、cancel、reschedule、wait、leave，所有者另可 move、merge。操作校验课次时间、预约版本、转班版本及数据库身份。P0031 表示目标已满，P0025 表示取消规则限制。原 reserve_imported 也经统一入口。

## REL-30 · 家庭共享与预约承接

家庭页 `#guardians` 使用 guardians、manage_guardian 管理邀请、接受和终止授权。family_learning 读取线上记录，family_registrations 包含已授权的孩子与可约课次。机构 offer_campus 按名单预留座位，家庭 reserve_imported 提交报名、课次、已审阅的开始时间。enroll_imported 新增 retain 显式保留未来预约。所有者通过 registration_history 和 correct_imported 按课次版本、目标状态和原因更正。

## REL-29 · 导入学员认领与多班课时

机构所有者在 `/provider/campus` 使用 `family_invitation` 生成、撤销或解除关联。家长在 `/account/family#claims` 使用 `claim_preview` 核对身份，`claim_student` 绑定自己的孩子，`family_registrations` 查询。`enroll_imported` 使用报名版本、目标校区、班级、操作和初始课时。P0021 表示跨课程转班，P0022 表示未点名，P0023 表示不能批量分班，23505 表示重复，23P01 表示冲突。

## REL-26/28 · 名册与校区管理

`/provider/campus` 使用 campus_list 获取可管辖校区和班级。campus_page 按校区和班级查询，搜索按姓名或编号字面匹配，页面 25 条、导出分批 500 条。campus_change 支持授权、撤销、导入、整班排课、点名和人工续包。campus_move 仅调整未排课且未续包的导入记录。campus_summary 给机构经营报表补充导入学员出席、消课和续包数据。

## REL-27 · 机构经营与每日工作台

`provider_operations(p_org,p_month,p_campus)` 仅限有效机构成员。月份为 YYYY-MM，空值采用多伦多当前月，校区为空时汇总全机构。返回当日待办、跨月逾期待办、家庭进度、试听学员分组、工作人员和课次。`mark_instructor(p_org,p_slot,p_token,p_mark)` 限负责人对已开始且已排教师的有效课次登记或更正，令牌核对教师、课次及上次考勤版本。家长与教师账号不会因排课获得机构工作台权限。

## REL-25 · 学员档案与招生运营

`route_family(p_org,p_family,p_assignee,p_tags,p_version)` 校验成员、已建立的家庭关系及更新版本，负责人可以分配或清空负责人。`admission_board` 增加 members、accounts、records、renewals，`student_board` 增加 trial。家长通过原 student_action 的 transfer 提交目标场次及版本，失败保留原席位。

## REL-24 · 学员与招生

机构页面 `/provider/[id]/students` 通过 `admission_board(p_org)` 获取家庭、咨询、已关联学员和可邀请场次。`admission_followup` 校验机构成员、家庭关系、最近记录版本和实时场次报价。`renewal_rules` 限负责人，空字符串关闭对应阈值。前端收到冲突时提示刷新，保留未提交内容。通知中心复用 `/account/notifications`。

## REL-23 · 预约规则与课时包管理

booking_settings 与 save_booking_rules 供机构负责人读取或保存规则。booking_terms 返回报名页规则。pack_overview 返回本人家庭或有权管理的机构课时和变更记录。manage_course_pack 要求负责人身份和当前版本，支持 renew、gift、extend、freeze、resume。过期版本拒绝写入。内部取消及学员函数已撤销客户端执行权限。

## REL-22 · 课程定价、课时与分类

save_course_offer 在课程或班次保存事务中处理价格、币种和课程形式。course_plan 返回同班连报范围，book_course_series 在提交时比对复核快照并逐次调用既有免费报名，任一失败整组回滚。course_balances 仅返回当前家庭或可管理机构的课时统计。

## REL-21 · 多孩报名与学习记录

student_board 按 family、teacher 或 office 返回当前家庭、授课教师或机构待审记录，教师仅见已签到或迟到学员。student_action 接收报名、操作、版本和可选内容。转班或补课附目标课次与版本，复用 submit_reviewed_enrollment 和 cancel_enrollment，失败整笔回滚。

## REL-20 · 教师排班、请假与签到

lesson_board(p_provider) 返回机构排班与确认报名。省略机构参数返回本人负责的有效课次及取消状态，不含名册。manage_lesson 以课次和预期版本执行 lead、assign、clear、leave、withdraw、decline、move 或签到状态变更。签到另校验报名原状态，调课按课次 IANA 时区接收本地分钟。23P01 为时段冲突，40001 为数据变化，42501 为权限不足。内部通知辅助函数不向 API 调用者开放。

报名已占位但无法发起结账时，createEnrollmentAction 返回 ok=false、error=checkout_unavailable、enrollmentId 及 status。调用端应提示已有订单，避免盲目重试。模拟确认和开户在不允许的环境返回 simulation_disabled。以上为应用边界，数据库 RPC 权限仍待独立验收。

| 入口                              | 用途与边界                                           |
| --------------------------------- | ---------------------------------------------------- |
| GET /api/health                   | 静态 ok，no-store，仅证明进程响应                    |
| GET /api/runtime-identity         | 核对候选构建，production 返回 404                    |
| GET /api/admin/providers/export   | 平台角色检查、CSV 序列化、审计                       |
| GET /auth/callback、/auth/confirm | 认证回调与验证，回跳和错误处理见 AUTHENTICATION.md   |
| POST /api/webhooks/stripe         | 未配置返回 503，签名或 JSON 异常 400，目前成功只回执 |

对应文件为 src/app 下同路径的 route.ts。业务表单主要走 src/modules 下的 Server Actions。inquiries/actions.ts 接收机构、可选课程、主题及正文，返回 ok 或错误码。enrollments/actions.ts 接收场次、可选儿童、数量和备注，经 create_enrollment_hold 返回订单、状态及可选跳转。invitations 通过 accept_provider_invitation 接受邀请。调用方不得把 ok 解释为已收款。

## REL-15 报名流程更新（未发布）

登录用户通过 enrollment_quote(uuid) 获取场次报价。submit_reviewed_enrollment 提交请求标识、场次、学员、数量、备注、单价、币种、起止时间及候补意愿。P0001 重新核对，P0002 结算不可用。旧 create_enrollment_hold 不再给普通客户端直接调用。

## REL-16E 机构实测（未发布）

已登录机构成员可调用 provider_set_free_enrollment(p_program_id, p_provider_id, p_expected_updated_at, p_free)。无权限返回 42501，版本冲突、已定正价或无效状态转换返回 40001。仅设置课程默认值，单独定价的开课计划按原规则优先。
