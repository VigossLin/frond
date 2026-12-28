# 系统架构与模块拓扑

本文件维护全局模块拓扑、Seam 总览与架构硬不变量；单模块接口与坑点见 `docs/specs/<mod>.md`。

## 模块拓扑

| Module | 代码路径 | 核心 Seam | 模块事实库 | 状态 |
|---|---|---|---|---|
| `Api` | `src/api/` | HTTP Router + `LinkStore` 注入 | `docs/specs/api.md` | 已投产 |
| `Storage` | `src/storage/` | `LinkStore` 接口（SQLite / 内存 Fake） | `docs/specs/storage.md` | 已投产 |

## 硬不变量
1. `src/api/` 只能通过 `LinkStore` 接口读写数据，不直接依赖底层数据库驱动。
2. 单元测试面向 `LinkStore` 与 HTTP Handler 接口，使用内存 Fake 注入，零外部网络/磁盘副作用。
3. 一次性调试脚本一律放 `scratch/`，提交前由 `/wrap` 清空。
