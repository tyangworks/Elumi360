# 质量基线 · 2026-12-26

## REL-38 · vNext 审计与首批修复

候选 3926e11 通过 377 项单测和 20 项公开 E2E。e8431a6 新增测试站提示与索引限制，生产构建、针对性测试 4 项、变更文件 ESLint 通过。完整结果及未覆盖项见 vNext 审计。 [审计与验收矩阵](../reports/VNEXT_AUDIT.md)

## REL-37 · 考勤复核、成长档案与家校沟通

质量门禁通过。npm test -- --maxWorkers=2 为 88 文件 376 项，两条 jsdom 导航提示。npm run lint、typecheck、format:check、build 及 npm run test:e2e -- --reporter=line 的 20 项通过。最终修复回复加载时序后重新构建、重跑 20 项并对改动文件复查 ESLint 和 Prettier。线上 Supabase 已同步且无待执行迁移，两表均开启 RLS，匿名不能复核或查看成长档案，登录用户不能直接写复核或读取回复表。线上导入学员表为空。

首次 252 人测试夹具缺少期初流水，修复后每次余额检查同步核对流水。最终专项复跑成功，故意中断教师发送请求后草稿保留，重试后仅一条教师回复与一条家长回复，余额及流水均为 5。扩展跨校区长流程的终端退出码因会话中断未保留，恢复后从隔离库核对到更正、补签、回执、回复和账实一致。独立专项及回滚脚本均有通过记录。

基于 715965c，候选为新增 20270117000000 的 REL-37 提交。本机隔离 Supabase、Next 生产构建，MERCHANT_LOCAL_TEST=isolated 下运行 node scripts/test-register-journey.mjs。独立账号网页注册，SQL 准备 252 人班和授课权限。375 像素页面中从今日课次进入，跨页搜索 Z Group，批量登记两人迟到，完整学号精确匹配，教师申请撤销、负责人批准、教师补签，账面余额 6→5→6→5。发送反馈、确认、家长提问、教师回复和成长档案出勤 1 通过。修复完整学号误匹配、展开子表单导致刷新和历史课次默认月份不符。

scripts/test-mark-review.sql 和 scripts/test-register-rights.sql 通过并回滚。包含跨机构拒绝、重复回复幂等、非所有者拒批、审批异常回滚再试、重复批准拦截、历史反馈和回执保留、线上实名报名纠错与缺席规则。test-control-rights.sql 和 test-exchange-scale.sql 回归通过。

MULTI_ORG=1、REGISTER_SOAK=1 运行 node scripts/test-visitor-load.mjs。先断开未提交预约的连接并验证回滚，再以两机构、四家长、两负责人身份启动 50 连接、300 秒目标负载。控制会话中途重置，未取得该进程退出码，恢复后数据库记录 35,998 次请求、两席各一笔成功。复用同一批作业追加 20 连接、300 秒 pgbench 重试，执行 11,923 笔，事务失败 0，平均 251.464 ms，调度最大滞后 6.53 秒。每次检查可见名单和另一机构隔离。两段累计 47,921 笔，2 个目标各占一席，48 个原位保留，100 课时未扣减。压力脚本捕获预期的满员拒绝，数据库吞吐量不等于公网成功预约量。

## REL-36 · 统一点名、连续停课和课后回执

基于 b6eda04，候选为含 20270116000000 的 REL-36 提交。npm run build、npm run lint、npm run typecheck 通过。npm test -- --maxWorkers=2 通过 88 文件 376 项，两条 jsdom 导航提示。npm run test:e2e -- --reporter=line 通过 20 项。

独立隔离 Supabase、Next 生产构建，MERCHANT_LOCAL_TEST=isolated 下执行 node scripts/test-controls-journey.mjs。六账号网页注册，SQL 设置角色、关联、可选位和课次时钟，通过 manage_lesson 安排代课。网页完成跨校区申请重提、批量批准、最后一席、连续停课、代课教师批量标记两人迟到、扣课对账、课后反馈、家长确认、教师查看回执。最终将早退独立为附加操作后重新构建，数据库另测先出勤再标早退。

MULTI_ORG=1 下执行 node scripts/test-visitor-load.mjs 共五轮，每轮两家机构、两个机构负责人、四个申请人使用隔离库账号身份，50 个 PostgreSQL 连接各 20 次。平均延迟分别 61.688、147.470、123.117、123.803、134.918 ms。每轮均 2 个预约成功、48 个原位保留、总课时未减少。复查 10 个目标课次均只有一人成功。业务拒绝由脚本捕获，事务失败 0。非公网登录压测。另跑单机构 1000 次竞争通过。

scripts/test-register-rights.sql 在隔离库回滚验证调课顺延 15 分钟和通知、批量失败回滚、免扣缺席、先到课再早退、非监护人拒绝确认、线上实名个人报名签到与反馈、重复确认幂等。原有 test-visitor-rights、test-control-rights、test-decision-rights、test-exchange-scale SQL 回归通过。

线上 Supabase 迁移后无待执行项，两张新表均启用 RLS。匿名禁止读取和点名，登录用户不能直接读反馈表或插入回执。线上导入学员表为空，业务数据演练仅在隔离环境完成。

## REL-35 · 再次停课、分权签到和实际截止时间

基于 c9d5eb4，候选为含 20270115000000 的 REL-35 提交。在隔离 Supabase 和本机 Next 生产构建运行 MERCHANT_LOCAL_TEST=isolated 的 node scripts/test-controls-journey.mjs。五账号网页注册，SQL 建立机构、授课和校区关系及课次时钟。网页验证两家庭申请、撤回重申、批量批准、最后一席、南校再次停课、家长只见新课次、教师签到扣一、校区负责人旧页面重试拒绝及余额核对。批量回执提醒、通知游标和双监护人授权回归通过。

同一隔离库执行 node scripts/test-visitor-load.mjs，单家长账号下每轮 50 名不同学员，pgbench 50 连接各重试 20 次。首轮平均 916.403 ms。新增满员快速拒绝和锁内截止检查后四轮平均 118.178、172.042、255.014、327.277 ms。每轮成功预约 1，另 49 个原位保留，合计 100 课时不变，预计的业务拒绝由测试捕获，数据库事务失败 0。后几轮与其他测试并行，不能据此推算线上容量。脚本仅用于一次性隔离库，清理时销毁本轮测试容器。

在上述流程后按顺序执行 scripts/test-visitor-rights.sql、test-control-rights.sql、test-decision-rights.sql 和 test-exchange-scale.sql，通过并回滚。覆盖申请 48 小时未自动过期、原取消截止和目标开课失效、校区负责人独立签到、重复签到、提前签到、非目标校区、请假待处理及已解除授课关系。万名学员查询第 200 页 96.2 ms、审批队列 11.9 ms、万条通知首 21 条 0.60 ms。

npm run build、npm run lint、npm run typecheck、npm run format:check 通过。npm test -- --maxWorkers=2 通过 88 文件 376 项（两条 jsdom 跨文档导航提示）；npm run test:e2e -- --reporter=line 通过 20 项。线上测试库已应用本次迁移，无待迁移项。再次停课触发器已启用，截止清理任务最近一次成功。匿名无权查询名单或签到，普通登录用户无法直接调用截止清理。线上导入学员表为空，网页业务及压测证据来自隔离实例。

## REL-34 · 跨校区补课、批量审批和通知分页

基于 3cd4f57，候选为含 20270114000000 的 REL-34 提交。npm run build、lint、typecheck 通过，npm test -- --maxWorkers=2 通过 88 文件 376 项（两条 jsdom 导航提示），npm run test:e2e -- --reporter=line 通过 20 项。独立隔离 Supabase 及 Next 生产构建运行 MERCHANT_LOCAL_TEST=isolated 的 node scripts/test-controls-journey.mjs。测试以 SQL 设置校区和课次时钟，网页操作两个家庭抢位、批量批准、签到、对账及 42 条相同时间通知的未读分页。联调修复审批队列漏传中文课名；测试脚本错开两次上课时钟，翻页后返回家庭页再测试授权。

scripts/test-exchange-race.mjs 对两份待处理申请使用两个 PostgreSQL 连接同步起跑；一席仅一人成功，失败方保留原位，重复签到仅一笔 -1。复现可在上述流程附加 EXCHANGE_RACE=1 进入该分支。scripts/test-exchange-scale.sql 于隔离库回滚，覆盖越权、重复、整批回滚、不同课长、失效及原位保护。万名学员搜索第 200 页 78.6 ms、审批 8.2 ms、万条通知首 21 条 0.63 ms，单次数据库测量，不代表线上端到端或峰值吞吐。

完整网页复跑通过，含原有多监护人授权和合并撤销。test-control-rights.sql 和 test-decision-rights.sql 通过并回滚，npm run format:check 通过。线上测试库迁移后无待执行项，新增两表 RLS 开启，用户不能直写申请或提醒，匿名不能调用跨班变更。线上导入学员表为空，未做线上账号业务演练。

## REL-33 · 审批、补课选择与家庭回执

基于 0138c22，候选为新增 20270113000000 迁移的 REL-33 提交。隔离 Supabase 和本机 Next 生产构建，npm run build、npm run lint、npm run typecheck 通过。MERCHANT_LOCAL_TEST=isolated 运行 node scripts/test-controls-journey.mjs，网页注册三个账号，SQL 准备两校区、已认领关系、差额、可选课次、上课时钟及副档姓名。首次浏览器回归在第二位授权时本机服务内存不足，重新启动测试服务并从新账号复跑通过。

审批中心纠差 5→4，另一人批准加 2，停课冲突回滚，两节补课中确认一份回执，排除满员时间后改选，2 个占用保持不变，签到后余额 5、已约 1。验证错误学号、仅一票禁止完成、两票后完成及撤销。隔离库 scripts/test-decision-rights.sql 与 scripts/test-control-rights.sql 均通过并回滚，覆盖已读不等于确认、重复回执幂等、其他账号代确认被拒、拒绝票及共同监护范围变更后不能完成。

本地 npm test -- --maxWorkers=2 通过 88 文件 376 项，jsdom 两条跨文档导航提示。npm run test:e2e -- --reporter=line 通过 20 项。隔离库 test-claims-journey.mjs 通过，test-booking-rights.sql、test-claim-rights.sql 通过并回滚。线上测试库已应用 20270113000000，复查无待执行迁移。只读核验匿名不能访问审批、用户不能直写回执或投票、不能修改通知正文，可以标已读和调用补课接口。线上导入学员表为空，完整三账号流程仅在隔离环境验证。

## REL-32 · 调账审批、档案合并与停课补课

候选为 5d76465 后包含 20270112 两份迁移的 REL-32 提交。隔离 Supabase，npm run build 后以 next start 启动本机服务。MERCHANT_LOCAL_TEST=isolated 下运行 node scripts/test-controls-journey.mjs，三账号页面注册，使用 SQL 设置测试机构、已认领档案、校区授权、余额差异和课次时钟。首次测试发现未邀请的档案返回空标记导致候选列表不可用，新增 review_flags 修复。一次运行因内存不足停止，关闭测试实例、确认无其他容器运行后重启 Podman 运行环境并复跑通过。

浏览器验收包括合并后家庭记录 1→2、撤销后 2→1、调账 5→4→6、15 分钟候补确认、顺延 9 天冲突回滚、改为 7 天后两节补课与两条站内通知、补课签到后余额 5 且已约 1。node scripts/test-claims-journey.mjs 复跑原认领、预约、转班与纠错流程通过。隔离库执行 test-control-rights.sql、test-claim-rights.sql、test-booking-rights.sql 均通过并回滚。覆盖自批、版本过期、余额不足、已认领副档阻止合并、超时拒绝及释放。npm run test:e2e -- --reporter=line 通过 20 项。npm test -- --maxWorkers=2 通过 88 文件 376 项（保留两条 jsdom 导航提示），npm run typecheck 通过。远程测试库未写入测试家庭，导入报名数为 0，已核对 cron 任务启用和客户端权限。

## REL-31 · 预约、候补和课时对账

候选为 251a216 后含 20270111000000 迁移的 REL-31 提交。隔离 Supabase 和本机生产构建。npm run build、npm run typecheck、npm run lint 通过。首轮同时运行 Vitest 和 Playwright 时出现 Node 内存耗尽及浏览器 ERR_INSUFFICIENT_RESOURCES，停止失效的 Vitest 运行。npm run test:e2e -- --reporter=line 单独重跑 20/20 通过。npm test -- --maxWorkers=2 重新运行 88 文件 376 项全部通过，保留 jsdom 两次导航提示。线上测试库迁移后无待应用迁移，导入报名数为 0，权限验证通过，未作为实际对账样本。

MERCHANT_LOCAL_TEST=isolated 时 node scripts/test-claims-journey.mjs 调用 test-booking-journey.mjs。页面注册三个账号，SQL 准备两校区、课程、在线报名、认领前重复档案及课次时钟。真实页面操作验证保留原预约、换码、监护人共享、重复预约确认合并、两次限额排课、预约改期、加入/退出/重排候补、释放后递补一次、转班时一节取消一节换课、签到及 5→4 账实一致。两份隔离 SQL 回归 test-booking-rights.sql 和 test-claim-rights.sql 通过并回滚，包括禁止取消、截止期、满员保留原预约、跨家庭越权、重复提交、递补余额不足跳过、差额 1 的识别、已确认线上报名保留。未在远程创建测试账号。

## REL-30 · 家庭共享与预约承接

候选版本为 335ee62 后新增 20270110 三份迁移的 REL-30 提交。隔离 Supabase 实例和本机 Next 生产构建，npm run build、npm run typecheck、npm run lint、npm test -- --maxWorkers=3（88 文件 376 项，jsdom 两次导航提示）、npm run test:e2e -- --reporter=line（20 项）通过。

MERCHANT_LOCAL_TEST=isolated 下运行 node scripts/test-claims-journey.mjs，三账号页面注册，SQL 设置机构、班级、角色和上课时钟。使用 submit_reviewed_enrollment 提交免费线上报名。页面导入、认领、邀请、接受共享、预约、保留原预约跨校区转班、原班点名并更正、撤销授权通过。余额按出席、缺席不扣、迟到从 3→2→3→2，另一班为 8。scripts/test-claim-rights.sql 在隔离库通过并回滚，覆盖过期、越权、旧版本、更正流水、跨来源改期冲突及权限检查。补充通知后另建三个隔离账号复跑通过，受邀监护人收到预约、转班和三次考勤共五条站内学习动态。未在远端创建测试家庭。

## REL-29 · 导入学员认领与多班课时

候选版本为 d67d5d0 后新增两份 20270109 迁移的 REL-29 提交。Windows 隔离 Supabase，npm run build 后运行本机 next start。npm run lint、npm run typecheck、npm test -- --maxWorkers=3（88 文件 376 项）、npm run test:e2e -- --reporter=line（20 项）通过。Vitest 有两次 jsdom 导航未实现提示。

隔离网关与服务器指向一次性实例，MERCHANT_LOCAL_TEST=isolated 下运行 node scripts/test-claims-journey.mjs。三个账号通过页面注册。机构、权限、两校区与课程通过 SQL 建立，课次时钟通过 SQL 推至上课时段。首轮通过，复跑遇到单一所有者约束，改用每轮新机构后扩展回归通过。验证 CSV 导入、换码、错误邮箱、关联孩子、重放拒绝、重复加报、禁止待点名转班、批量绕行拦截、新排课及调课冲突、跨课程限制、签到 4→3、跨校区承接 3、另一班保持 8、原班历史与解除关联。隔离库再用 psql -v ON_ERROR_STOP=1 执行 scripts/test-claim-rights.sql，越权关联、过期、撤销及授权检查通过并回滚。未在远端写入测试家庭。

## REL-26/28 · 名册与校区管理

npm test -- --maxWorkers=3 通过 88 个文件、376 项，jsdom 两条跨文档导航提示。npm run typecheck、npm run lint、npm run build 通过。修正旅程脚本格式后 npm run format:check 全部通过。

候选为基于 0f10263 引入本节的提交。隔离 Supabase 和本地生产构建通过 MERCHANT_LOCAL_TEST=isolated node scripts/test-merchant-journey.mjs 启动多账号流程。原测试将教师课次推进到当前时间时与已排课程重叠，数据库拒绝。调整夹具模拟时间避开已有课程，在原隔离库从正式课签到继续。机构负责人授权北校区管理人，验证无法访问南校区。通过浏览器上传 501 名合成学员，核对 25 条分页、编号检索、CSV 跨页 501 条、整班排课保留 501 个名额。隔离时钟推进课次后，签到 4→3，手工续包 3→5。下载班级月报核对消课 1、续包 2。撤销权限后无法重读。

最终生成类型并 npm run build 成功，375px 浏览器在同库重新登录，新导入 2 人，机构负责人批量从北校区分到南校区另一班，剩余分别保持 5、6。下载机构经营 CSV，核对导入消课 1、续包 2。合并脚本后未从空库整体重跑。npm run test:e2e -- --reporter=line 20/20。

隔离库 psql 运行 test-campus.sql 和 REL-27 八组脚本，九组回滚测试全部通过。test-campus-volume.sql 另以 10 批事务导入 30,000 条，3,541 ms，首页 33 ms，第 1,200 页 66 ms，学号搜索 94 ms，500 条导出分块 29 ms，最终回滚。仅一次数据库测试，非并发或线上浏览器性能承诺。未向线上插入测试名册。

## REL-27 · 机构经营与每日工作台

npm test -- --maxWorkers=3 通过 87 个文件、373 项，jsdom 输出两条跨文档导航未实现提示。npm run typecheck、npm run lint 和 npm run format:check 通过。

候选版本为基于 25d6d11 引入本节的提交。隔离 Supabase + 本地 Next 生产构建，MERCHANT_LOCAL_TEST=isolated node scripts/test-merchant-journey.mjs。机构从首页咨询待办进入，完成分配、跟进、二次邀约、家长预约和改期。第一次给正式课排教师时，脚本选用了上一阶段已撤权的账号，未能提交。修正为仍获校区授权的代课教师后，复用原夹具重新登录，从本次课排课继续。完成试听转正、正式课签到、人工续包、再次签到和负责人登记教师出勤。对照本月 1 人转正、3 节课包消耗、7 节续包，南校区 0 人转正，2020-01 无课次。课程及时间由隔离夹具准备，未收款。

新增跨月待办及按咨询家庭分组的漏斗后重新生成类型并 npm run build 通过。375px 浏览器重新登录复核 5 个阶段均为 1 户、消课与续包、本人的到期跟进筛选、点名清单和横向溢出，继续执行机构隔离、切换及导航检查通过。未从空库一次性重跑整段。npm run test:e2e -- --reporter=line 20/20。

psql 回滚验证 test-provider-operations.sql 及 REL-25 七份 SQL 全部通过，覆盖负责人改派保留历史业绩、教师更正不改变学员出勤、重复提交版本冲突、非法校区、员工和家长权限。测试站带账号业务旅程未执行。

## REL-25 · 学员档案与招生运营

npm test -- --maxWorkers=3 通过 86 个文件、370 项，jsdom 输出两条跨文档导航未实现提示。npm run typecheck、npm run lint 和 npm run format:check 通过。

候选为基于 7ffb9c9 引入本节的提交。隔离 Supabase + 本地生产构建通过 MERCHANT_LOCAL_TEST=isolated node scripts/test-merchant-journey.mjs 验证。家长咨询，机构在分配选单选中当前在职负责人，混合逗号标签去重，按日期与标签筛选，发送另一个日期的试听邀请。家长确认后改期，原场次确认数 1→0，新场次 0→1。试听出席后报名正式课并签到，2 节剩 1 节，手工续 3 节后剩 4 节，再预约并出席后剩 3 节。课程和时间由隔离夹具准备，未收款。

首次脚本在续包后按姓名定位余额卡时匹配到试听和正式课两条记录。改用姓名和课程共同定位，在原夹具从续包验证处继续，后续步骤通过。最后增强二次邀请筛选、邀请记录和改期文案，npm run build 通过。用同一隔离数据在 375px 重新登录，核对改期历史、二次邀请筛选、累计转正率（样本 1/1）、续包增加 7 节（两个孩子分别 4 和 3，排除赠课）、无横向溢出及家长剩余 3 节，独立检查通过。补入相应脚本断言后未从空库整段复跑。npm run test:e2e -- --reporter=line 20/20。

psql 回滚事务验证 student-operations、admissions、course-plans、student、teaching、booking-rules、free-enrollment 共七组通过。包括机构员工分配与移除、通知、标签、并发版本冲突、档案反馈和内部函数权限。线上未创建测试学员。

## REL-24 · 学员与招生

npm test -- --maxWorkers=2 通过 86 个文件、368 项，jsdom 输出两条跨文档导航未实现提示。npm run typecheck、npm run lint、npm run format:check 均通过。

候选为基于 d086fa4 引入本节的提交。npm run build 通过。隔离 Supabase + 本地生产构建，用 MERCHANT_LOCAL_TEST=isolated node scripts/test-merchant-journey.mjs 启动，Podman SSH 握手在报名取消、提醒重查两处中断。核实数据库状态后，使用同一隔离夹具分段恢复浏览器步骤，最终 PASS。脚本已针对命令开始前的 SSH 握手失败增加一次重试，未复跑全程单次执行。

家长为已有家庭添加第四个孩子并发起咨询，机构端设 1 节余额和到期当天提醒、回复咨询、添加内部记录并邀请。测试脚本在隔离库准备免费试听与 2 节正式课包，推进课次时间。家长从站内通知分别确认，机构两次签到，手机宽度下核实转正、搜索和剩余 1/2。重复检查后家长只收到一条对应低余额通知。后续完善未点名状态和双语提示，重建后 npm run test:e2e -- --reporter=line 20/20。

psql 事务回滚验证 test-admissions、test-course-plans、test-student、test-teaching、test-booking-rules、test-free-enrollment 六份脚本通过。含满班、重复邀请、过期版本、非负责人权限、到期和临期去重。未使用线上测试用户，不代表真实支付或自然定时执行已验收。

## REL-23 · 预约规则与课时包管理

候选为基于 5c728dd 引入本节的提交。npm run build、npm run typecheck、npm run lint 通过。隔离 Supabase 与生产构建执行 MERCHANT_LOCAL_TEST=isolated node scripts/test-merchant-journey.mjs，一次通过。机构负责人保存提前 2 小时请假、14 天补课、提前 1 小时取消、缺席扣课和 60 天有效期。家长端核对规则后预约，完成请假审批、补课、转班、签到、反馈。4 节开包用 1，赠 2，冻结、解冻、延期 10 天，过期后续 4 节 30 天，剩余 9。课次推进和到期时间由隔离夹具控制，没有等待自然到期，没有真实交易。

psql 在隔离库运行 test-booking-rules.sql、test-course-plans.sql、test-student.sql、test-teaching.sql 和 test-free-enrollment.sql，事务回滚均通过。覆盖旧规则快照、超时取消、超期补课、越权赠课、冻结暂停有效期、过期预约、重复写入。调整不含补课的通知后重新跑预约规则及学员 SQL 通过。

npm run test:e2e -- --reporter=line 首次 18/20，浏览器页面崩溃，系统可用物理内存一度约 23 MB。关闭已用完的隔离存储容器后原配置重跑 20/20，26 秒。未宣称远端 CI 或线上带账号验收。

npm test -- --maxWorkers=2 通过 85 个文件 366 项。jsdom 两次提示未实现跨文档导航。

## REL-22 · 课程定价、课时与分类

基于 c3f3e03 引入本节的候选提交。npm run typecheck、npm run lint、npm run build 均通过。npm test -- --maxWorkers=3 通过 84 个文件 363 项，jsdom 提示两次未实现跨文档导航。

MERCHANT_LOCAL_TEST=isolated node scripts/test-merchant-journey.mjs 一次通过。全新隔离 Supabase、真实 Auth 与 Playwright 测试账号，覆盖后台分类、机构审核、邀请、创建 CAD 89.90 四课时包、班次免费覆盖、排课、家长报名与候补、请假代课、双孩补课与转班、点名、反馈、余额及跨机构隔离。补课目标班由测试夹具创建并推进完成状态，未等待真实下课时间。家长页面核对已签到孩子剩余 3，另一人预约 1。未实际收款。

psql 事务回滚通过 test-course-plans.sql、test-student.sql、test-teaching.sql、test-free-enrollment.sql。五种形式都有数据库实测，包含 12.99 CAD 继承、班次覆盖、整班连报与重放、名额变化、超额阻止、迟到更正及缺席。学员测试最初在开课时间之后失败，隔离夹具调整到未来后通过。

npm run test:e2e -- --reporter=line 在开发服务器先后 19/20 和 18/20，首页超时及目录导航等待失败。在同一隔离库用 next start 运行生产构建，原超时配置下 20/20 通过，33 秒。Next 日志出现响应流提前关闭，需继续关注路由切换。以上为本地结果，未声明云端 CI 或线上多角色验收。

## REL-21 · 多孩报名与学习记录

基于 23e6315 引入本节的候选提交。npm run typecheck、npm run lint、npm run build 通过。npm run test:e2e -- --reporter=line 通过 20/20。

隔离 Podman Supabase，使用真实 Auth、PostgREST、PostgreSQL 和 Playwright 测试账号。MERCHANT_LOCAL_TEST=isolated node scripts/test-merchant-journey.mjs 在创建第二个班次的夹具时因缺少 session_locations 中断，修正并另行回滚验证夹具。商家认领、排课和添加两个孩子已走页面。复用同一隔离库重新登录，从报名分段续跑，未声称整份脚本一次通过。

首次英文报名页面存在时间格式空格不一致和选项丢失。修复后核对确认页姓名和两条不同 child_id。机构批假后第一名学员补课，第二人转班，原课次占用 2 → 0，新班 0 → 2。只给第一人签到，测试夹具推进至 completed，授课教师发布反馈，家长查看，第二人仍未点名。测试未等待真实下课时间。

psql 运行 scripts/test-student.sql 和 test-teaching.sql 均回滚通过，后者使用重试后的隔离账号别名。包含跨家庭隔离、撤回、驳回、版本过期、未签到禁止反馈、历史保护、重复报名和目标班满员保留原名额。未在 hosted 环境写入测试账号或学员数据。

npm test -- --maxWorkers=4 通过 83 个文件 353 项。jsdom 两次提示未实现跨文档导航。

## REL-20 · 教师排班、请假与签到

候选为 7c0f0ab 后引入本节的提交。本地 npm run typecheck、npm run lint、npm run build 通过。npm test -- --maxWorkers=4 通过 82 个文件、350 项，jsdom 两次提示未实现跨文档导航。npm run test:e2e -- --reporter=line 通过 20/20。

隔离 Supabase 使用完整迁移、测试账号和真实数据库。MERCHANT_LOCAL_TEST=isolated node scripts/test-merchant-journey.mjs 通过，覆盖认领审核、双校区、邀请教师与员工、课程班次、主讲、报名与候补、请假代课、调课、家长站内通知、签到刷新及迟到更正和撤销、权限回收及多机构切换。

scripts/test-teaching.sql 事务回滚验证跨校区重叠拦截、紧邻可排、批量冲突原子回滚、新课继承、过期版本、请假撤销及驳回、候补禁止签到与权限隔离。test-campus-access.sql、test-private-address.sql、test-free-enrollment.sql 回归通过。上述结果不代表远端 CI、线上登录验收或正式发布批准。

## REL-19 · 校区、教师与团队权限

基线 8b8cdfe 加本节提交。Windows 本地 npm run typecheck、npm run lint、npm run build 通过。npm test -- --maxWorkers=4 通过 81 文件 337 项，jsdom 仍有两条导航未实现提示。npm run dev:e2e 配合 npm run test:e2e -- --reporter=line 通过 20/20。首轮新增测试选中了语言表单的同名 next，改为定位登录表单，并修复语言切换丢失机构查询参数。

隔离 Podman Supabase 运行 scripts/test-merchant-journey.mjs。首轮完成报名候补和取消，末尾团队页 46 秒超过 45 秒导航限制。调整撤权检查顺序，提前关闭用完的页面，保留原限制。第二组独立测试邮箱、种子机构与课程名重跑 PASS。覆盖两校区添加、校区补全机构城市、错误邮箱拒绝、教师仅看北校区课表、员工可看招生不能邀请、课程发布、班次和课次自动选址、免费报名与候补、撤销教师与员工权限、取消及跨机构拒绝。

隔离库运行 scripts/test-campus-access.sql、scripts/test-private-address.sql、scripts/test-free-enrollment.sql 通过并回滚。校区断言覆盖跨机构选址、重复邀请、重复接受、匿名执行限制、非负责人撤权拒绝、教师与员工停权。隔离库已清理。验证使用自动确认的合成账号和手动分享链接，未验证真实邮件投递、远程 CI 或正式环境。

## REL-18 · 商家入驻、多机构与地址

基线 a81fa89 加本节所在提交。Windows 本地 `npm run typecheck`、`npm run lint`、`npm run build` 成功。`npm test -- --maxWorkers=4` 80 文件 330 项通过，jsdom 仍有两条导航未实现提示。`npm run dev:e2e` 配合 `npm run test:e2e -- --reporter=line` 19/19 通过。

隔离 Supabase 运行 `scripts/test-merchant-journey.mjs` 通过。包括新建、认领、补件、审核、发布、排课、报名与候补、取消、越权拒绝、家长地址保存回显、其他账号为空、同一账号创建两机构并 A → B → A 切换。核对每次工作台名称、场地可见性和地图链接，并检查公开机构导航目的地。两份 SQL 断言 `scripts/test-private-address.sql` 和 `scripts/test-free-enrollment.sql` 均通过并回滚。隔离库已移除。

375px 浏览器实测资料、机构入口、创建、认领页无横向溢出。拒绝定位仍可手填。复制地区时保留已填城市。定位成功建议仅做单元测试，未发送真实设备位置。未启动实际导航。

已向绑定的线上测试库执行 `supabase db push --linked`，仅应用 20261229000000 私人地址迁移，后续 dry-run 无待迁移项。未在线上写入测试账号或家庭资料。以上不代表远程 CI、真实 GPS 或正式发布验收。

## REL-17 · 家长与机构工作空间分离

基线 06d7e8d 加本节所在提交。Windows 本地运行 `npm run lint`、`npm run typecheck`、`npm run build` 成功，构建列出 Proxy。`npm test -- --maxWorkers=4` 通过 79 文件 325 项。测试使用固定域名避免 NextRequest 将回环地址规范化为 localhost，并清理跨用例渲染残留。jsdom 仍输出两条导航未实现提示。

`npm run dev:e2e` 配合 `npm run test:e2e -- --reporter=line` 与商家流程并跑时目录和分类页超时，单独复跑 19/19 通过，45.7 秒。未更改超时配置。隔离 Podman Supabase 运行 `scripts/test-merchant-journey.mjs` 首轮在已登录登录页回跳超时。按 Next.js 目录约定移动代理后使用第二组账号、另一家种子机构和不同课程名重跑通过。覆盖开店、认领证据、补件、审批、发布、排课、免费报名、候补、名册取消、越权拒绝、家庭与机构互切以及管理员入口。首组数据运行 `scripts/test-free-enrollment.sql` 断言通过并回滚。隔离环境已清理。

线上 Supabase CLI dry-run 无待应用迁移。未对线上执行写入脚本。上述结果不覆盖邮件确认、支付、远程 CI 或正式发布。

## REL-14 · 1c5d9ee 加工作树修改

- npm test 通过 75 个文件、287 项，118.17 秒。jsdom 仍有两条跨文档导航提示。含真实表单组件提交、校验、继承和过期编辑反馈。Stripe 请求通过拦截 fetch 检查机构付费条件、账户路由和平台费，不代表沙箱结算。
- npm run typecheck、npm run lint、npm run build 均退出 0，构建包含 /admin/commissions。
- Podman 使用独立无外部网络的 PostgreSQL 17、GoTrue 及 postgres-meta。重放 54 份旧迁移及新迁移，加载本地 seed。Storage 仅使用最小兼容表及函数满足历史 DDL，未测试附件。通过公开 signup 创建两个合成用户。生成类型新增 66 行，未手改。
- psql -v ON_ERROR_STOP=1 运行 scripts/test-commission-rules.sql，断言通过并回滚。覆盖非管理员拒绝、管理员保存、旧版本冲突、超限费率、跨机构隔离、独立覆盖和继承、1 月 31 日起三个月、20 亿分小计、免费佣金及历史订单。脚本只用于带本地 seed 和指定合成注册用户的隔离库。临时容器已清理。
- 本批未运行 GitHub CI、Playwright 管理员实测、Stripe 沙箱或远程迁移。上一批浏览器失败仍待处理。

## 自主开发第一批 · 1c5d9ee 加工作树修改

| 检查                                                                           | 结果                                                                                                                                       |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| npm run typecheck、npm run lint、npm run build                                 | 均退出 0，Next 生产构建成功                                                                                                                |
| npm test                                                                       | 最终 73 文件、273 项通过，112.63 秒。仍有两条 jsdom 跨文档导航提示                                                                         |
| npm test -- src/modules/inquiries src/modules/payments src/modules/enrollments | 5 文件、16 项通过。适配器新增测试修改前 5 失败、1 通过，修改后 6 项通过                                                                    |
| npm run format:check                                                           | 清理原有源码格式差异，修正迭代中的两份文档后全仓通过                                                                                       |
| supabase migration list --linked                                               | 只读比对 54 对版本，差异 0，最新 20261225000000                                                                                            |
| supabase gen types typescript --linked --schema public                         | 输出仅在临时目录比对。32 个表名、95 个函数名集合一致。生成器元数据、JSON 空值和无参数类型写法存在差异，未改仓库类型。未验证 RLS 或真实订单 |

Playwright 使用下述 3101 无凭据隔离副本，复制第一批源代码和测试后运行，后续咨询修改用单元和组件测试验证。整套 120 秒超时，2 通过、3 失败、12 未运行。用同一配置和 --grep 分组补跑余下 12 项，分别为 4/6、0/3、0/3 通过。共 6 项通过、11 项失败，不能视为整套通过。深色样式通过，移动菜单已成功到达目录筛选，随后缺目标机构。9 项目录、分类、认领或详情用例失败，2 项匿名跳转失败，日志有 SupabasePublicConfigError。未降低断言或延长超时。临时服务器已停止。

本机 Podman 正在运行，但停止的旧 Supabase 容器绑定 0.0.0.0，未启动。未执行云端写入、真实支付、数据库集成、双账户或 GitHub CI 验收。适配器测试拦截网络请求，仅验证请求构造。

## 初始审计记录（以下为修改前结果）

**适用范围更正**：负责人确认使用线上 Supabase 并已绑定 GitHub。核实 Git 远端为 GitHub，Supabase CLI 存在关联项目，本机 .env.local 的 Supabase URL 指向回环地址。对关联云端 Auth 健康端点的匿名请求返回 HTTP 401，仅表明网关可达。未验证 GitHub 集成同步、线上迁移、真实业务数据或部署环境。Docker 只涉及本地栈，以下失败不能推断线上数据库故障。

Windows，1c5d9ee，Node v24.15.0，npm 11.12.1。主工作树沿用现有依赖，干净安装与无凭据复测在临时目录进行。未修改仓库测试或放宽超时。

| 命令                                                                           | 结果 | 证据                                                                                                   |
| ------------------------------------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------ |
| npm ci --prefer-offline --no-audit --no-fund --fetch-retries=1                 | 通过 | 隔离复制清单与锁文件，安装 480 包，约 3 分钟。未做依赖漏洞扫描                                         |
| npm run lint                                                                   | 通过 | 退出 0                                                                                                 |
| npm run typecheck                                                              | 通过 | tsc --noEmit 退出 0                                                                                    |
| npm test                                                                       | 通过 | 69 文件、261 测试，126.76 秒。jsdom 打印两次未实现跨文档导航提示                                       |
| npm run build                                                                  | 通过 | Next 16.3.1，编译 8.9 秒，生成进度 41/41                                                               |
| npm run format:check                                                           | 失败 | 首次 42 文件，整理本轮文档后复跑剩 35 个 src 文件，包括 src/app/account/layout.tsx。未批量修改业务代码 |
| npm run dev:e2e -- --hostname 127.0.0.1 与 npm run test:e2e -- --reporter=line | 失败 | 3100 端口，加载本地配置，首页和发现超时，120 秒上限，2 失败、15 未运行                                 |
| 独立 preview 复测                                                              | 失败 | 17 项中 5 通过、12 失败，约 2 分钟                                                                     |

## 复测条件和失败归因

用 git checkout-index 导出同一版本到干净安装目录，不复制本地环境文件。设置 ELUMI_ENV 为 preview，应用地址指向本地 3101。npm run dev -- --port 3101 --hostname 127.0.0.1，预热首页与发现页，复制 Playwright 配置仅改端口，npm run test:e2e -- --config=preview.config.ts --reporter=line。两台临时服务均已停止。此次运行使用 Windows 开发服务器，Linux CI 生产构建门禁仍待独立验证。

- 通过首页多视口、语言切换、基础键盘导航、健康接口和响应头。
- 8 项与目录、搜索、分类、详情、认领展示相关。服务端记录 SupabasePublicConfigError。src/modules/providers/server.ts:60 依赖 RPC，supabase/seed.sql:19 提供测试期望的示例，默认 CI 未启动该栈。中文目录标题还与错误提示部分匹配。需分别验证无配置降级和有数据旅程。
- 2 项匿名重定向失败。/account 和 /admin/taxonomy 停留原 URL，未证明获得受保护内容。应复测配置缺失和正常会话两种路径。
- 1 项移动菜单断言同时匹配导航与页脚 Providers。tests/e2e/home.spec.ts:120–130 应限定导航区域，两个链接均指向 /providers。
- 1 项深色强调色预期 rgb(56,189,248)，实际 rgb(45,212,191)，与 src/app/globals.css:52 一致。核准设计和对比度后统一断言。
- 独立筛选健康、响应头、键盘、深色、两项跳转复测，3 通过、3 失败，未计入全量总数。上述问题归 REL-07，验收要求保留语义断言，完整套件通过。

## 性能与受阻项

首次开发服务器首页 15.9 秒，其中编译 15.5 秒。发现页 14.9 秒，其中应用处理 14.6 秒。并发质量检查、开发编译和数据环境均可能影响读数。无凭据预热后发现页曾为 66 毫秒，但内容不等价。未测生产负载、LCP 或 INP。

docker ps 无法找到 Docker 命令，配置的本地 API 127.0.0.1:54321 TCP 探测失败。未执行 db:lint、RLS、并发、附件、真实认证和档案 E2E，未操作远程库。没有独立通用 test:integration 脚本。补测顺序见 [测试指南](../docs/TESTING.md)。未执行外部支付或生产发布。

## REL-15 补测（1c5d9ee 加未提交工作区）

本节更新上述本地环境结论。使用回环隔离 Podman PostgreSQL、GoTrue 与 PostgREST，非云端。迁移至第 56 版并载入 seed。旧附件迁移使用兼容占位对象，不能证明 Storage 或完整 Supabase 栈可用。测试结束已清理本轮临时服务和测试库。

- psql 执行 scripts/test-commission-rules.sql 和 scripts/test-reviewed-enrollment.sql 均通过并回滚。包含变价、重复提交、满额、主动候补、取消释放、停课与收费拦截。未做多连接抢位。
- npm run test:e2e -- --reporter=line 通过 17/17（49.6 秒）。随后扩展的 npm run test:e2e -- --config=playwright.enrollment.config.ts 通过 1/1（51.6 秒）。375px 实测访客进入、注册回跳、核对修改、免费确认、刷新找回、取消、付费咨询及账户读取。查库三个测试场次的占位、预订和确认计数均为零。注册采用测试自动确认，未验证外部邮件。
- 浏览器测试之后增加缺地点提示、未知场次取消保护及取消或退款后重试保护。npm test -- src/modules/enrollments src/app/account/enrollments 通过 16/16。未在这些补丁后重复浏览器套件。
- npm run lint、npm run typecheck、npm run build、npm run format:check 及 git diff --check 已通过。首次咨询重试用例遇到按钮尚未启用，改为等待按钮恢复。新增订单页测试曾误载 server-only，现仅在测试中隔离通知动作。Vitest 的 jsdom 导航警告仍存在。
- 以上均为本地证据。无 GitHub CI、线上升级、Stripe 实收、退款、出席或发布签署证据。复测见 [报名旅程](ENROLLMENT_JOURNEY.md)。
- 最终 npm test -- --maxWorkers=5 通过 77 个文件、301/301 项（78.18 秒）。最终生产构建通过。

## REL-16 商家流程（1c5d9ee 加未提交工作区）

- npm test -- --maxWorkers=4 通过 79 个文件、316/316 项。jsdom 仍报告跨文档导航不支持。随后删除新建表单不可达的旧默认值，修正名额提交条件语句。最终 npm test -- src/modules/providers/**tests**/merchant-workflow.test.tsx src/modules/occurrences/components/occurrence-manager.test.tsx 通过 15/15。组件测试隔离服务端动作，不能证明数据库权限或持久化。
- 本地 npm run dev:e2e -- --hostname 127.0.0.1 与 npm run test:e2e -- tests/e2e/merchant.spec.ts --reporter=line 通过 1/1。首次定位器同时匹配页眉和注册表单，限定注册区域后通过。375px 检查创建和认领两条路径的登录注册回跳、目标参数与页面宽度，未创建真实账号。未复跑全套浏览器测试。
- 最终 npm run lint 无警告，npm run typecheck 与 npm run build 通过。未增加依赖、迁移或执行生产发布。其余缺口见[机构旅程](MERCHANT_JOURNEY.md)。

## REL-16E 实际商家旅程（1c5d9ee 加工作区）

- 环境为本机回环网关和 Podman 隔离网络，PostgreSQL、GoTrue、PostgREST、Storage 均为运行中的真实服务。载入 56 版和 seed 后重现未定价导致无法报名，执行迁移 57 后复测。未使用外部邮件，测试注册自动确认。管理员角色由隔离库测试夹具分配，认领审批和新建机构启用由管理员实际操作页面。
- 三组共 15 个合成账号。首组分步定位并修复问题，第二组首次分类加载异常后登录重试，第三组使用 scripts/test-merchant-journey.mjs 连续通过。匿名认领跳转、附件上传和打开、要求补件、补交说明、批准、发布、排课、发放一个名额、首个家长确认、第二位家长候补、商家筛选及取消、家长复核和跨机构拒绝均有运行证据。
- 清理前查库，3 家新建机构均已启用，另 3 份认领获批，3 份证明，3 个已发布课程和开课计划，3 个场次均释放已确认名额。最终 3 笔已取消、3 笔候补，没有自动递补。
- psql 执行 scripts/test-free-enrollment.sql 成功并回滚。断言匿名无执行权、跨机构和停用成员受限、恢复后可见、过期版本拒绝、正价不能被覆盖。npm run test:e2e -- --reporter=line 通过 18/18。npm run lint 与 npm run typecheck 通过。环境与本地服务已清理。
- 限制及复现见[商家旅程](MERCHANT_JOURNEY.md)。没有云端升级、外部支付或正式发布。
- 最终 npm test -- --maxWorkers=4 通过 79 个文件、318/318 项（110.53 秒），jsdom 仍有两条跨文档导航提示。npm run build、npm run format:check、git diff --check 均通过。

## 线上测试同步

本次已在关联的 Elumi360 测试项目应用迁移 55–57，复查无待执行项。迁移前后核心业务记录总数一致。未同步本地合成数据。当前域名用于测试，正式域名另定。部署核验见 [部署说明](../docs/DEPLOYMENT.md)。
