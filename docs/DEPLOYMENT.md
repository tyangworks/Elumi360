# 候选发布流程

1. 固定提交与锁文件，按 .nvmrc 使用 Node 24。执行 .github/workflows/ci.yml 中的安装、格式、Lint、类型、测试、构建和 Linux Playwright。无凭据环境与真实本地数据验收分别记录。
2. 依据 ENVIRONMENT.md、src/config/env 和 .env.example 核对环境、站点地址、Supabase 公开配置、认证回跳与服务端设置。验证未批准的交易能力已隔离。缺支付配置时当前代码可能回退模拟。
3. 在隔离环境核对迁移历史、RLS、类型、Storage 和恢复点。使用脱敏数据演练恢复。不得把本地 seed、调试链接或真实凭据放入制品。
4. 预发布核对 runtime-identity，生产用部署记录核对提交，该接口应为 404。检查 health、目录真实读取、登录恢复、认领、咨询、告警及适用交易路径。
5. 若发生租户混读、订单不一致或关键路径失效，停止放量，隔离受影响写入，按兼容性回退应用，核对账本与数据。数据库经批准使用修复迁移或经过演练的恢复流程。记录负责人、时间和复测结果。

流程为建议，未执行部署。

## 线上测试环境

负责人确认 elumi360.vercel.app 和当前关联的 Elumi360 Supabase 用于线上测试。GitHub 默认分支为 master。正式上线另用新域名，域名、切换时间和正式发布仍待确认。Vercel 分支部署的环境标签与业务验收状态分开看待。不得将本地测试夹具或账号导入线上。

本次使用 supabase db push --linked --dry-run 核对 55 至 57 号迁移，随后仅推送迁移。再次预演返回 upToDate，线上版本数 57。迁移前后用户、机构、课程、报名及认领总数一致。以 GitHub 提交对应的 Vercel 状态和测试域名健康检查核验应用部署。.github/workflows/ci.yml 当前仅对 main 推送和拉取请求触发，master 推送本身不代表 Actions 已执行。
