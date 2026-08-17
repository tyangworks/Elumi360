# Elumi360 — TASK-001 Repository Foundation

**Task ID:** TASK-001  
**名称：** Repository Foundation / 项目工程基础  
**所属 Phase：** Phase 0 — Foundation  
**优先级：** P0 / Blocker  
**任务类型：** Engineering Foundation  
**依赖：** 无  
**阻塞任务：** TASK-002 及之后所有开发任务  
**产品：** Elumi360  
**架构：** Modular Monolith  
**状态：** Ready for Implementation

---

# 1. Objective

建立 Elumi360 的基础代码仓库，使后续 AI Coding Agent 能在一个统一、可测试、可维护、规则明确的工程环境中持续开发。

TASK-001 完成后，项目必须已经具备：

- Next.js Web Application
- React
- TypeScript Strict Mode
- Tailwind CSS
- shadcn/ui 基础配置
- ESLint
- Prettier
- Vitest
- React Testing Library
- Playwright
- 标准目录结构
- 环境变量基础规范
- 统一 npm scripts
- 基础错误处理
- 基础 Health Check
- Git ignore
- AGENTS.md
- 工程文档目录
- GitHub Actions CI
- 最小 Unit Test
- 最小 E2E Test
- Production Build 可通过

本 Task **不实现任何 Elumi360 业务功能**。

---

# 2. Business Context

Elumi360 最终是：

> 面向家庭与课外活动机构的本地课程、Camp 和活动发现、报名及管理平台。

未来系统将包含：

```text
Public Marketplace

Family Activity OS

Provider Growth OS

Admin Console

AI Layer
```

但 TASK-001 只建立这些功能未来可以安全生长的工程基础。

本阶段最重要目标不是“做出页面”，而是：

> 建立一套后续几十甚至上百个 AI Task 都可以遵循的稳定开发环境。

---

# 3. Architecture Decision

采用：

# Modular Monolith

即：

- 单一 Next.js 应用
- 单一代码仓库
- 单一部署单元
- 内部按业务 Domain 模块化

V1 不采用：

- Microservices
- Kubernetes
- 独立 API Server
- 独立 Node backend
- Nx
- Turborepo
- Kafka
- Redis Cluster
- GraphQL
- Elasticsearch

未来如果规模需要，可以再拆。

---

# 4. Repository Strategy

V1 使用单应用 Repository。

推荐最终结构：

```text
elumi360/
│
├── src/
│   ├── app/
│   │
│   ├── modules/
│   │
│   ├── components/
│   │   ├── ui/
│   │   └── shared/
│   │
│   ├── lib/
│   │
│   ├── config/
│   │
│   ├── types/
│   │
│   └── styles/
│
├── public/
│
├── docs/
│   ├── PRODUCT.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── BUSINESS_RULES.md
│   ├── PERMISSIONS.md
│   ├── UI_SYSTEM.md
│   └── TESTING.md
│
├── specs/
│   └── phase-00/
│       └── TASK-001.md
│
├── tests/
│   ├── e2e/
│   ├── fixtures/
│   └── helpers/
│
├── scripts/
│
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── AGENTS.md
├── README.md
├── package.json
├── package-lock.json
├── tsconfig.json
├── eslint.config.*
├── prettier.config.*
├── playwright.config.*
├── vitest.config.*
├── components.json
├── .env.example
├── .gitignore
└── next.config.*
```

---

# 5. Important Directory Rules

## `/src/app`

只负责 Next.js routing。

例如：

```text
src/app/page.tsx
src/app/layout.tsx
src/app/api/health/route.ts
```

不得逐渐把所有业务逻辑写进：

```text
page.tsx
layout.tsx
route.ts
```

这些文件应该保持轻量。

---

# 6. `/src/modules`

所有未来核心业务 Domain 放在这里。

预留模块：

```text
src/modules/
├── auth/
├── family/
├── provider/
├── program/
├── session/
├── search/
├── trial/
├── crm/
├── enrollment/
├── attendance/
├── waitlist/
├── payment/
├── credit/
├── review/
├── notification/
├── analytics/
├── ai/
└── admin/
```

TASK-001 可以创建这些空目录或者仅建立说明文件。

禁止在 TASK-001 编写其中的业务代码。

---

# 7. Module Internal Convention

未来每个复杂模块建议采用：

```text
modules/session/
├── domain/
├── services/
├── repositories/
├── schemas/
├── actions/
├── components/
├── types/
└── tests/
```

不是所有模块必须拥有所有目录。

遵循：

> 有需要才创建。

禁止提前制造大量空文件。

---

# 8. `/src/components`

分为：

```text
components/ui/
```

用于 shadcn / 通用 UI Primitive。

例如未来：

```text
button
dialog
input
select
badge
card
```

以及：

```text
components/shared/
```

用于跨 Domain 的产品组件。

业务专用 Component 应尽量留在对应：

```text
modules/*/components
```

---

# 9. `/src/lib`

只能放真正跨模块的技术基础能力。

例如未来：

```text
date
errors
validation
logger
http
ai
```

禁止形成：

```text
utils.ts
helpers.ts
misc.ts
common.ts
```

这种长期无限增长的垃圾文件。

---

# 10. `/src/config`

负责：

- 应用配置
- 环境变量解析
- Feature config
- Runtime config

业务逻辑不得直接在各处调用：

```typescript
process.env.SOMETHING
```

以后环境变量应该通过统一 Config Layer 获取。

TASK-001 需要建立基础结构。

---

# 11. Runtime

使用：

# Node.js Active LTS

初始化项目时：

- 使用当前正式 LTS
- 禁止使用 experimental / nightly Node
- 将实际 Node major version 固定在：

```text
.nvmrc
```

或等效配置。

例如：

```text
22
```

如果实施时当前项目环境已有明确受支持版本，则遵循项目已有版本。

---

# 12. Package Manager

统一使用：

# npm

原因：

- Node 官方默认
- 开发环境兼容性最好
- Windows 用户容易维护
- AI Agent 支持稳定
- 避免 pnpm/yarn/npm 混用

Repository 必须只保留：

```text
package-lock.json
```

不得同时存在：

```text
yarn.lock
pnpm-lock.yaml
```

---

# 13. Framework

使用：

# Next.js

要求：

- 使用实施时最新 **stable** release
- 禁止 Canary
- 禁止 RC
- 使用 App Router
- 使用 `src/` directory
- 使用 TypeScript
- 使用 React Server Components 默认模型

安装完成以后 package-lock 固定实际版本。

不得在以后 Task 中未经明确升级任务随意改变 Next.js major version。

---

# 14. TypeScript

必须启用：

# Strict Mode

至少：

```json
{
  "compilerOptions": {
    "strict": true
  }
}
```

不允许关闭 strict 来逃避错误。

禁止：

```typescript
any
```

作为默认解决方案。

只有确有原因才允许：

```typescript
unknown
```

然后显式 narrowing。

---

# 15. Path Alias

配置：

```text
@/*
```

指向：

```text
src/*
```

例如：

```typescript
import { something } from "@/lib/something";
```

禁止大量：

```typescript
../../../../../
```

---

# 16. Tailwind CSS

配置 Tailwind。

TASK-001 只建立基础 CSS 系统。

不要在此 Task 设计完整 Elumi360 UI。

建立：

```text
src/app/globals.css
```

保留：

- CSS variables
- Tailwind base
- light theme 基础
- dark theme 扩展能力

但 Dark Mode 是否正式开放由后续 UI Task 决定。

---

# 17. shadcn/ui

初始化 shadcn/ui。

需要生成：

```text
components.json
```

配置路径：

```text
@/components
@/components/ui
@/lib
```

TASK-001 最多安装一个基础组件用于验证，例如：

```text
Button
```

不得在此阶段安装几十个无用组件。

后续按需增加。

---

# 18. Formatting

配置 Prettier。

必须支持：

```bash
npm run format
npm run format:check
```

避免 AI Agent 每次产生不同代码风格。

建议规则：

```text
semicolons: true
singleQuote: false
trailingComma: all
```

具体格式一旦确定：

> 后续 Task 不得自行改变。

---

# 19. ESLint

配置 ESLint。

必须至少覆盖：

- Next.js
- React
- TypeScript
- unused variables
- basic import correctness

命令：

```bash
npm run lint
```

CI lint 不能自动 fix。

Developer 本地可以：

```bash
npm run lint:fix
```

---

# 20. Testing Stack

使用：

### Unit / Component

```text
Vitest
React Testing Library
@testing-library/jest-dom
```

### E2E

```text
Playwright
```

---

# 21. Vitest

配置：

```text
vitest.config.*
```

支持：

```bash
npm run test
npm run test:watch
npm run test:coverage
```

测试环境能够正确加载：

```text
jsdom
```

---

# 22. Minimum Unit Test

TASK-001 必须至少提供一个真实测试。

不要写无意义：

```text
expect(true).toBe(true)
```

可以测试首页品牌元素。

例如：

```text
render homepage

expect:
"Elumi360"
exists
```

测试目的是证明：

```text
Vitest
+
React Testing Library
+
Next.js component
```

能够协作运行。

---

# 23. Playwright

建立：

```text
playwright.config.*
```

配置：

```text
baseURL
webServer
```

允许执行：

```bash
npm run test:e2e
```

Playwright 应自动启动测试 Server。

---

# 24. Minimum E2E Test

创建：

```text
tests/e2e/home.spec.ts
```

验证：

```text
GET /
```

可以正常访问。

至少断言：

- HTTP 页面成功加载
- 页面出现 `Elumi360`

另外创建 Health Check E2E 或 API test。

---

# 25. Health Check

实现：

```text
GET /api/health
```

返回：

```json
{
  "status": "ok",
  "service": "elumi360-web"
}
```

HTTP：

```text
200
```

TASK-001 Health Endpoint 不检查：

- Supabase
- Stripe
- AI
- Resend

因为这些服务尚未集成。

以后可以扩展 readiness checks。

---

# 26. Homepage

TASK-001 不开发正式 Landing Page。

只建立简单 Foundation 页面。

例如：

```text
Elumi360

Project foundation is running.
```

页面要求：

- Responsive
- Semantic HTML
- 无 console error
- 可访问
- 使用基础 Tailwind
- 可以使用 shadcn Button 验证 UI 配置

不得花时间设计 Marketing homepage。

Landing Page 属于后续独立 Task。

---

# 27. Root Layout

必须配置：

```text
<html lang="en">
```

后续 TASK-008 i18n 将修改语言处理。

Metadata 暂时：

```text
title: Elumi360
description: Classes, camps and activities for families.
```

正式 SEO 后续处理。

---

# 28. Environment Variables

创建：

```text
.env.example
```

TASK-001 暂时不要放真实 Secret。

例如只提供：

```text
NEXT_PUBLIC_APP_NAME=Elumi360
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

不要：

```text
SUPABASE_KEY
STRIPE_KEY
OPENAI_KEY
```

因为尚未进入对应 Task。

---

# 29. Environment Validation

建立基础 env config：

```text
src/config/env.ts
```

不要在应用中直接散落：

```typescript
process.env.NEXT_PUBLIC_APP_NAME
```

使用统一配置对象。

可以使用 Zod。

例如概念：

```typescript
env.APP_NAME
env.APP_URL
```

如果关键变量缺失：

在 Server startup / build 环节明确报错。

---

# 30. `.gitignore`

必须包括：

```text
node_modules
.next
.env
.env.local
.env.*.local
coverage
playwright-report
test-results
.DS_Store
```

允许提交：

```text
.env.example
```

绝对不能提交：

```text
.env.local
```

---

# 31. npm Scripts

`package.json` 至少提供：

```json
{
  "scripts": {
    "dev": "...",
    "build": "...",
    "start": "...",
    "lint": "...",
    "lint:fix": "...",
    "typecheck": "...",
    "format": "...",
    "format:check": "...",
    "test": "...",
    "test:watch": "...",
    "test:coverage": "...",
    "test:e2e": "..."
  }
}
```

实际命令根据工具配置。

必须保证：

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

全部可以独立运行。

---

# 32. Typecheck

新增：

```bash
npm run typecheck
```

应执行类似：

```bash
tsc --noEmit
```

TypeScript 错误：

> 不得通过关闭 strict 或大量 `@ts-ignore` 解决。

---

# 33. README.md

README 不是营销页面。

必须包含：

## Project

Elumi360 简短介绍。

## Requirements

Node / npm。

## Installation

```bash
npm install
```

## Local Development

```bash
npm run dev
```

## Testing

```bash
npm test
npm run test:e2e
```

## Quality

```bash
npm run lint
npm run typecheck
npm run build
```

## Environment

说明：

```text
cp .env.example .env.local
```

## Architecture

简要说明 Modular Monolith。

## Documentation

指向：

```text
/docs
/specs
AGENTS.md
```

---

# 34. AGENTS.md

这是 TASK-001 最重要的 Deliverable 之一。

以后所有 Coding Agent 开始工作前必须阅读。

至少包含以下规则。

---

## 34.1 Project Identity

```text
Project: Elumi360

Architecture:
Modular Monolith

Frontend:
Next.js + React + TypeScript

Primary database:
Supabase/PostgreSQL
(to be introduced in TASK-003)
```

---

## 34.2 General Agent Rules

Coding Agent 必须：

1. 阅读当前 Task Specification。
2. 阅读相关 `/docs`。
3. 不修改无关模块。
4. 不自行增加产品功能。
5. 不自行发明 Business Rule。
6. 新 dependency 必须有明确必要性。
7. 优先使用已有 dependency。
8. 新代码必须 TypeScript strict compatible。
9. 必须添加必要测试。
10. 完成后必须运行相关 Quality Gates。

---

# 34.3 No Guessing Rule

如果业务规格不明确：

不得自行决定重要业务规则。

应记录：

```text
TODO-BUSINESS-RULE
```

并在最终报告中指出。

但纯技术实现细节可以使用合理工程判断。

例如：

可以自行决定：

```text
function name
small internal helper structure
```

不能自行决定：

```text
refund rule
trial capacity
user permission
payment behavior
```

---

# 34.4 Database Rule

虽然 TASK-001 尚未启用数据库，但 AGENTS.md 必须提前写明：

> 后续所有 Database Schema 修改必须通过新的 Supabase Migration 完成。

禁止：

- 手工修改 Production Schema
- 修改已经执行过的 Migration
- AI 自动 DROP Production Data

---

# 34.5 Security Rule

禁止：

```text
hardcoded secrets
API key in client
password logging
payment data logging
```

Authorization 必须：

> Server-side enforcement

后续 Supabase Domain：

> RLS mandatory where applicable.

---

# 34.6 UI Rule

AI 不得为每个功能创建完全不同视觉体系。

必须优先：

```text
components/ui
shared design patterns
```

---

# 34.7 Test Rule

重要 Business Rule：

必须有测试。

Bug 修复：

必须尽量增加 regression test。

---

# 34.8 Completion Report

每个 Agent 完成 Task 后必须输出：

```text
Summary

Files changed

Dependencies added

Migrations created

Tests added

Commands executed

Acceptance criteria status

Assumptions

Known issues / TODOs
```

---

# 35. `/docs/ARCHITECTURE.md`

TASK-001 创建第一版。

至少明确：

```text
Modular Monolith
Next.js App Router
Domain Modules
Shared UI
No Microservices in V1
```

并解释：

页面层不得承担复杂 Business Logic。

未来目标：

```text
UI
↓
Action / Controller
↓
Domain Service
↓
Repository
↓
Database
```

但不要为了模式而过度抽象简单功能。

---

# 36. `/docs/PRODUCT.md`

TASK-001 创建基础版本。

只需包含：

```text
Elumi360 product definition

Parents / Families

Providers

Marketplace

Family Activity OS

Provider Growth OS
```

不要复制整份 PRD。

并注明：

> Detailed product requirements live in the master PRD and individual Task Specifications.

---

# 37. `/docs/DATABASE.md`

TASK-001 暂时只创建原则。

内容：

```text
Database implementation starts in TASK-003.

Database:
PostgreSQL / Supabase

Rules:
UUID identifiers
timestamptz
migrations
RLS
audit-sensitive actions
```

不得提前创建业务表。

---

# 38. `/docs/BUSINESS_RULES.md`

TASK-001 只创建规则框架。

写明：

> Business rules are defined by Task Specifications.

以及：

> Coding Agents must not invent business rules when a specification is silent.

---

# 39. `/docs/PERMISSIONS.md`

建立初始角色概念：

```text
Guardian
Provider Member
Admin
```

但明确：

> Permission implementation begins in later tasks.

---

# 40. `/docs/UI_SYSTEM.md`

初始记录：

- Tailwind
- shadcn/ui
- Mobile-first
- Accessibility
- Shared design system
- Semantic status tokens

完整 UI System 在 TASK-007 建设。

---

# 41. `/docs/TESTING.md`

至少记录：

```text
Vitest
React Testing Library
Playwright
```

测试原则：

```text
Unit
Integration
E2E
```

以及运行命令。

---

# 42. GitHub Actions CI

建立：

```text
.github/workflows/ci.yml
```

触发：

```text
pull_request
push to main
```

CI 至少执行：

```text
npm ci
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

---

# 43. CI E2E

TASK-001 可以加入最小 Playwright E2E。

推荐加入：

```text
npm run test:e2e
```

但如果浏览器安装显著增加 CI 复杂度，可以：

- 正确配置 Playwright
- 保证本地 E2E 运行
- 后续在专门 CI Task 扩大 Browser Matrix

TASK-001 最少应证明至少一个 E2E 测试真实通过。

---

# 44. Dependency Rules

AI 不得因为“方便”随意加入大型 dependency。

例如 TASK-001 不需要：

```text
axios
lodash
moment
redux
zustand
react-query
prisma
drizzle
firebase
```

除非当前规格明确要求。

优先使用：

- Browser API
- React
- Next.js
- TypeScript

只有明确价值才新增 package。

---

# 45. Date Library

TASK-001 不安装日期库。

时间 / DST 是后续 Session Task 的重要业务问题。

届时单独决定。

---

# 46. State Management

TASK-001 不安装 Redux / Zustand。

默认：

```text
React state
Server Components
URL state
```

如果以后确实需要 client global state，再通过 Architecture Decision 增加。

---

# 47. API Client

TASK-001 不安装 Axios。

优先：

```text
fetch
```

---

# 48. Error Architecture

创建基础：

```text
src/lib/errors/
```

或者单文件：

```text
src/lib/errors.ts
```

只建立通用技术 Error 基础。

例如概念：

```text
AppError
```

支持：

```text
code
message
cause
```

但不要创建未来几十种业务 Error Code。

业务 Error 在对应 Task 定义。

---

# 49. Logging

TASK-001 建立最小 logger abstraction。

禁止未来代码到处：

```typescript
console.log(...)
```

生产代码应该逐步通过统一 Logger。

TASK-001 不需要接：

- Sentry
- Datadog
- Logtail

可以建立轻量 wrapper。

生产环境应避免输出敏感 Debug 信息。

---

# 50. Accessibility Baseline

Foundation 页面必须：

- semantic heading
- keyboard accessible
- visible focus
- no obvious contrast issue
- no inaccessible click-only div

以后所有 UI Task 延续。

---

# 51. Responsive Baseline

最低检查尺寸：

```text
375px mobile
768px tablet
1440px desktop
```

Foundation page 不应水平 overflow。

---

# 52. Browser Baseline

主要目标：

- current Chrome
- current Safari
- current Edge
- current Firefox

不支持 Internet Explorer。

---

# 53. Out of Scope

TASK-001 明确禁止实现：

- Supabase integration
- Database schema
- Authentication
- Google Login
- Provider
- Family
- Child
- Program
- Session
- Search
- Trial
- CRM
- Payment
- Stripe
- Email
- SMS
- OpenAI integration
- Admin
- Analytics
- 正式 Landing Page
- 正式双语系统
- 正式 Dark Mode

这些属于后续 Task。

---

# 54. Security Requirements

即使只是 Foundation，也必须：

### No Secrets

Repository 无真实 Secret。

### Dependency Safety

不得安装废弃或明显无人维护 package。

### Client Boundary

未来 Secret 不得进入：

```text
NEXT_PUBLIC_*
```

除非其本身就是 public configuration。

### No Unsafe HTML

Foundation 不使用：

```text
dangerouslySetInnerHTML
```

---

# 55. Performance Requirements

Foundation 页面：

- 无大型 JS dependency
- 无无意义客户端 Component
- Server Component 优先
- 不包含大型图片
- 不包含第三方 tracker

目标：

> 保持一个非常干净的 Next.js baseline。

---

# 56. Developer Experience

运行：

```bash
npm install
npm run dev
```

后，开发者应可以访问：

```text
http://localhost:3000
```

无需额外复杂步骤。

---

# 57. Expected Homepage

不要求严格视觉一致。

至少应显示：

```text
Elumi360
```

及基础状态文本。

例如：

```text
Classes, camps and activities for families.

Development foundation ready.
```

---

# 58. Health Endpoint Acceptance

访问：

```text
GET /api/health
```

响应：

```json
{
  "status": "ok",
  "service": "elumi360-web"
}
```

Status Code：

```text
200
```

Content-Type：

```text
application/json
```

---

# 59. Unit Test Acceptance

执行：

```bash
npm test
```

必须：

```text
PASS
```

至少一个有效测试。

---

# 60. E2E Acceptance

执行：

```bash
npm run test:e2e
```

至少：

```text
home page loads
Elumi360 visible
health endpoint healthy
```

通过。

---

# 61. Build Acceptance

执行：

```bash
npm run build
```

不得产生：

- TypeScript error
- ESLint blocking error
- unresolved import
- build failure

---

# 62. Quality Gate

任务完成前 AI 必须实际执行：

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
```

如果其中某项无法执行：

必须明确说明原因。

不能写：

> “应该可以通过。”

必须报告真实结果。

---

# 63. Acceptance Criteria

## AC-001

Given 一个全新的开发环境  
When 执行：

```bash
npm install
npm run dev
```

Then Elumi360 可以正常启动。

---

## AC-002

访问：

```text
/
```

能够看到：

```text
Elumi360
```

---

## AC-003

访问：

```text
/api/health
```

获得 HTTP 200 JSON。

---

## AC-004

TypeScript Strict Mode 已启用。

---

## AC-005

运行：

```bash
npm run typecheck
```

结果成功。

---

## AC-006

运行：

```bash
npm run lint
```

结果成功。

---

## AC-007

运行：

```bash
npm test
```

至少一个真实 Unit / Component Test 成功。

---

## AC-008

运行：

```bash
npm run test:e2e
```

至少一个 Playwright E2E 成功。

---

## AC-009

运行：

```bash
npm run build
```

Production Build 成功。

---

## AC-010

CI Workflow 已存在并执行：

```text
format check
lint
typecheck
test
build
```

---

## AC-011

Repository 中不存在真实 Secret。

---

## AC-012

存在：

```text
AGENTS.md
```

并包含 AI Coding Rules。

---

## AC-013

存在完整：

```text
/docs
```

基础工程文档。

---

## AC-014

存在：

```text
/specs/phase-00/TASK-001.md
```

保存本 Task Specification。

---

## AC-015

目录架构符合 Modular Monolith 原则。

---

# 64. Definition of Done

TASK-001 只有在以下全部满足后才可以标记：

```text
DONE
```

必须：

- Application starts
- Homepage renders
- Health API works
- TypeScript strict
- ESLint configured
- Prettier configured
- Tailwind configured
- shadcn initialized
- Vitest configured
- Playwright configured
- Unit test passing
- E2E passing
- Production build passing
- CI created
- README complete
- AGENTS.md created
- docs created
- no secrets
- no unrelated business features
- no known Critical issues

---

# 65. Required AI Completion Report

Coding Agent 完成以后必须按以下格式报告：

## Summary

说明完成了什么。

## Files Created

列出新文件。

## Files Modified

列出修改文件。

## Dependencies Added

列出 package 和用途。

## Commands Executed

列出：

```text
npm run format:check
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
```

以及每项：

```text
PASS / FAIL
```

## Acceptance Criteria

逐项：

```text
AC-001 PASS
AC-002 PASS
...
```

## Assumptions

说明技术假设。

## Known Issues

如果没有：

```text
None
```

## Business Decisions Required

正常情况下 TASK-001：

```text
None
```

---

# 66. Coding Agent Implementation Prompt

将本 TASK 文件保存为：

```text
/specs/phase-00/TASK-001.md
```

然后将下面 Prompt 交给 Coding Agent：

```text
You are implementing Elumi360 TASK-001: Repository Foundation.

Before making any changes:

1. Read /AGENTS.md if it exists.
2. Read /specs/phase-00/TASK-001.md completely.
3. Read all currently available relevant files under /docs.
4. Inspect the existing repository before modifying anything.

Implement TASK-001 exactly according to the specification.

Important constraints:

- Elumi360 uses a Modular Monolith architecture.
- Use Next.js App Router with TypeScript strict mode.
- Use npm as the package manager.
- Use the latest stable framework versions available at implementation time; do not use canary, RC, beta, or experimental releases unless explicitly required.
- Do not implement any business functionality.
- Do not add Supabase, authentication, Stripe, OpenAI, email, SMS, analytics, or marketplace functionality.
- Do not add unnecessary dependencies.
- Do not change requirements simply to make tests pass.
- Do not disable TypeScript strictness.
- Do not solve TypeScript problems with widespread `any`, `@ts-ignore`, or eslint disables.
- Do not hardcode secrets.
- Keep Server Components as the default unless client behavior is required.
- Keep the foundation simple and maintainable.

Required deliverables include:

- Next.js application
- TypeScript strict configuration
- Tailwind CSS
- shadcn/ui initialization
- ESLint
- Prettier
- Vitest
- React Testing Library
- Playwright
- standard repository structure
- /api/health
- minimal Elumi360 foundation homepage
- README.md
- AGENTS.md
- /docs foundation
- .env.example
- CI workflow
- passing unit/component test
- passing E2E test

Before declaring completion, run:

npm run format:check
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build

Fix all issues caused by your implementation.

Do not report success for a command that was not actually executed.

At completion report:

1. Summary
2. Files created
3. Files modified
4. Dependencies added and why
5. Commands executed and PASS/FAIL results
6. Acceptance Criteria AC-001 through AC-015
7. Assumptions
8. Known issues
9. Any unresolved questions

Do not make unrelated changes.
```

---

# 67. Reviewer Agent Prompt

TASK-001 编码完成后，不要立即进入 TASK-002。

先交给另一个 AI Agent Review：

```text
Review the implementation of Elumi360 TASK-001.

Read:

/AGENTS.md
/specs/phase-00/TASK-001.md
/docs/*

Do not modify code yet.

Verify:

1. Repository architecture
2. Next.js configuration
3. TypeScript strictness
4. npm package management
5. dependency necessity
6. Tailwind configuration
7. shadcn configuration
8. ESLint
9. Prettier
10. Vitest
11. React Testing Library
12. Playwright
13. CI workflow
14. environment variable handling
15. secrets exposure
16. health endpoint
17. accessibility baseline
18. unnecessary Client Components
19. unnecessary dependencies
20. whether any business functionality was implemented prematurely

Also independently inspect whether these commands should pass:

npm run format:check
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build

Report findings only.

Use severity:

CRITICAL
HIGH
MEDIUM
LOW

For every finding provide:

- file
- issue
- why it matters
- recommended fix

Finish with one recommendation:

APPROVE
APPROVE WITH MINOR FIXES
REQUEST CHANGES
```

---

# 68. TASK-001 Final Principle

TASK-001 的目标不是：

> 建很多东西。

而是：

> 让后面的 100 个 Task 都建立在一个不会轻易失控的工程基础之上。

因此成功标准是：

**简单、严格、稳定、可测试、AI 容易理解。**

而不是：

**技术栈越多越专业。**