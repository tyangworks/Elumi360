# Architecture

## 2026-12-26 运行路径

48 个页面入口与 6 个 Route Handler 共用一个 Next.js 16 应用。公开目录由 Server Component 并行请求机构、课程和分类。交互表单调用领域 Server Actions，后者经验证身份的 Supabase SSR 客户端访问表或 RPC。库存锁和订单变更在 PostgreSQL，Checkout 在应用服务端，回调入口独立。因此数据库提交成功后仍可能发生外部请求失败。

继续保留单体。当前优先完善事件持久化、补偿及授权边界。接口见 [API](API.md)，计算与并发见 [算法](ALGORITHM.md)。

Elumi360 is a Modular Monolith: one Next.js App Router application, one repository, and one deployment unit. V1 does not use microservices.

Domain modules belong in `src/modules`. Shared UI belongs in `src/components`, and cross-domain technical capabilities belong in `src/lib`. Route files in `src/app` should remain lightweight and must not accumulate complex business logic.

Future domain flow is generally:

```text
UI → Action / Controller → Domain Service → Repository → Database
```

This is a guideline, not a reason to add abstractions that simple functionality does not need.
