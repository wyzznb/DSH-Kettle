# DSH Kettle 转换插件

DeepSeek Harness（DSH）右侧栏插件：在 DSH 里打开、编辑、校验并插件内试跑 Kettle 的 `.ktr` / `.kjb` 文件。解析、编辑与模拟执行都在浏览器端完成，不连接 kettleweb / Carte / Spoon，也不写真实数据库。

## 功能特性

- **打开与画布**：打开 `.ktr` / `.kjb`，还原步骤、连线、备注；支持点选、拖动节点、平移、缩放、适应画布。
- **步骤专属编辑框**：双击步骤打开 kettleweb 风格对话框，已对齐 PDI 9.0 XML 标签的有表输入、表输出、插入/更新、更新、过滤记录、增加常量、获取系统信息、获取 XML 数据、字段选择、值映射、JSON 输出等；其余步骤暂用通用属性编辑框。表输入、表输出、插入/更新、更新、增加常量、获取系统信息、字段选择、JSON 输出等均支持各自属性页。
- **调色板**：按 PDI 9.0 核心对象补齐 51 类转换对象 + 5 类作业对象（输入 / 输出 / 转换 / 流程 / 脚本 / 查询 / 连接 / 统计）。
- **连线与跳线**：节点右侧圆点拖线建立跳线；点选跳线可改起止、启停、删除。
- **静态校验**：空名称、重名、悬空连线、循环连线、孤立步骤、缺少 SQL / 目标表 / 连接等。
- **插件内试跑**：用生成的测试数据按拓扑顺序模拟执行（不连接真实数据库），查看每步输入输出。
- **生成测试数据**：读取「表输入」的 SQL 选择列或「生成记录」的字段定义生成示例行。
- **撤销 / 重做**：`Ctrl+Z` 撤销，最多 15 步。
- **自动恢复**：关闭标签或刷新/重启后重新打开插件，自动恢复上次打开的转换（含未导出的编辑内容）。
- **导出**：另存为 `*-edited.ktr/.kjb`、复制 XML 全文。
- **助手读写桥接**：`kettle_read` / `kettle_write` 与插件里当前打开的内容双向同步，区分未编辑原版（`source: original`）与编辑后版本（`source: edited`）。

## 目录结构

```
.
├── client.js            浏览器端插件（编辑器 UI + 解析/校验/模拟执行 + 桥接同步）
├── index.js             Host 半：/kettle-bridge 路由 + kettle_read / kettle_write 工具
├── package.json         DSH 插件 bundle 清单
├── cordis.patch.yml     cordis 补丁清单
├── locale/              插件页文案（zh / en）
├── icon.svg             插件图标
├── docs/
│   ├── DETAIL.md        功能说明与已知限制
│   └── PRD-v1.1.md      需求文档 v1.1
├── sample/              示例转换 / 作业（门诊测试.ktr、作业测试.kjb）
└── test/
    ├── logic.test.mjs   纯函数、模型与模拟执行器单测
    ├── dialogs.smoke.mjs 步骤对话框冒烟测试
    └── bridge.test.mjs  Host 桥接单测
```

## 安装

1. 打开 DSH 的「插件」页，安装本地包 `@local/dsh-kettle`（选择本仓库目录）。
2. 应用修改并刷新页面。
3. 在右侧栏新开「Kettle 转换」标签，或点输入框下方的「Kettle 转换」按钮。

## 使用

1. 点「打开文件」选择 `sample/门诊测试.ktr`，点「试跑」和「生成测试数据」看效果。
2. 左侧「添加步骤」面板点选即可往画布加步骤；拖动画布/节点，鼠标移到步骤上从右侧圆点拖到另一个步骤建立跳线。
3. 点选步骤在右侧编辑属性，双击步骤打开步骤专属编辑框。
4. 点选跳线可改起止 / 启停 / 删除；工具栏支持撤销 / 重做与校验；点「另存为」导出修改后的文件。

## 自测

需要 Node.js（建议 20+）：

```powershell
node test/logic.test.mjs
node test/dialogs.smoke.mjs
node --test test/bridge.test.mjs
```

## 兼容性与限制

- 兼容基线：kettleweb:9.0（Kettle / PDI 9.0）导出的 `.ktr` / `.kjb` 文件格式；其他版本尽量保真透传。
- 仅做文件级兼容：不调用 kettleweb:9.0 / Carte / pan / kitchen，也不读写真实数据库。
- 插件内试跑是浏览器里的轻量模拟，只模拟部分步骤类型的逻辑，不等同于 Kettle 真实执行。
- 不支持 CSV / Excel / JSON / XML 输入文件、Kettle 插件加载、步骤类型切换。
- 一次只打开一个文件；保存为另存，不写回原文件。
- 详细范围与二期规划见 [docs/PRD-v1.1.md](docs/PRD-v1.1.md) 与 [docs/DETAIL.md](docs/DETAIL.md)。

## 安全与隐私

- 插件不连接外部网络、不上传文件内容；打开的文件只在本地浏览器与 DSH Host 之间传递。
- 示例文件使用本机占位连接信息与空密码，请替换成自己的测试数据。
- 如果要分享自己的 `.ktr` / `.kjb`，请先清掉其中的真实数据库地址、账号和密码。

## 开发说明

- 客户端（`client.js`）改动刷新页面生效；Host 半（`index.js`）改动后需在插件管理器里把 `@local/dsh-kettle` 关再开（或重开插件页）重新加载。
- 需求文档：[docs/PRD-v1.1.md](docs/PRD-v1.1.md)；功能说明：[docs/DETAIL.md](docs/DETAIL.md)。

## 许可

暂未添加开源许可证。如需公开发布，请先确定许可证（如 MIT / Apache-2.0）并添加 `LICENSE` 文件。
