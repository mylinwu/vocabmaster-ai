<div align="center">
  <img src="public/icon.svg" alt="VocabMaster AI Logo" width="120" height="120" />
  <h1>VocabMaster AI</h1>
  
  <p>
    <strong>基于 LLM 的英语词汇学习工具</strong>
  </p>

  <p>
    <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white" alt="React"></a>
    <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.0-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript"></a>
    <a href="https://vitejs.dev/"><img src="https://img.shields.io/badge/Vite-6.0-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite"></a>
    <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white" alt="TailwindCSS"></a>
    <a href="https://github.com/pmndrs/zustand"><img src="https://img.shields.io/badge/Zustand-5.0-443E38?style=flat-square&logo=redux&logoColor=white" alt="Zustand"></a>
  </p>

  <p>
    <a href="#功能特性">功能特性</a> •
    <a href="#快速开始">快速开始</a> •
    <a href="#技术栈">技术栈</a> •
    <a href="#配置说明">配置说明</a> •
    <a href="#贡献指南">参与贡献</a>
  </p>
</div>

<br />

## 📖 项目介绍

**VocabMaster AI** 是一个基于大语言模型（LLM）的英语单词学习小工具，主要用于整理生词本、查看单词解析和配合 AI 进行练习。

它可以为单词生成音标、中文释义、例句和简单的记忆提示，适合日常自学或备考时做补充使用。

## ✨ 功能特性

### 🎯 智能单词本 (Smart Dashboard)

- **AI 推荐**: 输入主题（如"机场安检"、"商务谈判"），由 AI 生成一组相关英语单词，方便集中整理。
- **状态管理**: 支持按"待学"、"已掌握" 进行分组查看和切换。
- **批量导入**: 支持文本粘贴批量导入，自动去重。
- **批量操作**: 支持多选单词，批量标记为今日学习或发送到 AI 助教进行提问。
- **学习追踪**: 自动记录单词的活跃学习时间，方便回顾当天或指定时间段内学习过的单词。

### 💡 深度学习模式 (Deep Study Mode)

在学习页面可以查看某个单词的详细信息：

- **智能识别**: 自动识别输入内容是否为英语单词，非英语单词仅显示基础释义，不收录到生词本。
- **基础信息**: 包括音标、中文释义、简单标签等。
- **辅助记忆**: 生成一些谐音或联想类的提示，用来帮助记忆。
- **例句展示**: 提供若干中英文例句，方便理解单词在句子中的用法。

### 💬 AI 助手 (AI Tutor)

- **上下文对话**: 可以围绕当前单词继续向 AI 提问，用于补充说明或举更多例子。
- **简单答疑**: 可询问一些基础语法或用法上的区别，用作自学时的参考。
- **智能输入**: 支持多行输入，高度自动适应（最多3行），按 Shift+Enter 换行。
- **快捷功能**: 一键生成今日学习单词的短文，快速练习和巩固记忆。

### ⚙️ 基本配置 (Customization)

- **自定义 API Key**: 支持配置 OpenRouter / Gemini 等 API Key，由用户自行控制调用的模型与额度。
- **系统提示词**: 部分系统 Prompt 支持自定义，可以根据个人习惯微调回答风格。

## 🛠️ 技术栈

- **Frontend**: React 19, TypeScript
- **Build Tool**: Vite 6
- **Styling**: TailwindCSS (Mobile-first design, WEUI)
- **State Management**: Zustand
- **Routing**: React Router DOM
- **AI Integration**: Google GenAI SDK, Vercel AI SDK
- **Icons**: Lucide React
- **Speech**: Web Speech API (TTS)

## 🚀 快速开始

### 环境要求

- Node.js >= 18
- pnpm >= 9 (推荐)

### 安装步骤

1. **克隆仓库**

   ```bash
   git clone https://github.com/yourusername/vocabmaster-ai.git
   cd vocabmaster-ai
   ```

2. **安装依赖**

   ```bash
   pnpm install
   ```

3. **启动开发服务器**

   ```bash
   pnpm dev
   ```

4. **访问应用**

   打开浏览器访问 `http://localhost:3000`

## ⚙️ 配置说明

### 方式一：使用默认 AI 助手（推荐用于团队部署）

如果你希望为所有用户提供统一的 AI 配置，可以通过环境变量设置默认 AI 助手：

1. **复制环境变量模板**

   ```bash
   cp .env .env.local
   ```

2. **编辑 `.env.local` 文件**

   ```bash
   VITE_AI_API_KEY=your_openrouter_api_key_here
   VITE_AI_MODEL=google/gemini-2.0-flash-001
   ```

3. **重启开发服务器**

   配置完成后，用户在设置页面会看到"使用默认 AI 助手"的开关选项。

### 方式二：用户自定义配置

首次启动应用后，请点击右下角的 **"设置"** 图标进行配置：

1. **API Key 设置**:
   - 推荐使用 [OpenRouter](https://openrouter.ai/) 获取 API Key，以支持 Gemini, Claude, GPT 等多种模型。
   - 也可以直接使用 Google Gemini API Key。
2. **Base URL**:
   - 如果使用 OpenRouter，请填入 `https://openrouter.ai/api/v1`。
   - 如果使用官方接口，请留空或填入对应的 Base URL。
3. **模型选择**:
   - 推荐模型: `google/gemini-2.0-flash-001` (速度快，免费额度高)。

## 🤝 贡献指南

欢迎提交 Pull Request 或 Issue！

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交 Pull Request

## 📄 开源协议

本项目采用 MIT 协议开源 - 查看 [LICENSE](LICENSE) 文件了解详情。

---

<div align="center">
  Made with ❤️ by Linwu
</div>
