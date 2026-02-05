# 🔑 AIKeyVault

> 统一管理多家 AI 服务商的 API Key，查询用量和余额

## ✨ 功能特性

- **多平台支持** - 支持 DeepSeek、Moonshot/Kimi、OpenAI、Anthropic Claude、Google Gemini、阿里云百炼、智谱AI、火山方舟、NVIDIA 等主流 AI 服务商
- **余额查询** - 支持部分服务商（DeepSeek、Moonshot、OpenAI）的 API 余额查询
- **统一管理** - 集中配置和管理所有 API Key
- **安全存储** - API Key 本地存储，不上传到任何外部服务器
- **现代 UI** - 简洁美观的响应式界面设计

## 🚀 快速开始

### 环境要求

- Node.js 16+
- npm 或 yarn

### 安装步骤

1. **克隆或下载项目**

   ```bash
   cd AIKeyVault
   ```

2. **安装依赖**

   ```bash
   npm install
   ```

3. **启动服务**

   ```bash
   npm run dev
   ```

4. **访问应用**

   打开浏览器访问: [http://localhost:3000](http://localhost:3000)

## 📖 使用说明

### 配置 API Key

1. 点击左侧导航栏的 **🔐 API Keys**
2. 在对应的服务商输入框中填入您的 API Key
3. 点击 **💾 保存配置** 按钮

### 查询余额

- **单个查询**: 在仪表盘页面，点击对应服务商卡片的 **🔄 查询余额** 按钮
- **批量查询**: 点击顶部的 **🔄 刷新全部** 按钮，一次性查询所有已配置的服务商余额

### 查看服务商控制台

对于不支持 API 余额查询的服务商，可点击卡片上的 **🔗 控制台** 按钮直接跳转到官方控制台查看

## 🏗️ 项目结构

```
AIKeyVault/
├── index.html          # 主页面入口
├── css/
│   └── style.css       # 样式文件
├── js/
│   ├── api.js          # API 调用服务
│   └── app.js          # 主应用逻辑
├── data/
│   └── keys.json       # API Key 存储（自动生成）
├── server/
│   ├── server.js       # Express 服务器
│   └── services/
│       └── providers.js # 各服务商 API 实现
├── package.json
└── README.md
```

## 🔒 安全说明

- 所有 API Key 仅存储在本地 `data/keys.json` 文件中
- 服务端仅在本地运行，不会将数据发送到外部服务器
- 建议在受信任的网络环境中使用

## 📋 支持的服务商

| 服务商 | 余额查询 | 控制台链接 |
|--------|:--------:|------------|
| DeepSeek | ✅ | [platform.deepseek.com](https://platform.deepseek.com/) |
| Moonshot/Kimi | ✅ | [platform.moonshot.cn](https://platform.moonshot.cn/) |
| OpenAI | ✅ | [platform.openai.com](https://platform.openai.com/) |
| Anthropic Claude | ❌ | [console.anthropic.com](https://console.anthropic.com/) |
| Google Gemini | ❌ | [aistudio.google.com](https://aistudio.google.com/) |
| 阿里云百炼 | ❌ | [bailian.console.aliyun.com](https://bailian.console.aliyun.com/) |
| 智谱AI | ❌ | [open.bigmodel.cn](https://open.bigmodel.cn/) |
| 火山方舟 | ❌ | [console.volcengine.com/ark](https://console.volcengine.com/ark/) |
| NVIDIA | ❌ | [build.nvidia.com](https://build.nvidia.com/) |

## 📄 许可证

MIT License
