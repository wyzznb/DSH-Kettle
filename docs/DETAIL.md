# Kettle 转换工作台 · 功能说明

## 做什么

- 在右侧栏打开 Kettle 的 `.ktr`（转换）和 `.kjb`（作业）XML 文件，不经过服务器上链。
- 画布展示步骤/条目和连线：点选、拖动节点、平移、缩放、适应画布。
- 在属性面板编辑名称、描述、数据库连接、SQL、目标表、字段映射（fields / compare / remove / meta 等以 XML 子块形式编辑）。
- 静态校验：空名称、重名、悬空连线、循环连线、孤立步骤、缺少 SQL / 目标表 / 连接等。
- **插件内试跑**（轻量模拟执行器）：在浏览器里用生成的测试数据按禁用连线以外的拓扑顺序执行，不连接真实数据库。
- **生成测试数据**：读取「表输入」的 SQL 选择列或「生成记录」的字段定义，生成示例行。
- 导出：另存为 `*-edited.ktr/.kjb`、复制 XML 全文。只做文件级兼容，不改动 kettleweb:9.0 的服务端。

## 不做什么（一期范围）

- 不执行真实数据库读写，不连接 kettleweb:9.0 / Carte / Spoon。
- 不读取 CSV / Excel / JSON / XML 输入文件。
- 不注册到 Kettle 的插件体系，不支持 Kettle 插件（step plugin）的加载。
- 不编辑步骤类型（type 只读），不模拟全部 Kettle 步骤类型（未知类型按直通处理并告警）。

## 支持模拟的步骤类型

| 类型 | 中文 | 模拟方式 |
|---|---|---|
| TableInput | 表输入 | 解析 SQL 的 SELECT 字段并生成测试行 |
| RowGenerator | 生成记录 | 按字段定义生成测试行 |
| TableOutput / InsertUpdate / Update / Delete | 表输出 / 插入更新 / 更新 / 删除 | 直通，不写库 |
| FilterRows | 过滤记录 | 按 compare/condition 条件分流到真/假分支 |
| SelectValues | 字段选择 | 按 fields/rename 选择并重命名、按 remove 删除字段 |
| Constant | 常量 | 追加常量字段（无输入时生成一行） |
| SortRows | 排序记录 | 按字段升/降序排序 |
| StreamLookup | 流查询 | 按 lookup 键做内存左连接 |
| Dummy | 空操作 | 输出 0 行 |
| 其它 | — | 文件/接口输入类输出 0 行并告警，其余直通并告警 |

## 助手读写桥接

- 插件打开文件后，客户端把内容同步到 Host 的 `/kettle-bridge` 状态路由；用户编辑推送新版本，Host 同时保留打开时的原版本。
- `kettle_read`：用户编辑过返回编辑后的版本（`source: edited`），否则返回原版本（`source: original`）。
- `kettle_write`：传入完整 XML 替换插件内容，支持 `expected_version` 防冲突；插件约 1 秒内刷新并标记为已编辑（可撤销）。

## 文件与安装

- 包名 `@local/dsh-kettle`，通过插件管理器以本地包目录安装，应用修改后刷新页面即可。
- 工具测试：`node test/logic.test.mjs`（纯函数与模拟执行器单测，无需浏览器）、`node --test test/bridge.test.mjs`（Host 桥接单测）。
- 示例：`sample/门诊测试.ktr`、`sample/作业测试.kjb`。

## 已知限制

- 试跑是浏览器内的轻量模拟，不保证与 Kettle 9.0 的执行语义完全一致。
- 文件导入/导出使用浏览器文件选择与下载；某些受限的 WebView 环境可能需要「复制 XML」兜底。
- 一次只打开一个文件；编辑不会写回原文件，需另存后覆盖。
