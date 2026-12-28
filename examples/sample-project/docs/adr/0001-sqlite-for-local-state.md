# 单节点生产存储选用 SQLite WAL 模式

在单机日访问量低于百万级阶段，我们选用本地 SQLite（WAL 模式）作为 `Storage` 唯一持久化引擎，而非引入独立 PostgreSQL 集群。这样可以保持零外部运维依赖，且 `LinkStore` Seam 保留了未来平滑替换 Postgres Adapter 的逃生口。

## Considered Options
- **PostgreSQL**：并发写入更强，但前期增加部署与备份复杂度，超出当前单节点规模需求。
