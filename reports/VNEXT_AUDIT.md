# vNext 修订 2 · 差距审计与交付顺序

2027-01-01，基线 master ddc920b，GitHub 状态 Vercel success，测试域 elumi360.vercel.app。应用 0.1.0，Next 16.3.1 App Router、React、TypeScript、@supabase/ssr、PostgreSQL。以根目录 ELUMI-NEXT-2027-01-01 为需求来源。本文区分规范观察、复测与代码证据。原工作树的两份日志不纳入版本。

## M0 基线

托管库只读抽查得到 public 68 表均启用 RLS、52 条 public 策略、1 个存储桶、3 个 cron 任务。仓库 84 份原迁移，未见 supabase/functions 目录。策略数量不能证明授权正确。身份经 src/modules/auth 取得 claims，平台角色、provider_memberships、校区和授课范围分别管理。配置见 src/config/env，托管密钥值未读取。匿名移动端打开首页、Discover、示例详情均 HTTP 200。下表未复测的内容不得继承原报告 PASS。

| 观察           | 基线判断与定位                                                                                                                                                                     | 后续验收                                   |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| B01–03         | 部分。9 家 active。supabase/seed_demo_live.sql 的示例和线上同名，src/app/page.tsx 显示计数，public_list_discoverable_programs 仅查 active/published。描述质量无法靠名称判断        | E01 来源预览、人工审核、列表与详情统一门禁 |
| B04–06         | 失败。Markham 单独有课，加 stem 返回 0。线上 LEGO 的 category slug 就是 stem，20260909000001:75 只比中英文名称。src/app/discover/page.tsx:157 直出机构过滤值。中文关键词可找到结果 | E02 新迁移及三语测试                       |
| B07            | 部分。src/modules/discovery/components/nearby-map-view.tsx 有地图，精确地址未核实                                                                                                  | T39 未核实提示                             |
| B08、12–13、25 | src/modules/families/types.ts:34、family-manager.tsx 两处和 20261225000000:104 同为 2035；线上未来年份计数 0。验证邮件、历史删除、退出清理未全重跑                                 | E03 校验新增和修改、历史保护               |
| B09–11         | 部分。src/modules/enrollments、inventory 有报价、报名和候补；原预览不证明机构已收款                                                                                                | E05–07 隔离事务与竞争测试                  |
| B14–15         | src/modules/families、profiles 已有收藏及偏好，未重跑多设备                                                                                                                        | T53                                        |
| B16–19         | src/app/provider、modules/providers、teaching、campus 已有申请和工作台。向导、图片与授权撤销待验                                                                                   | E08、E11                                   |
| B20            | 失败。reviews/actions.ts 直接 upsert published，20261225000000 的作者写策略只核对本人，评价组件默认五星。仅取消默认值无法解决资格问题                                              | E04 参加证明、禁止自评、审核与直接写负测   |
| B21–22         | 部分。三语入口存在，详情仍有二分文案。条款及隐私仅框架                                                                                                                             | E12 和 G4 专业审查                         |
| B23–24         | 已有 scripts/test-register-journey.mjs 等隔离用例。缺完整直付、退款及全角色、真机证据                                                                                              | E09–11 与 G2                               |

## 实施顺序与验收合同

| 批次 / 状态       | 依赖与代码范围                                                             | 交付与验收                                                                            |
| ----------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| M1 E01 P0 缺失    | A00，providers、programs、sitemap、目录 RPC                                | 来源、审核、可见性分开。先按 seed 主键预览，人审存疑项，不自动删改。T01–03 逐入口验证 |
| E02 P0 部分       | E01，discovery、taxonomy、categories                                       | 先修独立查询错误，再统一可见性、别名、分页总数。T04–06                                |
| E03 P0 部分       | A00，families、family_children                                             | 先拒未来年份，再检查授权撤销、历史停用。T07–11                                        |
| E04 P0 部分       | E01/03，providers、reviews、inquiries                                      | 认领审核、评价资格、隐私工单 T12–15                                                   |
| E11 P0 部分       | 贯穿 M1，supabase/migrations、Storage                                      | 普通 JWT、撤权、跨租户、私有文件、缓存 T16–20、53                                     |
| M2 E05/06 P0 部分 | M1，programs → sessions → occurrences → occurrence_inventory → enrollments | 报价快照、多人原子免费确认、排队、限时保留、幂等及末位 20 并发 T21–28                 |
| E07 P0 缺失       | E05/06，payments、provider_payment_accounts、payment_records               | 收款版本、复制、私有凭证与 OCR 降级、人工到账唯一核实、异常及退款记录 T29–36、57–64   |
| M3 E08 P0 部分    | E01/04/11/05，provider/create、admin、admissions                           | 合成机构审核至报名名册 T37，向导与定位 T38–39                                         |
| E09/10 P1 部分    | E08/11，teaching、learning、campus                                         | 排课出勤、家庭记录、请假补课、导入认领及账本冲正 T40–47                               |
| M4 E12–14 P1 部分 | E02/05/07，lib/i18n、app、notifications                                    | 三语时区、移动键盘、SEO、事务通知、客服和性能 T48–56，T53/56 按 P0                    |
| E07 外链 P1 未验  | G2                                                                         | 机构 Stripe/PayPal 官方链接仅限审核商户与固定总额匹配，回跳不确认 T65–71              |
| M5 P2 未开放      | G4 和另行批准                                                              | 独立 SaaS Billing T72–75，不影响家庭订单。未来 Connect T76 单独批准                   |

## 支付与权限边界

src/modules/payments/adapter.ts 有 Stripe-Account 与 application_fee_amount，src/app/api/webhooks/stripe/route.ts 为旧入口。模拟受本地环境和地址限制。旧代码依赖密钥，不能假设部署配置永久关闭。未验证线上商户归属、历史交易或事件重放。保留历史和配置，G2 前须显式隔离旧渠道并复核所有写入口。P0 免费或家长直接向机构普通 e-Transfer，平台不经手课程资金。申报、截图预审、库存保留、机构核对、正式名单各自独立。无凭证也能核对，超期不自动确认。无核实渠道时禁止收费。未新增支付密钥。

| 对象           | 允许范围                                 | 尚缺证据                           |
| -------------- | ---------------------------------------- | ---------------------------------- |
| 公开目录       | 匿名只看合规内容                         | 种子与暂停状态、API、缓存          |
| 家庭档案       | 本人，授权监护人按孩子限定               | 邀请过期、撤权、历史删除           |
| 名单及教学     | 本校区经理、已分配教师、相关家庭         | 跨机构与撤销后的实时读写           |
| 认领证据与财务 | 审核职责、机构授权财务及本人订单分别隔离 | Storage 签发、审计、到账去重和撤权 |

G0 仍缺恢复演练，G1–G4 未放行。只同步测试环境。回退时可回滚应用，保留新增校验和兼容旧名称的 RPC。数据库修复另发向前迁移，不重置或改写历史。

## 实测与尚缺的验收

基线 ddc920b → 3926e11。隔离 Podman 网络 none，PostgreSQL、GoTrue、PostgREST、Storage，从 84 个迁移和 seed.sql 初始化后增量执行 20270118000000。postgres-meta 重新生成类型，无内容变化。旧 seed_demo_live.sql 叠加时报 arts 编码唯一冲突，未重置，改用独立 fixture。测试账号通过普通注册，不向外发信。

- npm run build、npm run typecheck、npm run lint 通过。npm test -- --maxWorkers=2 通过 88 文件 377 测试，jsdom 两条跨文档导航提示。生产构建在 127.0.0.1:3100 执行 npm run test:e2e -- --reporter=line，20/20。npm run format:check 未通过，仅根目录用户规范不符合 Prettier，保持原稿不变。
- MERCHANT_LOCAL_TEST=isolated 下 node scripts/test-vnext-guards.mjs。初次 fixture 文本需显式转换 program_status，修正后实测两个家庭、编辑刷新、未来年份、跨家庭读写及三语分类筛选通过。DB 负测用 authenticated 角色和测试主体，另用两位 GoTrue 普通账号通过 REST 验证本人合法写、跨家庭读改、伪造归属及未来年份，不代表 Storage 全矩阵。
- scripts/test-reviewed-enrollment.sql 临时将两处预设测试邮箱查询绑定到本次注册的两位合成账号，事务断言通过并回滚。验证无通道拒付、两人免费确认、请求重放、满额候补、取消释放、停课后不再报价。
- node scripts/test-register-journey.mjs 初次家长刷新未见教师回复。原断言会匹配输入草稿，改为等输入清空且持久化消息恰好一条，保留断网与重发检查。再跑通过 375px、252 人、余额 6→5→6→5、反馈确认、双向回复和成长档案。不据此认定长时间并发已通过。
- supabase db push --linked --dry-run 仅一份新增迁移，无角色或种子。测试库执行后再次 dry-run 已同步。Markham + stem 和大写 STEM 均由 0 变 1。scripts/audit-directory-origin.sql 以种子主键和 slug 比对，7 家 active 匹配，关联全部 4 门 published，其余 2 家需人工核验。仅输出汇总，不认定真实性。没有写入线上测试报名。

以下按完整验收口径归组。BLOCKED 包含已做部分验证但仍缺必要证据的组合项。

| 用例   | 结果    | 证据或缺项                                                                           |
| ------ | ------- | ------------------------------------------------------------------------------------ |
| T01–02 | FAIL    | 已发现普通目录仍有种子来源，测试站标识不能替代统一谓词                               |
| T03    | NOT RUN | 审核恢复负测                                                                         |
| T04–05 | BLOCKED | 组合及分类页三语通过，尚缺跨页总数和别名全覆盖                                       |
| T06    | NOT RUN | 回退与异常别名                                                                       |
| T07    | BLOCKED | 现有仅年份模型，合法编辑及非法格式已测                                               |
| T08    | PASS    | 当前年份加一，浏览器、schema、受限 SQL 和普通 JWT 经 REST 新增及修改均拒绝，原值保留 |
| T09    | BLOCKED | 跨家庭档案读改通过，报名范围待测                                                     |
| T10–13 | NOT RUN | 完整监护、历史注销和认领审核                                                         |
| T14    | BLOCKED | 作者策略无资格条件，未向线上提交评价                                                 |
| T15–20 | NOT RUN | 工单及全角色负测                                                                     |
| T21–28 | BLOCKED | 已跑免费交易及取消子集，报价变更、完整名单、20 并发与占位超时未全验                  |
| T29–36 | BLOCKED | 无完整机构核对、OCR 及退款记录                                                       |
| T37–40 | NOT RUN | 完整入驻与排程                                                                       |
| T41    | BLOCKED | 更正与家庭查看已跑，全部角色边界未跑                                                 |
| T42–43 | NOT RUN | 请假和跨机构日历                                                                     |
| T44    | BLOCKED | 余额恢复通过，未覆盖全部并发分录                                                     |
| T45–49 | NOT RUN | 导入、认领、退款、全站语言和 DST                                                     |
| T50–56 | BLOCKED | 部分移动及公开页已测，真机、通知、缓存、性能及备份恢复不足                           |
| T57–64 | BLOCKED | 直付与凭证隔离尚未交付                                                               |
| T65–76 | NOT RUN | 可选支付、独立 SaaS 和未来 Connect 未放行                                            |

### 后续候选 e8431a6

测试站及 Vercel 域名在 layout 显示三语提示并设 noindex，sitemap 不列出链接。新构建、受影响文件 ESLint、4 项定向测试及 20 项公开 E2E 再次通过。当前仍需逐机构来源、公开接口和交易门禁。线上验证独立于隔离测试。

## 测试站复测与 CI

cf5754f 已在 GitHub master 和 Vercel 确认。375px Chromium 实测 /discover?category=stem&locality=Markham 与 /categories/stem，英中法分类及目标课、无横向溢出、内测提示和 noindex 通过，/sitemap.xml 无 loc。测试域名未做真实报名。此前 CI 仅监听 main，未覆盖 master。后续工作流同时监听二者，在临时 runner 通过仓库迁移及 seed.sql 准备独立 Supabase，构建及 E2E 只接回环地址。CI 成败以对应提交的 Actions 结果为准。
