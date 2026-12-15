// ==UserScript==
// @name         Google Stitch 界面汉化脚本
// @namespace    https://github.com/ybjbox/google-stitch-zh
// @version      1.31.0
// @description  将 Google Stitch、Stitch Rapid、Stitch Loop 及候补名单页 (stitch.google.com) 汉化为简体中文，支持中/EN 一键切换、富文本伪元素占位符覆盖与跨域 iframe 穿透
// @author       ybjbox
// @homepageURL  https://github.com/ybjbox/google-stitch-zh
// @supportURL   https://github.com/ybjbox/google-stitch-zh/issues
// @updateURL    https://raw.githubusercontent.com/ybjbox/google-stitch-zh/main/google-stitch-zh.user.js
// @downloadURL  https://raw.githubusercontent.com/ybjbox/google-stitch-zh/main/google-stitch-zh.user.js
// @match        https://*/*
// @grant        GM_registerMenuCommand
// @grant        GM_setClipboard
// @run-at       document-start
// ==/UserScript==

(function () {
  'use strict';

  const VERSION = '1.31.0';
  const STITCH_HOST = 'stitch.google.com';
  const STITCH_ORIGIN = 'https://stitch.google.com';
  const STORAGE_KEY = 'stitch_i18n_enabled';
  const PLACEHOLDER_STYLE_ID = 'stitch-i18n-placeholder-style';

  const ancestorOrigins = (() => {
    try { return location.ancestorOrigins ? Array.from(location.ancestorOrigins) : null; }
    catch (_) { return null; }
  })();

  const isTopWindow = (() => {
    if (ancestorOrigins !== null) return ancestorOrigins.length === 0;
    try { return window.self === window.top; } catch (_) { return false; }
  })();

  const isStitchTop = isTopWindow && location.hostname === STITCH_HOST;
  if (isTopWindow && !isStitchTop) return;

  const isDirectStitchIframe = (() => {
    if (isTopWindow) return false;
    if (ancestorOrigins !== null) return ancestorOrigins.some((o) => o === STITCH_ORIGIN);
    return document.referrer === STITCH_ORIGIN || document.referrer.startsWith(STITCH_ORIGIN + '/');
  })();

  if (!isTopWindow && ancestorOrigins !== null && !isDirectStitchIframe) return;

  function loadEnabledState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === '0' || saved === 'false') return false;
    } catch (_) {}
    return true;
  }

  function saveEnabledState(val) {
    try { localStorage.setItem(STORAGE_KEY, val ? '1' : '0'); } catch (_) {}
  }

  let isEnabled = isStitchTop ? loadEnabledState() : true;
  let activated = false;
  let domWorkStarted = false;
  let panelDismissed = false;

  // 富文本编辑器 CSS ::before 伪元素占位符覆盖表
  const CSS_PLACEHOLDER_OVERRIDES = [
    ['Describe your design', '描述你的设计需求'],
    ['Describe your design...', '描述你的设计需求...'],
    ['Describe your design\u2026', '描述你的设计需求...'],
    ['Screen, flow, or component', '输入界面、流程或组件描述'],
    ['Paste a DESIGN.md file here', '在此粘贴 DESIGN.md 文件内容'],
    ['Paste a DESIGN.md file here...', '在此粘贴 DESIGN.md 文件内容...'],
    ['Paste a DESIGN.md file here\u2026', '在此粘贴 DESIGN.md 文件内容...'],
    ['Acme Co Widget', '例如：Acme Co 小组件'],
    ['e.g. Watch onboarding for regressions and UX friction...', '例如：监测新手引导流程中的回归问题与体验卡点...'],
    ['e.g. Watch onboarding for regressions and UX friction\u2026', '例如：监测新手引导流程中的回归问题与体验卡点...'],
    [
      'e.g., Favor dark mode examples from the design files. The attached image is an example of the brand logo.',
      '例如：优先参考设计文件中的深色模式示例。附图为品牌 Logo 示例。'
    ]
  ];

  function escapeCssStr(str) {
    return str.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  }

  function syncPlaceholderStyle() {
    const existing = document.getElementById(PLACEHOLDER_STYLE_ID);
    if (!isEnabled) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;
    const mount = document.head || document.documentElement;
    if (!mount) return;
    const style = document.createElement('style');
    style.id = PLACEHOLDER_STYLE_ID;
    style.textContent = CSS_PLACEHOLDER_OVERRIDES.map(
      ([en, zh]) => `[data-placeholder="${escapeCssStr(en)}"]::before { content: "${escapeCssStr(zh)}" !important; }`
    ).join('\n');
    mount.appendChild(style);
  }

  // 1. 汉化词典
  const EXACT_DICT = {
    // A. Stitch Loop 候补名单页面
    'Join the waitlist - Stitch Loop': '加入候补名单 - Stitch Loop',
    'Join the Stitch Loop waitlist': '加入 Stitch Loop 候补名单',
    'Tell us a bit about you and your team. We\'re opening access gradually and will email you when it\'s your turn.': '请向我们介绍一下你和你的团队。我们正在分批开放访问权限，轮到你时会通过邮件通知。',
    '(Required)': '（必填）',
    'Required': '必填',
    '(Optional)': '（选填）',
    'Optional': '选填',
    'Select all that apply.': '可多选。',
    'Choose one': '请选择一项',
    'Paste link here': '在此粘贴链接',
    'Join waitlist': '加入候补名单',
    'Other': '其他',
    'Other (please specify)': '其他（请注明）',
    'Please specify': '请具体说明',
    'Submitting...': '正在提交...',
    'You\'re on the waitlist!': '你已成功加入候补名单！',
    'You\'re on the waitlist': '你已成功加入候补名单',
    'Thanks for signing up!': '感谢报名！',
    'This field is required': '此项为必填项',
    'Please select at least one option': '请至少选择一项',

    'Which of the following does your team produce or support? Select all that apply.': '你的团队负责生产或支持以下哪些产品/服务？（可多选）',
    'Which of the following does your team produce or support? Select all that apply. (Required)': '你的团队负责生产或支持以下哪些产品/服务？（可多选，必填）',
    'Which of the following does your team produce or support?': '你的团队负责生产或支持以下哪些产品/服务？',
    'Software, Applications, Digital Products': '软件、应用程序、数字产品',
    'IT Systems, Network Infrastructure, or Cybersecurity': 'IT 系统、网络基础设施或网络安全',
    'Consumer or Industrial Physical Goods': '消费类或工业类实体商品',
    'Computing or Electronic Hardware': '计算设备或电子硬件',
    'Consulting, Legal, or Business Advisory Services': '咨询、法律或商业顾问服务',
    'Marketing, Creative, or Communication Deliverables': '市场营销、创意设计或传播类成果',
    'Customer Experience, Success, or Support': '客户体验、客户成功或技术支持',
    'N/A; just curious.': '不适用，只是好奇看看。',

    'Which of the following does your (development) team use? Select all that apply.': '你的（开发）团队使用以下哪些代码托管平台？（可多选）',
    'Which of the following does your (development) team use? Select all that apply. (Optional)': '你的（开发）团队使用以下哪些代码托管平台？（可多选，选填）',
    'Which of the following does your (development) team use?': '你的（开发）团队使用以下哪些代码托管平台？',

    'Which of the following tools do you or your team use for software development? Select all that apply.': '你或你的团队在软件开发中使用以下哪些工具？（可多选）',
    'Which of the following tools do you or your team use for software development? Select all that apply. (Optional)': '你或你的团队在软件开发中使用以下哪些工具？（可多选，选填）',
    'Which of the following tools do you or your team use for software development?': '你或你的团队在软件开发中使用以下哪些工具？',

    'Which best describes your primary functional role?': '以下哪项最符合你的主要职能角色？',
    'Which best describes your primary functional role? (Optional)': '以下哪项最符合你的主要职能角色？（选填）',
    'Technical Executive (CTO, VP Eng, Technical Founder, etc.)': '技术高管（CTO、工程副总裁、技术创始人等）',
    'Engineering Management/Lead (Tech Lead, Staff Eng, etc.)': '工程管理 / 技术负责人（Tech Lead、资深工程师等）',
    'Software Engineer (Individual Contributor: Fullstack, Backend, etc.)': '软件工程师（一线研发：全栈、后端等）',
    'Research (ML Researcher, Data Scientist, Data Engineering)': '研究与数据（机器学习研究员、数据科学家、数据工程）',
    'Product Management (PM, TPM, etc.)': '产品管理（PM、TPM 等）',
    'User Experience (Design, UXR, Frontend, etc.)': '用户体验（设计、用户研究、前端等）',
    'Infrastructure & Security (DevOps, SRE, IT, etc.)': '基础设施与安全（DevOps、SRE、IT 等）',
    'Go-to-Market (Sales, Marketing, Support, etc.)': '市场与商业化（销售、市场营销、客户支持等）',
    'Business Operations (HR, Legal, Finance, etc.)': '业务运营（人力、法务、财务等）',

    'Which of the following best describes the stage of your company?': '以下哪项最符合你所在公司的发展阶段？',
    'Which of the following best describes the stage of your company? (Optional)': '以下哪项最符合你所在公司的发展阶段？（选填）',
    'Pre-Product/Market Fit (Exploration): We are currently ideating, prototyping, or testing a Minimum Viable Product (MVP).': '产品市场契合前期（探索期）：目前正处于构思、原型设计或测试最小可行性产品（MVP）阶段。',
    'Early Scaling (Growth): We have a launched product/service and are focused on aggressive user acquisition and repeatable sales.': '早期扩张期（成长期）：产品/服务已上线，正专注于快速获取用户与建立可复制的销售体系。',
    'Late Stage/Established (Expansion): We have a proven business model and are focused on optimizing operations or entering new markets.': '后期成熟阶段（扩张期）：商业模式已得到验证，正专注于优化运营或开拓新市场。',
    'Mature/Enterprise: We are an established market leader with stable operations and large-scale infrastructure.': '成熟大型企业：已是行业领先者，拥有稳定的运营体系和大规模基础设施。',
    'None of the above (N/A; just curious.)': '以上皆非（不适用，只是好奇看看。）',

    'Please include a link to your LinkedIn Profile, professional website, or public GitHub repo.': '请提供你的领英（LinkedIn）主页、个人专业网站或公开 GitHub 仓库链接。',
    'Please include a link to your LinkedIn Profile, professional website, or public GitHub repo. (Optional)': '请提供你的领英（LinkedIn）主页、个人专业网站或公开 GitHub 仓库链接。（选填）',

    'Which of the following best describes your current organization\'s official policy regarding the use of generative AI tools?': '以下哪项最符合你当前所在机构关于使用生成式 AI 工具的官方政策？',
    'Which of the following best describes your current organization\'s official policy regarding the use of generative AI tools? (Optional)': '以下哪项最符合你当前所在机构关于使用生成式 AI 工具的官方政策？（选填）',
    'Strictly prohibited: All use of generative AI is banned.': '严格禁止：禁止一切生成式 AI 的使用。',
    'Strictly regulated: Employees may only use specific, company-vetted, or internally hosted AI tools.': '严格管控：员工仅可使用经公司审批的特定或内部部署的 AI 工具。',
    'Guided/flexible: Employees can use most AI tools, provided they follow specific guidelines (e.g., for data-handling or privacy).': '引导/灵活管理：只要遵守相关规范（如数据处理或隐私保护规定），员工可使用大多数 AI 工具。',
    'Unrestricted: There are no formal restrictions or specific guidelines; employees use tools at their own discretion:': '无限制：没有正式限制或具体规范，员工可自行决定使用各类工具。',
    'Unrestricted: There are no formal restrictions or specific guidelines; employees use tools at their own discretion.': '无限制：没有正式限制或具体规范，员工可自行决定使用各类工具。',
    'I don\'t know.': '我不清楚。',

    'How many users are actively using your product?': '目前大约有多少活跃用户在使用你的产品？',
    'How many users are actively using your product? (Optional)': '目前大约有多少活跃用户在使用你的产品？（选填）',
    'Product isn\'t live yet': '产品尚未上线',
    'Less than 10': '少于 10 人',
    '11-50': '11-50 人',
    '51-100': '51-100 人',
    '101-1K': '101-1 千人',
    '1K-10K': '1 千-1 万人',
    '10K-100K': '1 万-10 万人',
    '100K or more': '10 万人及以上',
    'N/A': '不适用',

    // B. Stitch Loop 首页词条
    'Home - Stitch Loop': '首页 - Stitch Loop',
    'Experiment': '实验项目',
    'FIND WHAT MOVES THE NEEDLE': '找到真正起关键作用的突破口',
    'Loop until it does': '持续循环，直到指标见效',
    'Join the waitlist': '加入候补名单',
    'Loop is a product agent that drives outcomes': 'Loop 是一款以业务结果为导向的产品智能体',
    'WATCH METRIC': '监测指标',
    'WATCH': '监测',
    'METRIC': '指标',
    'DECIDE WHAT TO BUILD': '决定构建内容',
    'DECIDE WHAT': '决定构建',
    'TO BUILD': '什么内容',
    'PROTOTYPE SOLUTION': '原型方案',
    'PROTOTYPE': '原型',
    'SOLUTION': '方案',
    'DEPLOY CODE': '部署代码',
    'DEPLOY': '部署',
    'CODE': '代码',
    'Meet your Loops': '认识你的 Loops',
    'Designed to take things off your plate from day one': '从第一天起，就为你分担繁重工作',
    'Security': '安全',
    'DEBUGGING / BUG PREVENTION': '调试 / 缺陷预防',
    'Finds and fixes live vulnerabilities, and then hardens your app so they don\'t come back; with built-in protection from Gemini 4 Carbon and support from CodeMender.': '发现并修复线上漏洞，随后加固你的应用防止复发；内置 Gemini 4 Carbon 防护，并获得 CodeMender 支持。',
    'Finds and fixes live vulnerabilities, and then hardens your app so they don\'t come back; with built-in protection from Gemini 4 Carbon and support from CodeMender .': '发现并修复线上漏洞，随后加固你的应用防止复发；内置 Gemini 4 Carbon 防护，并获得 CodeMender 支持。',
    'Finds and fixes live vulnerabilities, and then hardens your app so they don\'t come back; with built-in protection from': '发现并修复线上漏洞，随后加固你的应用防止复发；内置防护来自',
    'and support from': '并获得支持来自',
    'KNOWN VULNERABILITIES': '已知漏洞',
    'KNOWN': '已知',
    'VULNERABILITIES': '漏洞',
    'Current': '当前',
    'Latency': '延迟优化',
    'PAGE LOADING': '页面加载',
    'Watches for slow pages in the background, ships the fix, and monitors latency across every PR.': '在后台持续监测缓慢页面，自动推送修复，并在每次 PR 中跟踪延迟变化。',
    'Accessibility': '无障碍体验',
    'ACCESSIBILITY SCORE': '无障碍评分',
    'Catches accessibility issues across every page, ships the fix, and re-checks every deploy so nothing regresses.': '排查每个页面的无障碍问题，推送修复方案，并在每次部署后复检以防回退。',
    'Pick your own loop': '自定义你的 Loop',
    'CUSTOM METRIC': '自定义指标',
    'Watches for opportunities in the background, opens PRs, and continuously tracks production signals to learn what\'s working until you hit your goal.': '在后台持续发掘优化机会、发起 PR，并不断跟踪生产环境信号、总结有效策略，直到达成你的目标。',
    'Make your own Loop': '打造专属 Loop',
    'Loop turns scattered signals into one clear priority, gathering the evidence and doing the work for you.': 'Loop 将零散信号转化为清晰的单一优先级，自动收集依据并为你落地执行。',
    'Close deal blockers': '消除成单障碍',
    'Reduce failed payments': '降低支付失败率',
    'MERGED': '已合并',
    'SUGGESTION': '建议',
    'PER WEEK': '每周',
    'Speed up slow pages': '加速慢速页面',
    'Make every page feel instant, for every user': '让每一位用户都能感受到秒开般的页面体验',
    'Defer Below-the-Fold Charts & Stream Critical CSS': '延迟加载首屏以下图表并流式输出关键 CSS',
    'Coding bundle split & latency budget tests': '正在编写代码拆分与延迟预算测试',
    'PR #427 opened — Ready for review (+39 -88)': 'PR #427 已开启 — 等待评审 (+39 -88)',
    'Merged PR #427 — p75 page load down -11% this week': '已合并 PR #427 — 本周 p75 页面加载耗时下降 -11%',
    'P75 PAGE LOAD': 'P75 页面加载',
    'Ship community asks': '落地社区诉求',
    'Make sure your community never has to ask twice': '让你的社区用户不必把同一个需求提第二遍',
    'Add Keyboard Shortcut Palette & Custom Webhook Events': '新增快捷键命令面板与自定义 Webhook 事件',
    'Coding webhook handlers & command palette tests': '正在编写 Webhook 处理程序与命令面板测试',
    'PR #445 opened — Ready for review (+97 -14)': 'PR #445 已开启 — 等待评审 (+97 -14)',
    'Merged PR #445 — Repeat asks down -12% this week': '已合并 PR #445 — 本周重复提问下降 -12%',
    'REPEAT ASKS / WEEK': '每周重复提问',
    'Cut support tickets': '削减客服工单',
    'Turn repetitive "how-to" tickets into clearer UI and guided flows': '将重复的“如何使用”类工单转化为更清晰的界面与引导流程',
    'Intercom Conversations': 'Intercom 对话记录',
    'Replace Opaque Toast Errors with Actionable Recovery UI': '用可操作的错误恢复界面替换含糊的 Toast 提示',
    'Coding fix & automated regression tests in repo': '正在仓库中编写修复代码与自动化回归测试',
    'PR #418 opened — Ready for review (+84 -19)': 'PR #418 已开启 — 等待评审 (+84 -19)',
    'Merged PR #418 — Support tickets down -22% this week': '已合并 PR #418 — 本周客服工单下降 -22%',
    'TICKETS / ACTIVE USERS': '工单数 / 活跃用户',
    'Fix onboarding drop-off': '修复新手引导流失',
    'Get every new signup all the way to their first win': '助力每位新注册用户顺利达成首次成功体验',
    'Pre-fill Workspace Defaults & Streamline Step 2 Setup': '预填工作区默认配置并精简第 2 步设置流程',
    'Coding streamlined setup flow & onboarding tests': '正在编写精简设置流程与新手引导测试',
    'PR #431 opened — Ready for review (+112 -38)': 'PR #431 已开启 — 等待评审 (+112 -38)',
    'Merged PR #431 — Setup completion up +9% this week': '已合并 PR #431 — 本周设置完成率提升 +9%',
    'SETUP COMPLETION': '设置完成率',
    'Squash top errors': '消灭高频报错',
    'Make errors something your users almost never see': '让报错几乎从用户眼前消失',
    'Guard Null Session Hydration on Concurrent Tab Switch': '在多标签页并发切换时防护空会话水合异常',
    'Coding null-safe hydration & regression tests': '正在编写空值安全水合逻辑与回归测试',
    'PR #440 opened — Ready for review (+73 -51)': 'PR #440 已开启 — 等待评审 (+73 -51)',
    'Merged PR #440 — Errors / week down -19%': '已合并 PR #440 — 每周报错数下降 -19%',
    'ERRORS / WEEK': '每周报错数',
    'Proactive by default': '天生主动出击',
    'so you stop being the glue': '让你告别繁琐的人工衔接',
    'Proactive by default so you stop being the glue': '天生主动出击，让你告别繁琐的人工衔接',
    'Other tools wait for you to ask and leave you stitching steps together. Loop watches, ships, and monitors the metric.': '其他工具总是等你提问，还要你手动把各个环节拼凑起来。而 Loop 会主动监测、交付修复并持续盯紧核心指标。',
    'Other tools wait for you to ask and leave': '其他工具总是等你提问，还要你',
    'you stitching steps together. Loop watches, ships, and monitors the metric.': '手动把各个环节拼凑起来。而 Loop 会主动监测、交付修复并持续盯紧核心指标。',
    'PROACTIVE INSPECTION': '主动巡检',
    'Flags /checkout at 4.2s unprompted': '无需指令，自动发现 /checkout 耗时达 4.2s',
    'IMPLEMENT SOLUTION': '实施修复',
    'Adds logs, prototypes & opens the PR': '补充日志、构建原型并自动发起 PR',
    'MONITOR PROGRESS': '跟踪成效',
    'Watches p95 across every PR → 1.1s ↺': '在每次 PR 中持续监测 p95 → 1.1s ↺',
    'Watches p95 across every PR → 1.1s': '在每次 PR 中持续监测 p95 → 1.1s',
    'Get pull requests': 'Pull Request 直接',
    'delivered to your door': '送到你手边',
    'Get pull requests delivered to your door': 'Pull Request 直接送到你手边',
    'Loop plugs into GitHub to surface your pull requests, leaves you in full control of the merge, and moves your workflow to Jira or Linear in a single click.': 'Loop 直接接入 GitHub 为你呈上 PR，将合并决定权完全留给你，并支持一键把工作流同步至 Jira 或 Linear。',
    'Coding': '编码中',
    'Open PR': '已开 PR',
    'Merged PR': '已合 PR',
    'Code Solution': '代码方案',
    'Send to...': '发送至...',
    'Learns from every loop': '在每一次循环中持续进化',
    'Most agents stop after one PR. Loop checks whether the outcome moved, reflects on what worked and what didn\'t, and changes what it picks next': '大多数智能体提完一个 PR 就此止步。Loop 会验证业务结果是否真正改善，复盘成败得失，并据此调整下一步决策。',
    'Most agents stop after one PR. Loop checks whether the outcome moved, reflects on what worked and what didn\'t, and changes what it picks next.': '大多数智能体提完一个 PR 就此止步。Loop 会验证业务结果是否真正改善，复盘成败得失，并据此调整下一步决策。',
    'RUN 1 · MERGED': '第 1 轮 · 已合并',
    'Parallelized API calls · /search p95 3.4s → 1.9s': '并行化 API 请求 · /search p95 3.4s → 1.9s',
    'REFLECT': '复盘反思',
    'Goal <1s unmet · API fix moved p95, image tweak didn\'t': '未达 <1s 目标 · API 优化降低了 p95，图片微调未见效',
    'RUN 2 · NEXT PICK': '第 2 轮 · 下一选择',
    'Re-ranked suggestions → shipped edge cache · 0.8s ✓': '重新排序建议 → 上线边缘缓存 · 0.8s ✓',
    'Re-ranked suggestions → shipped edge cache · 0.8s': '重新排序建议 → 上线边缘缓存 · 0.8s',
    'Built to fit your workflow': '无缝融入你的工作流',
    'Loop comes to you, wherever work happens.': '无论你在哪里办公，Loop 都随行左右。',
    'WebUI': '网页控制台',
    'Your home base for every active Loop. Inspect evidence, preview proposed fixes, and review pull requests in one place.': '管理所有活跃 Loop 的大本营。在一个界面内即可核查依据、预览修复方案并评审 PR。',
    'Loop meets your team where you already are. Get prioritized digests in your channel, share findings in one click, and kickoff work without leaving the thread.': 'Loop 直接融入团队日常协作场景。在频道内接收优先级摘要、一键分享洞察，无需离开对话即可启动修复任务。',
    'CLI': '命令行工具',
    'Stay in the flow without opening another dashboard. Pull top priorities, corroborated evidence, and ready-to-build specs straight into your terminal or coding agent.': '无需再开新的仪表盘，始终保持专注心流。直接将最高优先级任务、详实依据与可执行规范拉取到终端或编程智能体中。',
    '# 1. Connect your repo': '# 1. 连接你的代码仓库',
    '# 2. See the top 3 things that need your attention': '# 2. 查看最需要你关注的前 3 个事项',
    '# 3. Pipe the spec, prototype & acceptance criteria to your coding agent': '# 3. 将规范、原型与验收标准直接交给编程智能体',
    '# 4. Check how monitored built-in metrics are holding up': '# 4. 检查各项内置监测指标的运行状态',
    'One set of eyes across': '一双洞察全局的慧眼',
    'your whole stack': '覆盖你的全技术栈',
    'One set of eyes across your whole stack': '一双洞察全局的慧眼，覆盖你的全技术栈',
    'Start on day one with just GitHub and your live URL; Connect analytics, error logs, and support channels anytime, so nothing hides in a blind spot.': '第一天只需接入 GitHub 与线上地址即可启动；随时连接数据分析、错误日志与客服渠道，不留任何监控盲区。',
    'Start on day one with just GitHub and your live URL; Connect analytics,': '第一天只需接入 GitHub 与线上地址即可启动；随时连接数据分析、',
    'error logs, and support channels anytime, so nothing hides in a blind spot.': '错误日志与客服渠道，不留任何监控盲区。',
    'CODE & CODING AGENTS': '代码与编程智能体',
    'ANALYTICS & WEB STANDARDS': '数据分析与 Web 标准',
    'ERRORS, SUPPORT & DOCS': '错误追踪、客服与文档',
    '+200 INTEGRATIONS': '+200 项集成',
    'MCP SERVER': 'MCP 服务器',

    // C. Stitch 主站通用词条
    'Stitch - Design with AI': 'Stitch - AI 设计工具',
    'Stitch - Projects': 'Stitch - 项目',
    'Discord': 'Discord 社区',
    'What\'s new?': '更新动态',
    'What\'s New': '更新动态',
    'Account Menu': '账号菜单',
    'Sorry, Stitch is unavailable.': '抱歉，Stitch 暂时不可用。',
    'Appearance': '外观',
    'Notifications': '通知',
    'System': '跟随系统',
    'Keyboard shortcuts': '快捷键',
    'Give feedback': '提交反馈',
    'Privacy Policy': '隐私政策',
    'Terms of Service': '服务条款',
    'Stitch Settings': 'Stitch 设置',
    'Manage Account': '管理账号',
    'Switch Account': '切换账号',
    'Terms & Privacy': '条款与隐私',
    'Third Party Notices': '第三方声明',
    'FAQ': '常见问题',
    'Forum': '社区论坛',
    'Prompt Guide': '提示词指南',
    'Privacy Notice': '隐私声明',
    'BETA': '测试版',
    'NEW': '新功能',
    'Try Rapid': '体验 Rapid',
    'Docs': '文档',
    'My Projects': '我的项目',
    'Shared with me': '与我共享',
    'Search projects': '搜索项目',
    'No projects yet': '暂无项目',
    'No shared projects yet': '暂无共享项目',
    'Projects shared with you will appear here.': '共享给你的项目将显示在这里。',
    'No results found': '未找到匹配结果',
    'Recent': '最近',
    'Today': '今天',
    'Yesterday': '昨天',
    'This Week': '本周',
    'Last 7 days': '最近 7 天',
    'Last 30 days': '最近 30 天',
    'This Month': '本月',
    'This Year': '今年',
    'Older': '更早',
    'Examples': '示例项目',
    'Shared': '已共享',
    'New Project': '新建项目',
    'Meet our new and improved design agent!': '体验全新升级的设计智能体！',
    'Welcome to Stitch..': '欢迎使用 Stitch..',
    'Welcome to Stitch': '欢迎使用 Stitch',
    'Start with your design': '从现有设计开始',
    'Blank project': '空白项目',
    'Describe your design': '描述你的设计需求',
    'Describe your design...': '描述你的设计需求...',
    'Stitch Agent': 'Stitch 智能体',
    'Iterate on flows and screens in seconds.': '在几秒内快速迭代流程与界面。',
    'Try it': '立即体验',
    'Paste existing DESIGN.md': '粘贴现有的 DESIGN.md',
    'DESIGN.md is an open-source standard document that describes the desired look and feel of your product.': 'DESIGN.md 是一种开源标准文档，用于描述你期望的产品外观和交互风格。',
    'is an open-source standard document that describes the desired look and feel of your product.': '是一种开源标准文档，用于描述你期望的产品外观和交互风格。',
    'Learn more': '了解更多',
    'Paste a DESIGN.md file here': '在此粘贴 DESIGN.md 文件内容',
    'Paste a DESIGN.md file here...': '在此粘贴 DESIGN.md 文件内容...',
    'Drag and drop files': '拖放文件到此处',
    'Upload a DESIGN.md file': '上传 DESIGN.md 文件',
    'Upload code, images, fonts and logos': '上传代码、图片、字体和 Logo',
    'Upload a .fig file': '上传 .fig 文件',
    'Additional instructions': '附加说明',
    'e.g., Favor dark mode examples from the design files. The attached image is an example of the brand logo.': '例如：优先参考设计文件中的深色模式示例。附图为品牌 Logo 示例。',
    'Continue': '继续',
    'Uploading...': '正在上传...',
    'Processing...': '正在处理...',
    'Creating project...': '正在创建项目...',
    'Drop files here': '将文件拖放到此处',
    'Browse files': '浏览文件',
    'Remove file': '移除文件',
    'Remove': '移除',
    'Files must be 20MB or smaller': '文件大小不能超过 20MB',
    'File must be 20MB or smaller': '文件大小不能超过 20MB',
    'Unsupported file type': '不支持的文件类型',
    'Unsupported file format': '不支持的文件格式',
    'Upload failed': '上传失败',
    'Failed to upload file': '文件上传失败',
    'File is too large': '文件过大',
    'Too many files': '文件数量过多',
    'Our new agentic design partner.': '全新智能体设计搭档。',
    'Speed': '极速',
    'Gemini 3.5 Flash-Lite for rapid collaboration, still good quality.': 'Gemini 3.5 Flash-Lite：极速协作，同时保持良好品质。',
    'Balanced': '均衡',
    'Gemini 3.8 Flash for a balance between speed and high quality.': 'Gemini 3.8 Flash：兼顾速度与高质量输出。',
    'Need inspiration?': '需要灵感？',
    'Explore': '预览',
    'Try prompt': '使用提示词',
    'Attach file': '添加附件',
    'Upload image': '上传图片',
    'Enhance prompt': '优化提示词',
    'Generate': '生成',
    'Generating...': '正在生成...',
    'Regenerate': '重新生成',
    'Export': '导出',
    'Export to Figma': '导出到 Figma',
    'Copy code': '复制代码',
    'View code': '查看代码',
    'Preview': '预览',
    'Share': '分享',
    'Rename': '重命名',
    'Duplicate': '创建副本',
    'Delete': '删除',
    'Cancel': '取消',
    'Save': '保存',
    'Confirm': '确认',
    'Close': '关闭',
    'Back': '返回',
    'Next': '下一步',
    'Skip': '跳过',
    'Done': '完成',
    'Apply': '应用',
    'Reset': '重置',
    'Clear': '清空',
    'Got it': '知道了',
    'Try again': '重试',
    'Loading...': '加载中...',
    'Copied': '已复制',
    'Copied to clipboard': '已复制到剪贴板',
    'Settings': '设置',
    'Desktop': '桌面端',
    'Mobile': '移动端',
    'Tablet': '平板端',
    'Web': '网页端',
    'App': '应用端',
    'Theme': '主题',
    'Light': '浅色',
    'Dark': '深色',
    'Undo': '撤销',
    'Redo': '重做',
    'Zoom in': '放大',
    'Zoom out': '缩小',
    'Fit to screen': '适应屏幕',
    'Send feedback': '发送反馈',
    'Help': '帮助',
    'Privacy': '隐私政策',
    'Terms': '服务条款',
    'Sign out': '退出登录',

    // D. Stitch Rapid 快速模式页面
    'Stitch - Rapid': 'Stitch - Rapid 快速模式',
    'Exit': '退出',
    'Rapid Mode': 'Rapid 快速模式',
    'Design system': '设计系统',
    'Auto': '自动',
    'Color scheme': '配色方案',
    'More': '更多',
    'Show links': '显示连线',
    'Send to Stitch': '发送到 Stitch',
    'Sketch and refine screens before generating designs': '在生成设计前先勾勒并打磨界面',
    'Share feedback': '提交反馈',
    'Click': '单击',
    'for AI': '唤起 AI',
    'Double click': '双击',
    'to edit': '编辑',
    'Drag': '拖拽',
    'to move': '移动',
    'Space': '空格键',
    'for voice': '语音输入',
    'Undo / Redo': '撤销 / 重做',
    'Iterate with Stitch': '使用 Stitch 快速迭代',
    'Iterate with Stitch Rapid': '使用 Stitch Rapid 快速迭代',
    'Describe': '描述需求',
    'Point and edit': '点选编辑',
    'Watch demo': '观看演示',
    'Click for AI': '单击唤起 AI',
    'Describe an app, flow, or screen': '描述应用、流程或界面',
    'Describe an app below and its screens appear here': '在下方描述应用，生成的界面将显示在这里',
    'Screen, flow, or component': '输入界面、流程或组件描述',
    'Wireframe prompt': '线框图提示词',
    'Voice input': '语音输入',
    'Suggested changes': '建议修改',
    'Workout and fitness tracker app': '运动与健身追踪应用',
    'Online store with product pages': '带商品详情页的在线商店',
    'Music streaming app': '音乐流媒体应用',
    'Real estate listings website': '房产列表网站',
    'Food delivery app': '外卖点餐应用',
    'Project management board': '项目管理看板',
    'Shuffle suggestions': '换一批建议',

    // E. Stitch Loop 引导页
    'Onboarding v3 - Stitch Loop': '新手引导 - Stitch Loop',
    'Skip to main content': '跳至主要内容',
    'Loop it, Improve it': '循环迭代，持续优化',
    'Loop it': '循环迭代',
    'Loop it,': '循环迭代，',
    'Improve it': '持续优化',
    'Set up my Workspace': '创建我的工作区',
    'Loop is a product agent that drives outcomes on the metrics you care about': 'Loop 是一款围绕你关注的核心指标、以结果为导向的产品智能体',
    'Find existing Workspace': '查找已有工作区',
    'Explore example Workspace': '探索示例工作区',
    'Notifications alt+T': '通知 (Alt+T)',

    // F. Stitch Loop 工作区创建页
    'Keep Funnel Conversion Up': '保持漏斗转化率提升',
    'Tracking Metrics': '监测指标中',
    'Fix Onboarding Copy': '优化新手引导文案',
    'New PR #142': '新 PR #142',
    'Merge': '合并',
    'New Workspace': '新建工作区',
    'Workspace name': '工作区名称',
    'Acme Co Widget': '例如：Acme Co 小组件',

    // G. Stitch Loop 默认目标配置页
    'Default Loops': '默认 Loops',
    'Connect GitHub': '连接 GitHub',
    'Add Integrations': '添加集成',
    'Meet your first Loops': '认识你的首批 Loops',
    'Loops are continuous objectives that guide Stitch Loop\'s work. These 3 are enabled by default.': 'Loops 是指导 Stitch Loop 工作的持续性目标。以下 3 项默认开启。',
    'Default': '默认',
    'Find and fix security vulnerabilities across dependencies, secrets, input handling, access control, and configuration.': '排查并修复依赖项、密钥、输入处理、访问控制及配置中的安全漏洞。',
    'Eliminate latency and performance bottlenecks across queries, asynchronous I/O, hot loops, and payloads.': '消除查询、异步 I/O、高频循环及数据负载中的延迟与性能瓶颈。',
    'Ensure the product remains fully accessible to all users by resolving compliance violations and adhering to accessibility guidelines.': '通过修复合规性问题并遵循无障碍规范，确保产品对所有用户都完全无障碍可用。',
    'Sounds good': '好的',

    // H. Stitch Loop 连接 GitHub 页
    'Get Loop to write PRs': '让 Loop 为你编写 PR',
    'Connecting your Github repository lets Stitch Loop deliver': '连接你的 GitHub 仓库后，Stitch Loop 可提供',
    'code-grounded suggestions': '基于代码的精准建议',
    'and': '并',
    'allows Stitch Loop to turn suggestions into fixes via': '允许 Stitch Loop 将建议转化为修复并提交',
    'pull requests': 'Pull Request',
    'generate suggestions only': '仅生成建议',
    'codebase stays private': '代码库保持私密',
    'securely stored': '安全存储',
    'Sign in with GitHub to choose which organization and repositories Stitch Loop can access.': '使用 GitHub 登录，选择允许 Stitch Loop 访问的组织和仓库。',
    'Connect to GitHub': '连接到 GitHub',
    'Don\'t have GitHub admin access?': '没有 GitHub 管理员权限？',
    'Continue without code': '暂不连接代码库，继续',

    // I. Stitch Loop 添加仓库页
    'Add repos to your Workspace': '添加仓库到你的工作区',
    'Choose the repositories Stitch Loop should analyze and suggest improvements for.': '选择需要 Stitch Loop 分析并提供改进建议的仓库。',
    'Change': '更改',
    'Search repositories': '搜索仓库',
    'Select up to 5 items': '最多选择 5 项',
    'Add repos': '添加仓库',
    'Add 1 repo': '添加 1 个仓库',
    'Saving...': '正在保存...',

    // J. Stitch Loop 添加上下文 / 集成页
    'Add Context': '添加上下文',
    'Point Stitch Loop to data streams and files that can help it make better suggestions': '为 Stitch Loop 指定数据流和文件，帮助它提供更精准的建议',
    'Amplitude Logo': 'Amplitude 图标',
    'Keep API Usage High': '保持高 API 使用率',
    'Upload a file as context': '上传文件作为上下文',
    'Browse integrations...': '浏览集成...',
    'Skip for now': '暂时跳过',

    // K. Stitch Loop 工作区主界面与对话栏
    'Home': '首页',
    'Breadcrumb': '面包屑导航',
    'Overview': '概览',
    'Search': '搜索',
    'Workspace sidebar': '工作区侧边栏',
    'Navigation': '导航',
    'Context': '上下文',
    'Skills': '技能',
    'Feedback': '反馈',
    'Resize sidebar': '调整侧边栏宽度',
    'Find a loop or a suggestion...': '查找 Loop 或建议...',
    'Close search': '关闭搜索',
    'Open search': '打开搜索',
    'Grid': '网格视图',
    'Basic': '精简视图',
    'Expanded': '展开视图',
    'Create loop': '创建 Loop',
    'All Loops': '全部 Loops',
    'My Loops': '我的 Loops',
    'Starred': '已星标',
    'Sort by': '排序方式',
    'Date': '日期',
    'Health': '健康度',
    'Get notified about new suggestions via email?': '是否通过邮件接收新建议通知？',
    'Yes': '是',
    'Dismiss': '忽略',
    'Show more': '显示更多',
    'Add more Loops': '添加更多 Loops',
    'e.g. Watch onboarding for regressions and UX friction...': '例如：监测新手引导流程中的回归问题与体验卡点...',
    'Optimize System Performance': '优化系统性能',
    'Star loop': '星标 Loop',
    'No measurements yet': '暂无监测数据',
    'Suggestions': '建议',
    'In progress': '进行中',
    'Ready for review': '待评审',
    'queued': '排队中',
    'Ensure Web Accessibility': '保障 Web 无障碍体验',
    'Harden Application Security': '加固应用安全',
    'Stitch can make mistakes, so double-check it and': 'Stitch 可能会出错，请仔细核对并',
    'use code with caution (opens in a new tab)': '谨慎使用代码（在新标签页中打开）',
    'use code with caution': '谨慎使用代码',
    '. You\'re responsible for the actions Stitch takes.': '。你需对 Stitch 执行的操作负责。',
    'Dismiss disclaimer': '关闭免责声明',
    'Chat': '对话',
    'Resize chat': '调整对话栏宽度',
    'Current chat, chat history': '当前对话、历史记录',
    'Current chat': '当前对话',
    'New chat': '新建对话',
    'Close chat': '关闭对话',
    'Ask anything about your workspace...': '询问关于你工作区的任何问题...',
    'Chat message': '对话消息',
    'Summarise recent suggestions...': '总结近期建议...',
    'Generate a weekly report...': '生成周报...',
    'Draft a status update...': '起草一份状态更新...',
    'Send': '发送',
    'Help me create a new Loop': '帮我创建一个新的 Loop',
    'What changed across my loops this week?': '本周我的 Loops 有哪些变化？',
    'Which loop needs my attention?': '哪个 Loop 需要我重点关注？',
    'Personal': '个人',
    'No workspaces': '暂无工作区',
    'Workspace Settings': '工作区设置',
    'Search history...': '搜索历史记录...',
    'Search chat history': '搜索对话历史',
    'No previous sessions': '暂无历史会话',

    // L. Stitch Loop 详情页
    'Previous': '上一个',
    'Show less': '收起',
    'Loop progress': 'Loop 进度',
    'Add metric': '添加指标',
    'Tasks': '任务',
    'Activity': '动态',
    'Active': '运行中',
    'Loop run queued': 'Loop 运行排队中',
    'Waiting for model capacity. Generation will start automatically.': '正在等待模型算力，生成将自动开始。',
    'Why is this loop\'s health score what it is?': '为什么这个 Loop 的健康度评分是这样？',
    'What should I start first?': '我应该先从哪一项开始？',
    'Suggest a metric to track': '推荐一个需要追踪的指标',
    'Re-run Loop': '重新运行 Loop',
    'Pause Loop': '暂停 Loop',
    'Copy link': '复制链接',
    'Edit': '编辑',

    // M. Stitch Loop 上下文与集成页
    'Integrations': '集成',
    'Files': '文件',
    'Links': '链接',
    'How Loop learns': 'Loop 如何学习',
    'Point Stitch Loop to data streams about your product like error monitoring, product analytics, and more': '为 Stitch Loop 接入产品相关的数据流，例如错误监控、产品分析等',
    'Add': '添加',
    'Connect your tools': '连接你的工具',
    'Stitch Loop integrates with 188+ tools — connect your stack and let Stitch Loop work with real context.': 'Stitch Loop 支持集成 188+ 款工具——连接你的技术栈，让 Stitch Loop 基于真实上下文开展工作。',
    'Add your first integration': '添加你的首个集成',
    'Show built-in integrations': '显示内置集成',
    'How does Stitch Loop handle data privacy and security?': 'Stitch Loop 如何保障数据隐私与安全？',
    'What changed in the last sprint?': '上一个迭代周期有哪些变化？',
    'Connect Slack or Linear': '连接 Slack 或 Linear',
    'What context are my loops missing?': '我的 Loops 缺少哪些上下文？',
    'Point Stitch Loop to documents to help it understand your product': '为 Stitch Loop 提供文档，帮助它更好地理解你的产品',
    'Attach static context': '添加静态上下文',
    'Add file': '添加文件',
    'Find tasks blocked on review...': '查找卡在评审环节的任务...',
    'Point Stitch Loop to web documentation and links': '为 Stitch Loop 提供网页文档和链接',
    'Attach web links': '添加网页链接',
    'Add link': '添加链接',
    'Source code repositories connected to this workspace': '已连接到此工作区的源代码仓库',
    'How Stitch Loop builds context from your workspace activity': 'Stitch Loop 如何从你的工作区活动中构建上下文',
    'Stitch Loop learns with your team': 'Stitch Loop 与你的团队共同学习',
    'Stitch Loop automatically learns codebase conventions, architecture decisions, and product patterns as your team works in this workspace.': '随着你的团队在此工作区中开展工作，Stitch Loop 会自动学习代码库规范、架构决策和产品模式。',

    // N. Stitch Loop 技能页
    'Product description': '产品描述',
    'Download': '下载',
    'Add skill': '添加技能',
    'Find': '查找',
    'Find skills': '查找技能',
    'Skill files': '技能文件',
    'Insight guidelines': '洞察指南',
    'Insight protocol': '洞察规范',
    'Insight workflow': '洞察工作流',
    'Investigate coding task': '排查编码任务',
    'Investigate insight': '排查洞察',
    'Investigate session trace': '排查会话追踪',
    'Investigation report guidelines': '排查报告指南',
    'Manage skills': '管理技能',
    'Performance optimization guidelines': '性能优化指南',
    'Priority metrics': '核心指标',
    'Run web app': '运行 Web 应用',
    'Security hardening guidelines': '安全加固指南',
    'Solution guidelines': '方案指南',
    'Solution protocol': '方案规范',
    'Solution workflow': '方案工作流',
    'Stitch design': 'Stitch 设计',
    'System overview': '系统概览',
    'System workflow': '系统工作流',
    'Web accessibility guidelines': 'Web 无障碍指南',
    'No content': '暂无内容',
    'Add content': '添加内容',
    'Create a skill from my last task': '根据我上一个任务创建技能',
    'Explain what this skill does': '解释这个技能的作用',
    'Which loops use this skill?': '哪些 Loops 使用了这个技能？',

    // O. Stitch Loop 用户菜单
    'User Settings': '用户设置',
    'Become a Design Partner': '成为设计合作伙伴',
    'Toggle theme': '切换主题',
    'Light mode': '浅色模式',
    'Dark mode': '深色模式',
    'Licenses': '开源许可',

    // P. Stitch Loop 命令面板、通知面板与长描述
    'Command Palette': '命令面板',
    'Search for a command to run...': '搜索要运行的命令...',
    'Type a command or search...': '输入命令或搜索...',
    'Pages': '页面',
    'Notification settings': '通知设置',
    'No notifications': '暂无通知',
    'Updates that require review will show up here': '需要你评审的更新将显示在这里',
    'Systematically identify and resolve latency and performance bottlenecks across the codebase. Scope includes eliminating database and network waterfalls, resolving asynchronous I/O and concurrency stalls, optimizing hot-path algorithmic loops, and reducing payload over-fetching and redundant recomputation.': '系统性地识别并解决代码库中的延迟与性能瓶颈。范围包括消除数据库和网络瀑布流、解决异步 I/O 与并发停滞、优化热路径算法循环，以及减少数据负载过度获取与冗余重复计算。',
    'Failed': '失败',
    'Closed': '已关闭',

    // Q. Stitch Loop 安全详情页与指标词条（v1.31 新增）
    'No critical flaws, but ten confirmed P2/P3 SSRF and access gaps.': '无严重缺陷，但确认存在 10 项 P2/P3 级 SSRF 与访问控制漏洞。',
    'last run': '上次运行',
    'Systematically identify and remediate application security risks across the codebase. Scope includes vulnerable dependencies, hard-coded secrets, injection and unsafe input handling, authentication and authorization gaps, insecure configuration, sensitive data exposure, and CI/CD supply chain weaknesses.': '系统性地识别并修复代码库中的应用安全风险。范围涵盖存在漏洞的依赖项、硬编码密钥、注入与不安全输入处理、认证与授权缺陷、不安全配置、敏感数据泄露以及 CI/CD 供应链薄弱环节。',
    'High-severity security findings (P0/P1)': '高危安全发现（P0/P1）',
    'baseline': '基线',
    'Edit High-severity security findings (P0/P1)': '编辑高危安全发现（P0/P1）',
    'Count of reachable P0 and P1 security findings identified by the codebase security scan (including findings matching existing insights).': '代码库安全扫描识别出的可达 P0 和 P1 级安全发现数量（含与已有洞察匹配的发现）。',
    'Info for High-severity security findings (P0/P1)': '高危安全发现（P0/P1）说明',
    'Total codebase security findings': '代码库安全发现总数',
    'Edit Total codebase security findings': '编辑代码库安全发现总数',
    'Total count of reachable security findings (P0-P3) across all vulnerability types identified by the codebase security scan.': '代码库安全扫描识别出的所有漏洞类型中，可达安全发现（P0-P3）的总数量。',
    'Info for Total codebase security findings': '代码库安全发现总数说明',

    // R. Stitch Loop 无障碍详情页与指标词条（v1.31 新增）
    '30 WCAG violations and 60% keyboard journey pass rate block accessibility': '存在 30 项 WCAG 违规且键盘操作旅程通过率为 60%，阻碍无障碍体验。',
    'Identify accessibility defects across all frontend pages and UI components. Look up and verify official W3C guidelines (WCAG 2.2) so that every discovered insight and proposed solution includes exact criteria citations and source code references.': '排查所有前端页面与 UI 组件的无障碍缺陷。核查并对照官方 W3C 规范（WCAG 2.2），确保每条发现的洞察与修复方案均附带准确条款引用与源码位置。',
    'Automated WCAG 2.2 A/AA violation nodes': '自动化 WCAG 2.2 A/AA 违规节点数',
    'Edit Automated WCAG 2.2 A/AA violation nodes': '编辑自动化 WCAG 2.2 A/AA 违规节点数',
    'Total DOM nodes failing axe-core WCAG 2.2 Level A and AA checks across 7 core frontend UI states (home unauthed, login modal, home authed, settings drawer, AI diagnose modal, admin edit mode, and light theme). Lower is better.': '在 7 个核心前端界面状态（未登录首页、登录弹窗、已登录首页、设置抽屉、AI 诊断弹窗、后台编辑模式与浅色主题）下，未通过 axe-core WCAG 2.2 A 级和 AA 级检查的 DOM 节点总数。越低越好。',
    'Info for Automated WCAG 2.2 A/AA violation nodes': '自动化 WCAG 2.2 A/AA 违规节点数说明',
    'Failing WCAG 2.2 A/AA criteria': '未通过的 WCAG 2.2 A/AA 条款数',
    'Edit Failing WCAG 2.2 A/AA criteria': '编辑未通过的 WCAG 2.2 A/AA 条款数',
    'Number of unique WCAG 2.2 Level A and AA success criteria with at least one automated axe-core violation across the 7 audited frontend UI states. Lower is better.': '在审计的 7 个前端界面状态下，至少存在一项 axe-core 自动化违规的唯一 WCAG 2.2 A 级和 AA 级成功准则数量。越低越好。',
    'Info for Failing WCAG 2.2 A/AA criteria': '未通过的 WCAG 2.2 A/AA 条款数说明',
    'Keyboard-completable core journeys': '可全键盘完成的核心旅程占比',
    'Edit Keyboard-completable core journeys': '编辑可全键盘完成的核心旅程占比',
    'Percentage of 5 critical frontend user journeys that can be completed end-to-end using keyboard only without a pointing device. Higher is better.': '仅使用键盘、无需指针设备即可端到端完成的 5 条关键前端用户旅程占比。越高越好。',
    'Info for Keyboard-completable core journeys': '可全键盘完成的核心旅程占比说明',

    // S. 技能折叠控件（v1.31 新增）
    'Collapse skill': '收起技能'
  };

  function normalizeKey(str) {
    return str
      .replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '')
      .replace(/\u2026/g, '...')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2010\u2011\u2012\u2013\u2212]/g, '-')
      .replace(/\u00A0/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/\(\s+/g, '(')
      .replace(/\s+\)/g, ')')
      .trim()
      .toLowerCase();
  }

  const LOWER_DICT = Object.create(null);
  for (const [k, v] of Object.entries(EXACT_DICT)) {
    LOWER_DICT[normalizeKey(k)] = v;
  }

  const PLACEHOLDER_KEYS = new Set([
    normalizeKey('Describe your design'),
    normalizeKey('Describe your design...'),
    normalizeKey('Screen, flow, or component'),
    normalizeKey('Paste a DESIGN.md file here'),
    normalizeKey('Paste a DESIGN.md file here...'),
    normalizeKey('Paste link here'),
    normalizeKey('Acme Co Widget'),
    normalizeKey('e.g. Watch onboarding for regressions and UX friction...'),
    normalizeKey('e.g., Favor dark mode examples from the design files. The attached image is an example of the brand logo.')
  ]);

  const MONTH_MAP = {
    jan: '1', feb: '2', mar: '3', apr: '4', may: '5', jun: '6',
    jul: '7', aug: '8', sep: '9', oct: '10', nov: '11', dec: '12'
  };
  const DATE_REGEX = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+(\d{1,2}),\s+(\d{4})$/i;
  const RELATIVE_TIME_REGEX = /^(\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago$/i;
  const TIME_UNIT_MAP = { second: '秒', minute: '分钟', hour: '小时', day: '天', week: '周', month: '个月', year: '年' };
  const PER_WEEK_REGEX = /^([+-]?\d+(?:\.\d+)?%)\s+per\s+week$/i;
  const FILE_SIZE_LIMIT_REGEX = /^files?\s+must\s+be\s+(\d+(?:\.\d+)?\s*(?:b|kb|mb|gb))\s+or\s+smaller\.?$/i;
  const ADD_REPOS_REGEX = /^add\s+(\d+)\s+repos?$/i;
  const SELECT_UP_TO_REGEX = /^select\s+up\s+to\s+(\d+)\s+items?$/i;
  const NEW_PR_REGEX = /^new\s+pr\s+#(\d+)$/i;
  const TAILORED_LOOPS_REGEX = /^create\s+new\s+tailored\s+loops\s+for\s+(.+)$/i;

  const SKIP_CHILDREN_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'TEXTAREA', 'INPUT']);
  const ICON_TAGS = new Set(['MAT-ICON', 'MD-ICON', 'GOOGLE-SYMBOLS', 'M-ICON', 'DESC']);
  const ICON_CLASS_RE = /material-icons|material-symbols|google-symbols|mat-icon|icon-font|glyph|fa-solid|fa-regular/i;
  const ICON_FONT_RE = /Material\s*(Icons|Symbols)|Google\s*Symbols|Symbols\s*(Outlined|Rounded|Sharp)|Icon|Glyph/i;
  const LOWER_ICON_WORD_RE = /^[a-z][a-z0-9_]*$/;

  const TRANSLATABLE_ATTR_NAMES = new Set([
    'placeholder', 'title', 'aria-label', 'aria-placeholder', 'aria-description',
    'label', 'hint', 'supporting-text', 'placeholder-text', 'empty-text'
  ]);
  const OBSERVED_ATTRS = [
    'placeholder', 'data-placeholder', 'aria-placeholder', 'aria-description',
    'data-empty-text', 'data-text', 'label', 'hint', 'title', 'aria-label'
  ];

  const originalTextMap = new WeakMap();
  const originalAttrMap = new WeakMap();
  const originalPropMap = new WeakMap();
  let savedTitle = null;

  const observedRoots = new WeakSet();
  const attachedIframes = new WeakSet();
  const pendingRoots = new Set();
  let scheduled = false;

  function isOwnUiNode(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if (el.id === 'stitch-i18n-toast' || el.id === 'stitch-i18n-panel') return true;
    return Boolean(el.closest && el.closest('#stitch-i18n-panel, #stitch-i18n-toast'));
  }

  function isIconFontElement(el, rawText) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if (ICON_TAGS.has(el.tagName.toUpperCase())) return true;
    const cls = typeof el.className === 'string' ? el.className : '';
    if (cls && ICON_CLASS_RE.test(cls)) return true;

    const trimmed = typeof rawText === 'string' ? rawText.trim() : '';
    if (trimmed && LOWER_ICON_WORD_RE.test(trimmed)) {
      if (el.getAttribute('aria-hidden') === 'true' || el.getAttribute('role') === 'img') return true;
      try {
        const style = window.getComputedStyle(el);
        if (style.fontFamily && ICON_FONT_RE.test(style.fontFamily)) return true;
        if (style.fontFeatureSettings && /liga/i.test(style.fontFeatureSettings)) return true;
      } catch (_) {}
      return false;
    }

    try {
      const ff = window.getComputedStyle(el).fontFamily || '';
      if (ICON_FONT_RE.test(ff)) return true;
    } catch (_) {}
    return false;
  }

  function translateString(raw) {
    if (!raw || typeof raw !== 'string') return raw;
    const trimmed = raw.trim();
    // 纯小写单词且未在词典中以小写显式定义，视为图标字体关键词（如 experiment / close / help），跳过翻译
    if (/^[a-z]+$/.test(trimmed) && !Object.prototype.hasOwnProperty.call(EXACT_DICT, trimmed)) {
      return raw;
    }
    const key = normalizeKey(raw);
    if (!key) return raw;

    let translated = LOWER_DICT[key];
    if (!translated) {
      const m = key.match(DATE_REGEX);
      if (m) translated = `${m[3]}年${MONTH_MAP[m[1]]}月${m[2]}日`;
    }
    if (!translated) {
      const m = key.match(RELATIVE_TIME_REGEX);
      if (m) translated = `${m[1]} ${TIME_UNIT_MAP[m[2]]}前`;
    }
    if (!translated) {
      const m = key.match(PER_WEEK_REGEX);
      if (m) translated = `每周 ${m[1]}`;
    }
    if (!translated) {
      const m = key.match(FILE_SIZE_LIMIT_REGEX);
      if (m) translated = `文件大小不能超过 ${m[1].replace(/\s+/g, '').toUpperCase()}`;
    }
    if (!translated) {
      const m = key.match(ADD_REPOS_REGEX);
      if (m) translated = `添加 ${m[1]} 个仓库`;
    }
    if (!translated) {
      const m = key.match(SELECT_UP_TO_REGEX);
      if (m) translated = `最多选择 ${m[1]} 项`;
    }
    if (!translated) {
      const m = key.match(NEW_PR_REGEX);
      if (m) translated = `新 PR #${m[1]}`;
    }
    if (!translated) {
      const m = trimmed.match(TAILORED_LOOPS_REGEX);
      if (m) translated = `为 ${m[1]} 创建新的专属 Loops`;
    }
    if (!translated) return raw;

    return raw.match(/^\s*/)[0] + translated + raw.match(/\s*$/)[0];
  }

  function translateTitle() {
    if (!isEnabled || !document.title) return;
    const current = document.title;
    const next = translateString(current);
    if (next !== current) {
      savedTitle = { orig: current, zh: next };
      document.title = next;
    }
  }

  function restoreTitle() {
    if (savedTitle && document.title === savedTitle.zh) document.title = savedTitle.orig;
  }

  function recordAttrOriginal(el, attrName, orig, zh) {
    let map = originalAttrMap.get(el);
    if (!map) { map = new Map(); originalAttrMap.set(el, map); }
    const prev = map.get(attrName);
    if (!prev || prev.zh !== orig) map.set(attrName, { orig, zh });
    else prev.zh = zh;
  }

  function recordPropOriginal(el, propName, orig, zh) {
    let rec = originalPropMap.get(el);
    if (!rec) { rec = {}; originalPropMap.set(el, rec); }
    const prev = rec[propName];
    if (!prev || prev.zh !== orig) rec[propName] = { orig, zh };
    else prev.zh = zh;
  }

  function translateAttributes(el) {
    if (!isEnabled || !el || !el.attributes || isOwnUiNode(el)) return;
    for (let i = 0; i < el.attributes.length; i++) {
      const attr = el.attributes[i];
      const name = attr.name.toLowerCase();
      if (name === 'data-placeholder' && el.closest && el.closest('[contenteditable="true"]')) continue;
      if (TRANSLATABLE_ATTR_NAMES.has(name) || name.startsWith('data-')) {
        const original = attr.value;
        const next = translateString(original);
        if (next !== original) {
          recordAttrOriginal(el, attr.name, original, next);
          el.setAttribute(attr.name, next);
        }
      }
    }
    if ('placeholder' in el && typeof el.placeholder === 'string' && el.placeholder) {
      const original = el.placeholder;
      const next = translateString(original);
      if (next !== original) {
        recordPropOriginal(el, 'placeholder', original, next);
        el.placeholder = next;
      }
    }
    if (el.tagName === 'INPUT' && (el.type === 'submit' || el.type === 'button') && el.value) {
      const original = el.value;
      const next = translateString(original);
      if (next !== original) {
        recordPropOriginal(el, 'value', original, next);
        el.value = next;
      }
    }
  }

  function restoreAttributes(el) {
    if (!el || isOwnUiNode(el)) return;
    const attrMap = originalAttrMap.get(el);
    if (attrMap) {
      for (const [attrName, rec] of attrMap.entries()) {
        if (el.getAttribute(attrName) === rec.zh) el.setAttribute(attrName, rec.orig);
      }
    }
    const propRec = originalPropMap.get(el);
    if (propRec) {
      if (propRec.placeholder && el.placeholder === propRec.placeholder.zh) el.placeholder = propRec.placeholder.orig;
      if (propRec.value && el.value === propRec.value.zh) el.value = propRec.value.orig;
    }
  }

  function handleIframeElement(iframe) {
    if (!iframe || iframe.tagName !== 'IFRAME') return;
    const tryProcess = () => {
      try {
        const doc = iframe.contentDocument;
        if (doc && doc.body) {
          observeRoot(doc.body);
          if (isEnabled) translateNode(doc.body); else restoreNode(doc.body);
        }
      } catch (_) {}
      try {
        if (iframe.contentWindow) iframe.contentWindow.postMessage({ type: 'STITCH_I18N_ACTIVATE', enabled: isEnabled }, '*');
      } catch (_) {}
    };
    tryProcess();
    if (!attachedIframes.has(iframe)) {
      attachedIframes.add(iframe);
      iframe.addEventListener('load', () => {
        tryProcess();
        setTimeout(tryProcess, 400);
        setTimeout(tryProcess, 1200);
      });
    }
  }

  function translateNode(node) {
    if (!isEnabled || !node) return;
    if (node.nodeType === Node.TEXT_NODE) {
      const parent = node.parentElement;
      if (parent) {
        if (isOwnUiNode(parent)) return;
        const tag = parent.tagName.toUpperCase();
        if (SKIP_CHILDREN_TAGS.has(tag) || ICON_TAGS.has(tag)) return;
        const cls = typeof parent.className === 'string' ? parent.className : '';
        if (cls && ICON_CLASS_RE.test(cls)) return;
        if (parent.isContentEditable) {
          const key = normalizeKey(node.nodeValue || '');
          const isKnownPlaceholder = PLACEHOLDER_KEYS.has(key);
          const isPlaceholderNode = isKnownPlaceholder || parent.getAttribute('aria-hidden') === 'true' || /placeholder/i.test(cls);
          const isFocused = document.activeElement === parent || (document.activeElement && parent.contains(document.activeElement));
          if (!isPlaceholderNode || (isFocused && !isKnownPlaceholder)) return;
        }
      }
      const original = node.nodeValue;
      const next = translateString(original);
      if (next !== original) {
        if (parent && isIconFontElement(parent, original)) return;
        const prev = originalTextMap.get(node);
        if (!prev || prev.zh !== original) originalTextMap.set(node, { orig: original, zh: next });
        else prev.zh = next;
        node.nodeValue = next;
      }
      return;
    }

    if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (isOwnUiNode(node)) return;
        translateAttributes(node);
        if (node.tagName === 'IFRAME') handleIframeElement(node);
        if (node.shadowRoot) { observeRoot(node.shadowRoot); translateNode(node.shadowRoot); }
        const tag = node.tagName.toUpperCase();
        if (SKIP_CHILDREN_TAGS.has(tag) || ICON_TAGS.has(tag)) return;
      }
      for (let child = node.firstChild; child; child = child.nextSibling) translateNode(child);
    }
  }

  function sweepInputs(root) {
    if (!isEnabled || !root || !root.querySelectorAll) return;
    try {
      const targets = root.querySelectorAll('textarea, input, [contenteditable], [role="textbox"], [placeholder], [data-placeholder], [aria-placeholder]');
      for (let i = 0; i < targets.length; i++) {
        const el = targets[i];
        translateAttributes(el);
        if (el.shadowRoot) { observeRoot(el.shadowRoot); translateNode(el.shadowRoot); sweepInputs(el.shadowRoot); }
        if (el.isContentEditable) translateNode(el);
      }
    } catch (_) {}
  }

  function restoreNode(node) {
    if (!node) return;
    if (node.nodeType === Node.TEXT_NODE) {
      const rec = originalTextMap.get(node);
      if (rec && node.nodeValue === rec.zh) node.nodeValue = rec.orig;
      return;
    }
    if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (isOwnUiNode(node)) return;
        restoreAttributes(node);
        if (node.tagName === 'IFRAME') {
          try { if (node.contentDocument && node.contentDocument.body) restoreNode(node.contentDocument.body); } catch (_) {}
        }
        if (node.shadowRoot) restoreNode(node.shadowRoot);
        if (SKIP_CHILDREN_TAGS.has(node.tagName.toUpperCase())) return;
      }
      for (let child = node.firstChild; child; child = child.nextSibling) restoreNode(child);
    }
  }

  function scheduleTranslate(root) {
    if (!isEnabled) return;
    pendingRoots.add(root);
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      const roots = Array.from(pendingRoots);
      pendingRoots.clear();
      if (!isEnabled) return;
      for (const r of roots) { translateNode(r); sweepInputs(r); }
    });
  }

  function broadcastToChildFrames(msg) {
    const sent = new Set();
    try {
      for (let i = 0; i < window.frames.length; i++) {
        const fw = window.frames[i];
        if (fw && !sent.has(fw)) { sent.add(fw); try { fw.postMessage(msg, '*'); } catch (_) {} }
      }
    } catch (_) {}
    try {
      document.querySelectorAll('iframe').forEach((f) => {
        const fw = f.contentWindow;
        if (fw && !sent.has(fw)) { sent.add(fw); try { fw.postMessage(msg, '*'); } catch (_) {} }
      });
    } catch (_) {}
  }

  function observeRoot(root) {
    if (!root || observedRoots.has(root)) return;
    observedRoots.add(root);
    new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'childList') {
          for (const added of m.addedNodes) {
            if (added.nodeType === Node.ELEMENT_NODE) {
              if (added.tagName === 'IFRAME') handleIframeElement(added);
              else if (added.querySelectorAll) added.querySelectorAll('iframe').forEach(handleIframeElement);
            }
            if (isEnabled) scheduleTranslate(added);
          }
        } else if (isEnabled) {
          if (m.type === 'characterData') translateNode(m.target);
          else if (m.type === 'attributes') translateAttributes(m.target);
        }
      }
      if (isStitchTop && !panelDismissed && !document.getElementById('stitch-i18n-panel')) ensureFloatingPanel();
    }).observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: OBSERVED_ATTRS });
  }

  function applyLanguageState() {
    try {
      syncPlaceholderStyle();
      if (isEnabled) {
        translateTitle();
        if (document.body) { translateNode(document.body); sweepInputs(document.body); }
      } else {
        restoreTitle();
        if (document.body) restoreNode(document.body);
      }
      updateToggleButtonUI();
      broadcastToChildFrames({ type: 'STITCH_I18N_SET_ENABLED', enabled: isEnabled });
    } catch (err) {
      console.error('[Stitch 汉化] 切换语言出错:', err);
    }
  }

  function toggleLanguage() {
    if (!isStitchTop) {
      try { window.top.postMessage({ type: 'STITCH_I18N_TOGGLE_LANG' }, '*'); } catch (_) {}
      return;
    }
    isEnabled = !isEnabled;
    saveEnabledState(isEnabled);
    applyLanguageState();
    showToast(isEnabled ? '已切换为「简体中文」界面（已记住你的选择）' : '已恢复「原版英文」界面（已记住你的选择）');
  }

  // 2. 未汉化英文扫描器 + 输入框诊断器
  const SNAKE_ICON_RE = /^[a-z][a-z0-9]*(_[a-z0-9]+)+$/;
  const URL_OR_EMAIL_RE = /^(https?:\/\/|www\.|[\w.-]+@[\w.-]+\.\w+)/i;

  function isCandidateUntranslated(raw) {
    if (!raw || typeof raw !== 'string') return false;
    const cleaned = raw.replace(/\s+/g, ' ').trim();
    if (!cleaned || cleaned.length > 600 || !/[a-zA-Z]{2,}/.test(cleaned)) return false;
    if (/[\u4e00-\u9fff]/.test(cleaned) || SNAKE_ICON_RE.test(cleaned) || URL_OR_EMAIL_RE.test(cleaned)) return false;
    const key = normalizeKey(cleaned);
    if (
      LOWER_DICT[key] ||
      DATE_REGEX.test(key) ||
      RELATIVE_TIME_REGEX.test(key) ||
      PER_WEEK_REGEX.test(key) ||
      FILE_SIZE_LIMIT_REGEX.test(key) ||
      ADD_REPOS_REGEX.test(key) ||
      SELECT_UP_TO_REGEX.test(key) ||
      NEW_PR_REGEX.test(key) ||
      TAILORED_LOOPS_REGEX.test(cleaned)
    ) return false;
    return true;
  }

  function isElementHiddenOrIcon(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    if (isOwnUiNode(el) || el.hidden) return true;
    const tag = el.tagName.toUpperCase();
    if (SKIP_CHILDREN_TAGS.has(tag) || ICON_TAGS.has(tag)) return true;
    const cls = typeof el.className === 'string' ? el.className : '';
    if (cls && ICON_CLASS_RE.test(cls)) return true;
    try {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return true;
      if (style.fontFamily && ICON_FONT_RE.test(style.fontFamily)) return true;
    } catch (_) {}
    return false;
  }

  function collectUntranslatedFromRoot(root, bucket, stats) {
    if (!root) return;
    const addIfValid = (str) => {
      if (isCandidateUntranslated(str)) {
        const cleaned = str.replace(/\s+/g, ' ').trim();
        bucket.set(normalizeKey(cleaned), cleaned);
      }
    };
    const walk = (node) => {
      if (!node) return;
      if (node.nodeType === Node.TEXT_NODE) {
        const parent = node.parentElement;
        if (!parent || isElementHiddenOrIcon(parent) || isIconFontElement(parent, node.nodeValue)) return;
        if (parent.isContentEditable && parent.getAttribute('aria-hidden') !== 'true' && !/placeholder/i.test(String(parent.className || ''))) return;
        addIfValid(node.nodeValue);
        return;
      }
      if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          if (isOwnUiNode(node)) return;
          for (const attr of OBSERVED_ATTRS) if (node.hasAttribute(attr)) addIfValid(node.getAttribute(attr));
          if ('placeholder' in node && typeof node.placeholder === 'string') addIfValid(node.placeholder);
          if (node.tagName === 'IFRAME') {
            try { if (node.contentDocument && node.contentDocument.body) { if (stats) stats.localIframes += 1; walk(node.contentDocument.body); } } catch (_) {}
          }
          if (isElementHiddenOrIcon(node)) return;
          if (node.shadowRoot) walk(node.shadowRoot);
        }
        for (let child = node.firstChild; child; child = child.nextSibling) walk(child);
      }
    };
    walk(root);
  }

  function scanLocalFrame() {
    const bucket = new Map();
    const stats = { localIframes: 0 };
    if (document.body) collectUntranslatedFromRoot(document.body, bucket, stats);
    return { items: Array.from(bucket.values()), localIframes: stats.localIframes };
  }

  function inspectLocalInputs() {
    const reports = [];
    const seen = new Set();
    const inspectRoot = (root, prefix) => {
      if (!root || !root.querySelectorAll) return;
      root.querySelectorAll('textarea, input, [contenteditable], [role="textbox"], [data-placeholder]').forEach((el) => {
        if (seen.has(el) || isOwnUiNode(el)) return;
        seen.add(el);
        const attrs = {};
        for (let i = 0; i < el.attributes.length; i++) {
          const a = el.attributes[i];
          if (/^(placeholder|aria-|data-|role|contenteditable|type|label|hint|name)/i.test(a.name)) attrs[a.name] = a.value;
        }
        let beforeContent = '';
        try { const c = window.getComputedStyle(el, '::before').content; if (c && c !== 'none' && c !== 'normal') beforeContent = c; } catch (_) {}
        const childBefore = [];
        if (el.isContentEditable) {
          el.querySelectorAll('*').forEach((ch) => {
            try { const c = window.getComputedStyle(ch, '::before').content; if (c && c !== 'none' && c !== 'normal') childBefore.push(`${ch.tagName.toLowerCase()}::before=${c}`); } catch (_) {}
          });
        }
        reports.push(
          `${prefix}<${el.tagName.toLowerCase()}> prop.placeholder=${JSON.stringify(el.placeholder || '')} attrs=${JSON.stringify(attrs)}` +
          (beforeContent ? ` ::before=${beforeContent}` : '') +
          (childBefore.length ? ` childBefore=${JSON.stringify(childBefore)}` : '') +
          (el.shadowRoot ? ' [hasOpenShadowRoot]' : '')
        );
      });
      root.querySelectorAll('*').forEach((el) => {
        if (el.shadowRoot) inspectRoot(el.shadowRoot, `${prefix}[shadow:${el.tagName.toLowerCase()}] `);
      });
    };
    if (document.body) inspectRoot(document.body, `[${location.hostname}] `);
    return reports;
  }

  function escapeSingleQuote(str) { return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'"); }

  function copyTextToClipboard(text) {
    try { if (typeof GM_setClipboard === 'function') { GM_setClipboard(text, 'text'); return true; } } catch (_) {}
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).catch(() => {}); return true; }
    return false;
  }

  function getUiMountRoot() { return document.body || document.documentElement; }

  function showToast(message, isError = false) {
    const mountRoot = getUiMountRoot();
    if (!mountRoot) return;
    const existing = document.getElementById('stitch-i18n-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.id = 'stitch-i18n-toast';
    toast.textContent = message;
    Object.assign(toast.style, {
      position: 'fixed', top: '20px', right: '20px', zIndex: '2147483647', maxWidth: '380px',
      padding: '12px 16px', borderRadius: '10px', background: isError ? '#b91c1c' : '#18181b',
      color: '#ffffff', fontSize: '13px', lineHeight: '1.5', whiteSpace: 'pre-line',
      fontFamily: 'system-ui, -apple-system, sans-serif', boxShadow: '0 8px 24px rgba(0,0,0,0.28)',
      border: '1px solid rgba(255,255,255,0.14)', transition: 'opacity 0.25s ease'
    });
    mountRoot.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 260); }, 4000);
  }

  // 3. 右下角悬浮工具条
  function updateToggleButtonUI() {
    const dot = document.getElementById('stitch-i18n-toggle-dot');
    const label = document.getElementById('stitch-i18n-toggle-label');
    const btn = document.getElementById('stitch-i18n-toggle-btn');
    if (!dot || !label || !btn) return;
    if (isEnabled) {
      dot.style.background = '#22c55e'; label.textContent = '中 / EN';
      btn.title = '当前：简体中文（点击切换回原版英文，快捷键 Alt+Shift+L）';
    } else {
      dot.style.background = '#a1a1aa'; label.textContent = 'EN / 中';
      btn.title = '当前：原版英文（点击切换为简体中文，快捷键 Alt+Shift+L）';
    }
  }

  function ensureFloatingPanel() {
    try {
      const mountRoot = getUiMountRoot();
      if (!isStitchTop || panelDismissed || !mountRoot) return;
      if (document.getElementById('stitch-i18n-panel')) { updateToggleButtonUI(); return; }

      const panel = document.createElement('div');
      panel.id = 'stitch-i18n-panel';
      Object.assign(panel.style, {
        position: 'fixed', bottom: '20px', right: '20px', zIndex: '2147483646',
        display: 'flex', alignItems: 'center', gap: '2px', padding: '4px 6px', borderRadius: '999px',
        background: 'rgba(24, 24, 27, 0.92)', backdropFilter: 'blur(8px)', color: '#ffffff',
        fontSize: '12px', lineHeight: '1.2', fontFamily: 'system-ui, -apple-system, sans-serif',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.24)', border: '1px solid rgba(255, 255, 255, 0.16)'
      });

      const addHover = (btn) => {
        btn.addEventListener('mouseenter', () => { btn.style.background = 'rgba(255, 255, 255, 0.14)'; });
        btn.addEventListener('mouseleave', () => { btn.style.background = 'transparent'; });
      };

      const toggleBtn = document.createElement('button');
      toggleBtn.id = 'stitch-i18n-toggle-btn'; toggleBtn.type = 'button';
      Object.assign(toggleBtn.style, {
        display: 'inline-flex', alignItems: 'center', gap: '6px', border: 'none', background: 'transparent',
        color: '#ffffff', cursor: 'pointer', padding: '4px 9px', fontSize: '12px', fontWeight: '600', borderRadius: '999px', lineHeight: '1.2'
      });
      const dot = document.createElement('span'); dot.id = 'stitch-i18n-toggle-dot';
      Object.assign(dot.style, { width: '7px', height: '7px', borderRadius: '50%', display: 'inline-block', flexShrink: '0' });
      const toggleLabel = document.createElement('span'); toggleLabel.id = 'stitch-i18n-toggle-label';
      toggleBtn.appendChild(dot); toggleBtn.appendChild(toggleLabel);
      addHover(toggleBtn); toggleBtn.addEventListener('click', toggleLanguage);

      const divider = document.createElement('span');
      Object.assign(divider.style, { width: '1px', height: '14px', background: 'rgba(255, 255, 255, 0.2)', margin: '0 2px' });

      const scanBtn = document.createElement('button');
      scanBtn.type = 'button'; scanBtn.textContent = '📋 采集未汉化';
      scanBtn.title = '扫描当前页面（含内嵌框架）未汉化英文并复制到剪贴板 (Alt+Shift+E)';
      Object.assign(scanBtn.style, {
        border: 'none', background: 'transparent', color: '#ffffff', cursor: 'pointer',
        padding: '4px 8px', fontSize: '12px', fontWeight: '500', borderRadius: '999px', lineHeight: '1.2'
      });
      addHover(scanBtn); scanBtn.addEventListener('click', startCoordinatedScan);

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button'; closeBtn.textContent = '×';
      closeBtn.title = '暂时隐藏悬浮条（刷新页面或在油猴菜单中可恢复）';
      Object.assign(closeBtn.style, {
        border: 'none', background: 'transparent', color: 'rgba(255, 255, 255, 0.7)',
        cursor: 'pointer', padding: '2px 6px', fontSize: '14px', lineHeight: '1', borderRadius: '999px'
      });
      addHover(closeBtn);
      closeBtn.addEventListener('click', () => { panelDismissed = true; panel.remove(); });

      panel.appendChild(toggleBtn); panel.appendChild(divider); panel.appendChild(scanBtn); panel.appendChild(closeBtn);
      mountRoot.appendChild(panel);
      updateToggleButtonUI();
    } catch (err) {
      console.error('[Stitch 汉化] 悬浮条渲染失败:', err);
    }
  }

  let activeScan = null;
  let activeDiag = null;

  function finishScan() {
    if (!activeScan) return;
    const { itemsMap, respondedFrames, totalIframes } = activeScan;
    activeScan = null;
    const list = Array.from(itemsMap.values());
    const frameHint = totalIframes > 0 ? `（共检测 ${totalIframes} 个 iframe，成功响应 ${respondedFrames} 个）` : '';
    if (list.length === 0) {
      if (totalIframes > 0 && respondedFrames === 0) {
        const srcs = Array.from(document.querySelectorAll('iframe')).map((f) => f.getAttribute('src') || '(无 src)').join('\n');
        copyTextToClipboard(`// iframe 未响应诊断\n${srcs}`);
        showToast(`检测到 ${totalIframes} 个 iframe 但均未响应！\n已将 iframe 地址复制到剪贴板，发给我即可针对性修复。`, true);
      } else {
        showToast(`未扫描到残留的英文界面文本${frameHint}。`);
      }
      return;
    }
    const output = [
      `// Google Stitch 未汉化英文扫描结果（共 ${list.length} 条）${frameHint}`,
      '// 提示：如包含你的私人项目名，发送前可手动删掉对应行',
      ...list.map((text) => `'${escapeSingleQuote(text)}': '',`)
    ].join('\n');
    copyTextToClipboard(output);
    console.log('[Stitch 汉化] 扫描结果：\n' + output);
    showToast(`已复制 ${list.length} 条未汉化英文到剪贴板${frameHint}，直接粘贴发给我即可。`);
  }

  function startCoordinatedScan() {
    if (!isStitchTop) { try { window.top.postMessage({ type: 'STITCH_I18N_TRIGGER_SCAN' }, '*'); } catch (_) {} return; }
    if (activeScan && activeScan.timer) clearTimeout(activeScan.timer);
    document.querySelectorAll('iframe').forEach(handleIframeElement);
    const scanId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const itemsMap = new Map();
    const local = scanLocalFrame();
    for (const item of local.items) itemsMap.set(normalizeKey(item), item);
    activeScan = {
      scanId, itemsMap, totalIframes: document.querySelectorAll('iframe').length,
      respondedFrames: local.localIframes, timer: setTimeout(finishScan, 500)
    };
    broadcastToChildFrames({ type: 'STITCH_I18N_SCAN_REQ', scanId });
  }

  function startInputDiagnostic() {
    if (!isStitchTop) return;
    if (activeDiag && activeDiag.timer) clearTimeout(activeDiag.timer);
    const diagId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    activeDiag = {
      diagId, lines: inspectLocalInputs(),
      timer: setTimeout(() => {
        if (!activeDiag) return;
        const result = activeDiag.lines; activeDiag = null;
        const text = result.length ? `// Stitch 输入框结构诊断（共 ${result.length} 个）\n` + result.join('\n') : '// 未检测到输入框元素';
        copyTextToClipboard(text);
        showToast(`已复制 ${result.length} 条输入框诊断信息到剪贴板，粘贴发给我即可精准修复。`);
      }, 500)
    };
    broadcastToChildFrames({ type: 'STITCH_I18N_DIAG_REQ', diagId });
  }

  function copyIframeOrigins() {
    const info = Array.from(document.querySelectorAll('iframe')).map((f, idx) => `#${idx + 1} src=${f.getAttribute('src') || '(无 src / srcdoc)'} | sandbox=${f.getAttribute('sandbox') || '无'}`);
    const out = info.length ? info.join('\n') : '当前页未检测到 iframe';
    copyTextToClipboard(out);
    showToast(info.length ? `已复制 ${info.length} 个 iframe 信息：\n${out}` : out);
  }

  // 4. 激活与跨框架握手
  function startDomWork() {
    if (domWorkStarted) return;
    domWorkStarted = true;
    const runSweep = () => {
      try {
        syncPlaceholderStyle();
        const titleEl = document.querySelector('title');
        if (titleEl && !observedRoots.has(titleEl)) {
          observedRoots.add(titleEl);
          new MutationObserver(translateTitle).observe(titleEl, { childList: true, characterData: true, subtree: true });
        }
        if (document.documentElement) observeRoot(document.documentElement);
        if (document.body) { observeRoot(document.body); document.querySelectorAll('iframe').forEach(handleIframeElement); }
        ensureFloatingPanel();
        if (isEnabled) {
          translateTitle();
          if (document.body) { translateNode(document.body); sweepInputs(document.body); }
        }
      } catch (err) { console.error('[Stitch 汉化] DOM 扫描异常:', err); }
    };
    runSweep();

    document.addEventListener('click', () => {
      if (!isEnabled) return;
      setTimeout(() => { if (isEnabled && document.body) { translateNode(document.body); sweepInputs(document.body); } }, 250);
      setTimeout(() => { if (isEnabled && document.body) sweepInputs(document.body); }, 700);
    }, true);

    let count = 0;
    const timer = setInterval(() => {
      runSweep();
      broadcastToChildFrames({ type: 'STITCH_I18N_ACTIVATE', enabled: isEnabled });
      if (++count >= 15) {
        clearInterval(timer);
        setInterval(() => {
          if (isStitchTop && !panelDismissed && !document.getElementById('stitch-i18n-panel')) ensureFloatingPanel();
          if (isEnabled && document.body) sweepInputs(document.body);
        }, 1500);
      }
    }, 800);
  }

  function activate(initialEnabled) {
    if (typeof initialEnabled === 'boolean') isEnabled = initialEnabled;
    if (activated) { applyLanguageState(); return; }
    activated = true;
    console.log(`[Stitch 汉化 v${VERSION}] 已激活`, { top: isStitchTop, enabled: isEnabled, href: location.href });

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startDomWork, { once: true });
      setTimeout(startDomWork, 800);
    } else {
      startDomWork();
    }

    window.addEventListener('keydown', (e) => {
      if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey) return;
      if (e.code === 'KeyE') { e.preventDefault(); startCoordinatedScan(); }
      else if (e.code === 'KeyL') { e.preventDefault(); toggleLanguage(); }
    });

    if (isStitchTop && typeof GM_registerMenuCommand === 'function') {
      try {
        GM_registerMenuCommand('🌐 切换语言：中文 / 原版英文 (Alt+Shift+L)', toggleLanguage);
        GM_registerMenuCommand('📋 扫描并复制未汉化英文 (Alt+Shift+E)', startCoordinatedScan);
        GM_registerMenuCommand('🔬 诊断当前页输入框结构', startInputDiagnostic);
        GM_registerMenuCommand('🔍 复制当前页 iframe 诊断信息', copyIframeOrigins);
        GM_registerMenuCommand('👁️ 显示右下角悬浮工具条', () => { panelDismissed = false; ensureFloatingPanel(); });
      } catch (_) {}
    }
  }

  function onMessage(event) {
    const data = event.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'STITCH_I18N_PING' && isStitchTop) {
      try { if (event.source) event.source.postMessage({ type: 'STITCH_I18N_ACTIVATE', enabled: isEnabled }, '*'); } catch (_) {}
      return;
    }
    if (data.type === 'STITCH_I18N_ACTIVATE' && !isStitchTop) {
      activate(typeof data.enabled === 'boolean' ? data.enabled : undefined);
      broadcastToChildFrames({ type: 'STITCH_I18N_ACTIVATE', enabled: isEnabled });
      return;
    }
    if (data.type === 'STITCH_I18N_SET_ENABLED' && !isStitchTop) {
      isEnabled = Boolean(data.enabled);
      if (!activated) activate(isEnabled); else applyLanguageState();
      return;
    }
    if (!activated) return;
    if (data.type === 'STITCH_I18N_TOGGLE_LANG' && isStitchTop) { toggleLanguage(); return; }
    if (data.type === 'STITCH_I18N_TRIGGER_SCAN' && isStitchTop) { startCoordinatedScan(); return; }
    if (data.type === 'STITCH_I18N_SCAN_REQ' && !isStitchTop) {
      const local = scanLocalFrame();
      try { window.top.postMessage({ type: 'STITCH_I18N_SCAN_RES', scanId: data.scanId, items: local.items }, '*'); } catch (_) {}
      broadcastToChildFrames(data);
      return;
    }
    if (data.type === 'STITCH_I18N_SCAN_RES' && isStitchTop && activeScan && data.scanId === activeScan.scanId) {
      activeScan.respondedFrames += 1;
      if (Array.isArray(data.items)) for (const item of data.items) activeScan.itemsMap.set(normalizeKey(item), item);
      return;
    }
    if (data.type === 'STITCH_I18N_DIAG_REQ' && !isStitchTop) {
      const lines = inspectLocalInputs();
      try { window.top.postMessage({ type: 'STITCH_I18N_DIAG_RES', diagId: data.diagId, lines }, '*'); } catch (_) {}
      broadcastToChildFrames(data);
      return;
    }
    if (data.type === 'STITCH_I18N_DIAG_RES' && isStitchTop && activeDiag && data.diagId === activeDiag.diagId) {
      if (Array.isArray(data.lines)) activeDiag.lines.push(...data.lines);
    }
  }

  window.addEventListener('message', onMessage);

  if (isStitchTop || isDirectStitchIframe) {
    activate(isEnabled);
  } else {
    const sendPing = () => {
      if (activated) return;
      try {
        window.top.postMessage({ type: 'STITCH_I18N_PING' }, '*');
        if (window.parent !== window.top) window.parent.postMessage({ type: 'STITCH_I18N_PING' }, '*');
      } catch (_) {}
    };
    sendPing();
    setTimeout(sendPing, 300);
    setTimeout(sendPing, 1000);
    setTimeout(sendPing, 2500);
    setTimeout(() => { if (!activated) window.removeEventListener('message', onMessage); }, 10000);
  }
})();
