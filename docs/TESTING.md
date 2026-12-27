# Testing

## 发布验证补充

结果见 [测试报告](../reports/TEST_REPORT.md)。按相同提交先跑无凭据 CI，再在隔离栈运行 npm run db:lint、package.json 中各 `test:*:rls`、`test:*:concurrency`、test:provider-claim-evidence:storage 以及 test:e2e:auth 和 test:e2e:profiles。证据测试需启用 Storage，默认 supabase:start 排除了 storage-api。不得对远程库运行本地脚本。

补测顺序为跨家庭与跨机构授权、咨询零行与失败、分类深链、库存并发与计费边界、沙箱支付重复事件及退款。每次记录候选版本、环境、数据前置条件、断言、通过失败数和跳过原因。

The repository uses Vitest and React Testing Library for unit/component tests, and Playwright for end-to-end tests.

Test layers:

- Unit: isolated technical and domain behavior
- Integration: boundaries between application pieces
- E2E: browser-visible journeys and HTTP behavior

Run unit tests with `npm test`.

For local Windows browser E2E tests, start the development server in one terminal:

```bash
npm run dev:e2e
```

Then run the browser tests in a second terminal:

```bash
npm run test:e2e
```

Local Playwright tests assume `http://127.0.0.1:3100` is already running and do not manage the server lifecycle. Stop the local server with `Ctrl+C` when finished.

GitHub Actions is the authoritative automated E2E gate. CI builds the application and uses Playwright's Linux `webServer` lifecycle through `npm run test:e2e:ci` and `npm run start:e2e`.
