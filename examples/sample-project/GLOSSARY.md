# linkshort 领域词汇表

短链服务的统一领域语言（零实现细节）。

- **ShortLink**：由唯一 **ShortCode** 映射到目标长链接（Target URL）及可选过期时间的只读记录。_Avoid_: 链接对象, 记录
- **ShortCode**：6–8 位 Base62 唯一短标识，作为公开访问路径与主键。_Avoid_: key, hash, token
- **RedirectHit**：一次短链跳转产生的访问计数事件。_Avoid_: 点击日志, 访问流水
- **Scratchpad**：`scratch/` 临时隔离区，存放一切一次性探索脚本与调试产出，随时可整目录清空。_Avoid_: 临时目录
