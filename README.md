# Google Stitch 简体中文汉化脚本

将 [Google Stitch](https://stitch.google.com/) 主站、Stitch Loop 以及候补名单页面汉化为简体中文的油猴（Tampermonkey）用户脚本。

## ✨ 主要特性

- **全页面覆盖**：支持 Stitch 主站、侧边栏、模型选择菜单、弹窗提示、Stitch Loop 及候补名单表单。
- **中 / EN 一键无损切换**：页面右下角提供悬浮工具条，支持不刷新页面即时切换中文与原版英文，并自动记住语言选择。
- **未汉化英文采集**：内置跨 `iframe` 扫描器，一键提取当前页面残留的英文词条并复制到剪贴板，方便持续维护词典。
- **跨域 iframe 与 Shadow DOM 穿透**：完整适配 Google 内嵌框架与动态渲染（SPA），内置图标字体保护，避免误翻 Material 图标。

## 🚀 安装方式

1. 确保浏览器已安装 [Tampermonkey（油猴）](https://www.tampermonkey.net/) 扩展（Chrome 需在扩展详情页开启 **允许用户脚本**）。
2. 👉 **[点击此处一键安装 Google Stitch 汉化脚本](https://raw.githubusercontent.com/ybjbox/google-stitch-zh/main/google-stitch-zh.user.js)**
3. 在弹出的油猴安装页点击 **安装**，刷新 `https://stitch.google.com/` 即可生效。

## ⌨️ 快捷键与菜单

| 功能 | 快捷键（Windows / macOS） | 说明 |
| :--- | :--- | :--- |
| **切换中 / 英文** | `Alt + Shift + L` / `Option + Shift + L` | 也可点击右下角 `中 / EN` 按钮 |
| **采集未汉化英文** | `Alt + Shift + E` / `Option + Shift + E` | 也可点击右下角 `📋 采集未汉化` 按钮 |

油猴扩展菜单中还提供 **显示右下角悬浮工具条**、**诊断当前页输入框结构** 与 **复制 iframe 诊断信息** 等辅助命令。

## 📄 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
