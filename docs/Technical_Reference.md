
# VocabMaster AI - 技术参考文档

## 1. 技术栈 (Tech Stack)

* **核心框架**: React 19
* **构建工具**: ESBuild (via Environment)
* **状态管理**: Zustand + Middleware (Persist)
* **样式库**: Tailwind CSS
* **AI 集成**: Vercel AI SDK (`ai`, `@openrouter/ai-sdk-provider`)
* **数据验证**: Zod
* **Markdown 渲染**: React Markdown
* **图标库**: Lucide React
* **语音合成**: Web Speech API
* **UI 组件**: 自定义 AlertModal、ConfirmModal 等微信风格组件

## 2. 架构设计

项目采用经典的 **View - Store - Service** 分层架构：

* **Pages/Components (View)**: 负责 UI 渲染和用户交互。不直接处理业务逻辑，通过 Store 触发动作。
* **Stores (ViewModel/Controller)**:
  * `useWordStore`: 管理单词数据的 CRUD、筛选、导入导出、活跃时间追踪。
  * `useStudyStore`: 管理当前学习单词的 AI 分析状态、缓存策略。
  * `useChatStore`: 管理聊天记录和流式对话。
  * `useSettingsStore`: 管理 API 配置和 Prompt 模板，支持持久化。
  * `useUIStore`: 管理全局 UI 状态 (路由、弹窗、搜索、Alert/Confirm 模态框)。
* **Services (Model/Infrastructure)**:
  * `llmService`: 封装 LLM 调用，处理 Prompt 拼接、JSON 清洗、Schema 验证、超时控制。
  * `storageService`: 封装 LocalStorage 操作，包括单词活跃时间的记录和查询。
  * `cacheService`: 实现 LRU (最近最少使用) 缓存策略，优化 Token 消耗。

## 3. 核心模块实现细节

### 3.1 LLM 服务 (`llmService.ts`)

* **连接层**: 通过标准 OpenAI 兼容接口 (OpenRouter) 连接模型。
* **高级 JSON 提取算法**: 弃用简单的正则匹配，实现了**基于栈 (Stack-based)** 的字符解析器。
  * 能精准识别 JSON 的起始和结束（匹配 `{}` 和 `[]` 层级）。
  * 有效处理模型输出中的 Markdown 代码块、未闭合的 `<think>` 思考标签、以及末尾的无关文本。
  * 解决了短单词（如 `at`, `is`）容易导致模型输出大量重复文本从而卡死解析器的问题。
* **容错机制 (Zod Relaxed Schema)**:
  * Schema 定义全面采用 `optional().default('')` 策略。
  * 即使 LLM 偶尔漏掉某个字段（如 `phonetic`），应用也能优雅降级显示默认空值，而不会抛出异常导致白屏。
* **并发请求**: 单词的各个板块 (记忆法、词源、例句) 并行请求，提升首屏加载速度。
* **超时控制**:
  * 使用 `Promise.race` 实现10秒超时机制，防止长时间等待。
  * 超时后抛出 `REQUEST_TIMEOUT` 错误，前端友好提示并支持手动重试。

### 3.2 自定义 UI 组件

#### AlertModal 组件 (`AlertModal.tsx`)

* **统一交互**: 替代原生 `alert()`，提供微信风格的模态框体验。
* **多种状态**: 支持 `success`、`info`、`warning`、`error` 四种显示类型。
* **状态管理**: 通过 `useUIStore` 全局管理，支持 `openAlertModal()` 和 `closeAlertModal()` 方法。
* **图标适配**: 根据不同类型显示对应的 Lucide 图标 (CheckCircle2, Info, AlertTriangle, XCircle)。

#### 非英语单词处理 (`WordStudy.tsx`)

* **智能识别**: 使用正则表达式 `/^[a-zA-Z\-\s]+$/` 判断输入是否为英语单词。
* **条件渲染**: 非英语单词只显示基础释义卡片，隐藏记忆锦囊、词源等详细内容。
* **数据隔离**: 非英语单词不会被添加到生词本，避免污染学习数据。
* **UI 适配**: 通过 `hideDetails` 属性控制 `WordAnalysisCard` 的显示范围。

### 3.3 虚拟列表增强 (`VirtualWordList.tsx`)

* 针对长单词列表，实现定高虚拟滚动。
* 计算可见区域 (Visible Range) 并增加缓冲区 (Overscan)，保证滚动流畅且 DOM 节点数量恒定。
* **快捷操作**: 在列表项右侧添加"已掌握"按钮，待学单词显示绿色勾选图标，已学单词显示橙色重学图标。
* **状态切换**: 支持直接在列表中切换单词学习状态，提升操作效率。
* **批量选择**:
  * 左侧圆形按钮改为方形复选框，支持多选单词。
  * 选中单词后底部浮现操作栏，提供全选/反选、今日学习、发送助教等批量操作。
  * 使用 `Set` 数据结构高效管理选中状态。

### 3.4 缓存机制 (`cacheService.ts`)

* 使用 `SessionStorage` 存储已分析的单词数据。
* 维护一个 `Index` 数组记录访问顺序。
* 写入新数据时，若超过容量 (MAX_SIZE=50)，则淘汰最久未访问的数据。

### 3.5 语音合成 (`WordAnalysisCard.tsx`)

* 利用浏览器原生 `window.speechSynthesis` API 实现 TTS。
* **美式发音优先**: 强制指定 `lang: 'en-US'`，并尝试优先匹配系统中的美式语音包。
* **兼容性处理**: 在组件挂载时检测 API 支持情况，不支持则自动隐藏播放按钮。

### 3.6 学习追踪 (`storageService.ts` & `useWordStore.ts`)

* **活跃时间记录**:
  * 在 `WordRecord` 接口中新增 `activeAt?: number` 字段，记录单词最后一次进入学习界面的时间戳。
  * 当用户点击单词进入学习页面或在搜索框中分析单词时，自动调用 `updateWordActiveTime()` 更新时间。
* **时间范围查询**:
  * `getWordsActiveSince(timestamp)`: 获取指定时间戳之后学习过的单词。
  * `getTodayActiveWords()`: 获取今日（0点后）学习过的所有单词，用于快捷功能。
* **应用场景**:
  * 生成今日学习单词短文。
  * 统计学习进度和复习计划。

### 3.7 AI 助教增强 (`ChatBot.tsx`)

* **自适应输入框**:
  * 使用 `<textarea>` 替代 `<input>`，支持多行文本。
  * 监听 `input` 变化，动态调整高度（最小1行，最大3行）。
  * 超过3行后固定高度并显示滚动条。
* **快捷功能栏**:
  * 位于输入框上方，提供常用功能的快速入口。
  * 今日单词短文：自动获取 `getTodayActiveWords()`，生成提示词模板。
  * UI采用渐变背景和图标，提升视觉吸引力。

## 4. 数据模型 (Types)

主要数据结构定义在 `types.ts` 中：

```typescript
interface WordRecord {
  id: string;
  word: string;
  addedAt: number;
  isLearned: boolean;
  lastReview?: number;
  activeAt?: number; // 最后一次进入学习界面的时间
}

interface WordAnalysis {
  word: string;
  phonetic: string; // 处理后不带斜杠的音标字符串
  definition_cn: string;
  // ... 可选字段 (异步加载)
  etymology?: EtymologyPart[];
  best_mnemonic?: string;
  // ...
}
```

## 5. 目录结构

```plaintext
/
├── components/   # 通用 UI 组件 (Loader, Navbar, VirtualList...)
├── pages/        # 页面级组件 (Dashboard, Study, Settings...)
├── services/     # 业务逻辑服务 (API, Storage, Cache)
├── stores/       # Zustand 状态管理
├── types.ts      # TypeScript 类型定义
└── ...
```
