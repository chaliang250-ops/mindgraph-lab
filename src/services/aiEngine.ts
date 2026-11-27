import type { AiConfig, CourseGraph, GraphEdge, GraphNode, LabReportDraft } from '../types';

async function callOpenAiCompatible(
  aiConfig: AiConfig,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs = 22000,
): Promise<string> {
  const base = aiConfig.baseUrl.trim().replace(/\/+$/, '');
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiConfig.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: aiConfig.model.trim() || 'deepseek-chat',
        temperature: 0.3,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}: ${errText.slice(0, 160)}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('接口未返回有效文本内容');
    }
    return content;
  } finally {
    window.clearTimeout(timer);
  }
}

function extractJsonBlock(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const firstBrace = raw.indexOf('{');
  const lastBrace = raw.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return raw.slice(firstBrace, lastBrace + 1);
  }
  return raw.trim();
}

export async function testAiConnection(
  aiConfig: AiConfig,
): Promise<{ ok: boolean; message: string }> {
  if (!aiConfig.baseUrl.trim() || !aiConfig.apiKey.trim()) {
    return { ok: false, message: '请先填写 API Base URL 与 API Key' };
  }
  try {
    const reply = await callOpenAiCompatible(
      aiConfig,
      '你是连接检测助手。',
      '请仅回复 OK',
      12000,
    );
    return { ok: true, message: `连接成功，模型响应：${reply.slice(0, 40)}` };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '未知网络或 CORS 错误';
    return { ok: false, message: `连接失败：${msg}` };
  }
}

function buildLocalGraphFromNotes(courseName: string, rawNotes: string): CourseGraph {
  const lines = rawNotes
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  interface RawTopic {
    label: string;
    chapter: string;
    details: string[];
    levelHint: number;
  }

  const topics: RawTopic[] = [];
  let currentChapter = '核心模块';

  for (const line of lines) {
    // 识别 Markdown 标题
    const hMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      const depth = hMatch[1].length;
      const title = hMatch[2].replace(/[*`]/g, '').trim();
      if (depth === 1) {
        currentChapter = title;
        if (topics.length === 0) {
          topics.push({ label: title.slice(0, 18), chapter: currentChapter, details: [], levelHint: 0 });
        }
      } else {
        topics.push({
          label: title.slice(0, 18),
          chapter: currentChapter,
          details: [],
          levelHint: Math.min(depth - 1, 3),
        });
      }
      continue;
    }

    // 识别箭头链路 "A -> B -> C" 或 "A → B → C"
    if (/(?:->|→|=>)/.test(line) && line.length < 120) {
      const parts = line
        .replace(/^[-*•\d.)、\s]+/, '')
        .split(/\s*(?:->|→|=>)\s*/)
        .map((p) => p.trim())
        .filter((p) => p.length >= 2);
      if (parts.length >= 2) {
        parts.forEach((p, idx) => {
          if (!topics.some((t) => t.label === p.slice(0, 18))) {
            topics.push({
              label: p.slice(0, 18),
              chapter: currentChapter,
              details: [`出自依赖链：${line}`],
              levelHint: Math.min(idx, 4),
            });
          }
        });
        continue;
      }
    }

    // 识别编号或无序列表项
    const listMatch = line.match(/^(?:[-*•]|\d+[.、)])\s+(.+)$/);
    if (listMatch) {
      const body = listMatch[1].replace(/[*`]/g, '').trim();
      const splitColon = body.split(/[:：]/);
      const concept = splitColon[0].trim();
      if (concept.length >= 2 && concept.length <= 22 && topics.length < 12) {
        topics.push({
          label: concept,
          chapter: currentChapter,
          details: splitColon[1] ? [splitColon[1].trim()] : [body],
          levelHint: Math.min(Math.floor(topics.length / 2), 4),
        });
      } else if (topics.length > 0) {
        topics[topics.length - 1].details.push(body);
      }
      continue;
    }

    if (topics.length > 0) {
      topics[topics.length - 1].details.push(line);
    }
  }

  // 若未解析出结构化标题/列表，按中文标点切分关键概念
  if (topics.length < 3) {
    const chunks = rawNotes
      .split(/[，。；、\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2 && s.length <= 20)
      .slice(0, 8);
    chunks.forEach((chunk, idx) => {
      if (!topics.some((t) => t.label === chunk)) {
        topics.push({
          label: chunk,
          chapter: `阶段 ${Math.floor(idx / 2) + 1}`,
          details: [`围绕「${chunk}」整理课堂定义、典型应用与实验验证要点。`],
          levelHint: Math.min(Math.floor(idx / 2), 4),
        });
      }
    });
  }

  // 保底至少生成 4 个节点
  if (topics.length === 0) {
    ['基础概念', '核心原理', '代码实现', '典型易错点'].forEach((name, idx) => {
      topics.push({
        label: `${courseName.slice(0, 6)}·${name}`,
        chapter: `第${idx + 1}部分`,
        details: [rawNotes.slice(0, 80) || '请补充课堂笔记细节'],
        levelHint: idx,
      });
    });
  }

  const finalTopics = topics.slice(0, 12);
  const courseId = `custom-${Date.now()}`;
  const nodes: GraphNode[] = finalTopics.map((t, idx) => {
    const summaryText =
      t.details[0] || `掌握「${t.label}」在《${courseName}》中的核心机理、复杂度边界与实验实现方法。`;
    const keyPoints =
      t.details.length > 0
        ? t.details.slice(0, 3)
        : [`理解${t.label}的基本定义与前置条件`, `结合实验代码验证${t.label}运行表现`];
    return {
      id: `${courseId}-n${idx}`,
      label: t.label,
      chapter: t.chapter,
      level: Math.min(4, Math.max(0, t.levelHint)),
      summary: summaryText,
      keyPoints,
      commonPitfalls: [
        `注意「${t.label}」在边界输入或空值场景下的异常判断`,
        '建议结合实验报错记录绑定具体 Debug 案例',
      ],
      mastery: idx % 4 === 2 ? 'weak' : idx % 3 === 1 ? 'review' : 'mastered',
    };
  });

  // 按层级与顺序生成有向依赖边
  const edges: GraphEdge[] = [];
  for (let i = 1; i < nodes.length; i++) {
    const curr = nodes[i];
    const prevCandidates = nodes.slice(0, i).filter((n) => n.level < curr.level);
    const parent =
      prevCandidates.length > 0 ? prevCandidates[prevCandidates.length - 1] : nodes[i - 1];
    edges.push({
      id: `${courseId}-e${i}`,
      source: parent.id,
      target: curr.id,
      relation: parent.level < curr.level ? '前置依赖' : '同层演进',
    });
  }

  return {
    id: courseId,
    name: courseName.trim(),
    code: 'CUSTOM',
    description: `由本地智能引擎从笔记自动抽取构建（共 ${nodes.length} 个核心知识点，${edges.length} 条关联路径）。`,
    nodes,
    edges,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export async function generateGraphFromNotes(
  courseName: string,
  rawNotes: string,
  aiConfig: AiConfig,
): Promise<{ course: CourseGraph; usedRemote: boolean; notice?: string }> {
  if (aiConfig.enabled && aiConfig.apiKey.trim()) {
    try {
      const sys = `你是高校计算机专业知识图谱构建引擎。请从用户笔记中抽取 6~10 个核心知识节点及前后置依赖关系，严格返回纯 JSON（不要输出解释性文字），格式为：
{
  "description": "一句话课程简介",
  "nodes": [
    {
      "id": "n1",
      "label": "节点简称(不超过14字)",
      "chapter": "所属章节",
      "level": 0,
      "summary": "一句话核心定义",
      "keyPoints": ["要点1", "要点2"],
      "commonPitfalls": ["易错点1"],
      "mastery": "review"
    }
  ],
  "edges": [
    { "id": "e1", "source": "n1", "target": "n2", "relation": "前置依赖" }
  ]
}
注意 level 取值 0~4，由基础到进阶递增。`;

      const raw = await callOpenAiCompatible(
        aiConfig,
        sys,
        `课程名称：${courseName}\n\n笔记内容：\n${rawNotes.slice(0, 4500)}`,
      );
      const parsed = JSON.parse(extractJsonBlock(raw)) as {
        description?: string;
        nodes?: Array<Partial<GraphNode>>;
        edges?: Array<Partial<GraphEdge>>;
      };

      if (Array.isArray(parsed.nodes) && parsed.nodes.length >= 3) {
        const cid = `ai-${Date.now()}`;
        const idMap = new Map<string, string>();
        const nodes: GraphNode[] = parsed.nodes.slice(0, 12).map((n, idx) => {
          const origId = String(n.id || `n${idx}`);
          const newId = `${cid}-${origId}`;
          idMap.set(origId, newId);
          return {
            id: newId,
            label: String(n.label || `知识点 ${idx + 1}`).slice(0, 18),
            chapter: String(n.chapter || '核心章节'),
            level: Math.min(4, Math.max(0, Number(n.level ?? Math.floor(idx / 2)))),
            summary: String(n.summary || '核心概念解析'),
            keyPoints: Array.isArray(n.keyPoints) && n.keyPoints.length > 0 ? n.keyPoints.map(String) : ['掌握核心定义与复杂度分析'],
            commonPitfalls: Array.isArray(n.commonPitfalls) && n.commonPitfalls.length > 0 ? n.commonPitfalls.map(String) : ['注意边界条件检验'],
            mastery: n.mastery === 'mastered' || n.mastery === 'weak' ? n.mastery : 'review',
          };
        });

        const edges: GraphEdge[] = (parsed.edges || [])
          .map((e, idx) => {
            const s = idMap.get(String(e.source || ''));
            const t = idMap.get(String(e.target || ''));
            if (!s || !t || s === t) return null;
            return {
              id: `${cid}-e${idx}`,
              source: s,
              target: t,
              relation: String(e.relation || '前置依赖'),
            };
          })
          .filter((e): e is GraphEdge => e !== null);

        return {
          course: {
            id: cid,
            name: courseName.trim(),
            code: 'AI-GEN',
            description: parsed.description || `由 ${aiConfig.model} 抽取生成的知识图谱。`,
            nodes,
            edges,
            updatedAt: new Date().toISOString().slice(0, 10),
          },
          usedRemote: true,
        };
      }
    } catch (err) {
      const localCourse = buildLocalGraphFromNotes(courseName, rawNotes);
      const reason = err instanceof Error ? err.message : '远程接口异常';
      return {
        course: localCourse,
        usedRemote: false,
        notice: `自定义 API 调用失败（${reason}），已自动降级为本地规则引擎生成图谱。`,
      };
    }
  }

  return {
    course: buildLocalGraphFromNotes(courseName, rawNotes),
    usedRemote: false,
  };
}

function buildLocalLabReport(input: {
  courseName: string;
  title: string;
  objective: string;
  code: string;
  language: string;
  terminalOutput: string;
  hasScreenshot: boolean;
}): {
  principleSection: string;
  codeWalkthrough: string;
  bugAnalysis: string;
  conclusion: string;
} {
  const code = input.code;
  const lines = code.split(/\r?\n/);
  const lineCount = lines.length;

  // 静态特征抽取
  const funcs: string[] = [];
  for (const line of lines) {
    const cFunc = line.match(/^(?:[\w*]+\s+)+([A-Za-z_]\w*)\s*\([^;]*\)\s*\{?\s*$/);
    const pyFunc = line.match(/^\s*def\s+([A-Za-z_]\w*)\s*\(/);
    const jsFunc = line.match(/^\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_]\w*)\s*\(/);
    const matched = pyFunc?.[1] || jsFunc?.[1] || cFunc?.[1];
    if (matched && !['if', 'for', 'while', 'switch', 'return'].includes(matched)) {
      funcs.push(matched);
    }
  }

  const hasPointer = /->|\*\s*\w+|malloc|free|NULL|nullptr/.test(code);
  const hasLoop = /\b(for|while)\b/.test(code);
  const hasRecursion = funcs.some((fn) => {
    const reg = new RegExp(`\\b${fn}\\s*\\(`, 'g');
    return (code.match(reg) || []).length >= 2;
  });
  const hasConcurrency = /sem_wait|pthread|mutex|Lock|async\s+def|await/.test(code);
  const hasSocket = /socket|bind|listen|accept|recv|send/.test(code);

  const features: string[] = [];
  if (hasPointer) features.push('指针操作与动态内存管理（需严防空指针解引用与内存泄漏）');
  if (hasRecursion) features.push('函数自调用递归结构（依赖调用栈回溯与 Base Case 终止条件）');
  if (hasLoop) features.push('迭代循环遍历与状态变量递推');
  if (hasConcurrency) features.push('并发互斥与信号量同步原语控制');
  if (hasSocket) features.push('网络套接字通信与字节流缓冲处理');
  if (features.length === 0) features.push(`${input.language} 模块化函数封装与顺序/分支控制`);

  const hasErrorInOutput = /error|exception|fault|fail|traceback|warning/i.test(input.terminalOutput);

  const principleSection = [
    `本实验隶属于《${input.courseName}》课程核心实践，实验主题为「${input.title}」。`,
    input.objective
      ? `围绕“${input.objective}”这一目标，实验核心在于通过 ${input.language} 语言实现数据结构/系统机制的底层状态流转与边界约束验证。`
      : `实验主要验证相关核心算法与底层数据结构在实际内存/运行环境中的正确性与时间空间开销。`,
    `结合提交代码（共 ${lineCount} 行）识别，本实验关键机制包括：${features.join('；')}。`,
  ].join('\n\n');

  const funcText =
    funcs.length > 0
      ? `识别到核心函数/模块：${funcs.slice(0, 6).map((f) => `\`${f}()\``).join('、')}。`
      : `代码采用紧凑主流程结构编写，逻辑集中在核心控制块内。`;

  const codeWalkthrough = [
    `1. 结构拆解：${funcText}`,
    `2. 关键逻辑路径：${
      hasPointer
        ? '通过显式指针变量追踪当前节点与前驱/后继引用，在修改指针指向前先行保存上下文，避免链式结构断裂或形成悬空指针。'
        : hasConcurrency
        ? '围绕临界区资源设置同步等待与唤醒顺序，保证多线程并发访问时数据状态的一致性。'
        : hasSocket
        ? '遵循套接字创建、地址绑定与收发循环流程，并对字节流边界与异常断开进行校验。'
        : '围绕核心输入数据进行初始化、条件分支判定与迭代状态更新，最终输出结构化结果。'
    }`,
    `3. 运行验证凭证：${
      input.hasScreenshot ? '已附带实操终端运行截图' : '已提供终端运行输出记录'
    }${input.terminalOutput ? `，实测关键输出为：「${input.terminalOutput.split(/\r?\n/)[0].slice(0, 75)}」` : ''}。`,
  ].join('\n');

  const bugAnalysis = hasErrorInOutput
    ? `检测到终端日志存在异常/告警信号，建议按以下顺序排查并沉淀至错题代码库：\n1. 核对报错位置对应的空值/越界/资源未释放检查；\n2. 在关键分支前后打印状态变量验证不变量是否成立；\n3. 修复后重新截图保存对比记录。`
    : `本次运行输出正常（未发现明显崩溃日志）。针对同类 ${input.language} 实验高频踩坑点，建议自查以下三项：\n1. 空输入、单元素及极值边界用例是否均已覆盖；\n2. ${hasPointer ? '所有 malloc 申请的堆内存是否在退出前成对 free 释放；' : '循环终止条件与索引边界是否存在差一错误（Off-by-one）；'}\n3. 若调试过程中曾出现报错，建议点击下方“沉淀至错题库”记录修复前后代码对比。`;

  const conclusion = [
    `【框架引导 · 请结合你自己的真实测试数据补充收尾】`,
    `• 功能达成情况：经实机编译与测试运行，代码已实现「${input.title}」预设目标，主要测试用例输出结果与理论预期一致。`,
    `• 个人收获与待改进点：[请在此用 1~2 句话补充你在本次调试中亲自解决的印象最深的一个 Bug 或性能思考，坚持独立思考、拒绝千篇一律]。`,
  ].join('\n');

  return { principleSection, codeWalkthrough, bugAnalysis, conclusion };
}

export async function generateLabReport(
  input: {
    courseName: string;
    title: string;
    objective: string;
    code: string;
    language: string;
    terminalOutput: string;
    hasScreenshot: boolean;
  },
  aiConfig: AiConfig,
): Promise<{
  principleSection: string;
  codeWalkthrough: string;
  bugAnalysis: string;
  conclusion: string;
  usedRemote: boolean;
  notice?: string;
}> {
  if (aiConfig.enabled && aiConfig.apiKey.trim()) {
    try {
      const sys = `你是《CL-智图笔记 MindGraph Lab》的实验报告结构化梳理助手。
严格遵守学术诚信原则：绝不编造虚假实验数据，必须严格基于学生提供的实操代码和终端运行结果进行原理梳理、逻辑拆解与报错诊断；结论部分仅给出结构框架并留出学生个人复盘引导。
请返回纯 JSON 对象，字段如下：
{
  "principleSection": "实验原理梳理（120-200字）",
  "codeWalkthrough": "核心代码逻辑拆解（条理清晰，含关键函数说明）",
  "bugAnalysis": "报错诊断或高频踩坑自查复盘",
  "conclusion": "实验结论框架与个人思考引导"
}`;

      const userPrompt = `课程：${input.courseName}
实验题目：${input.title}
实验目的：${input.objective || '未填写'}
语言：${input.language}
实操代码：
\`\`\`${input.language}
${input.code.slice(0, 4500)}
\`\`\`
运行结果日志：
${input.terminalOutput || (input.hasScreenshot ? '用户已上传运行结果截图' : '无')}`;

      const raw = await callOpenAiCompatible(aiConfig, sys, userPrompt);
      const parsed = JSON.parse(extractJsonBlock(raw)) as Partial<{
        principleSection: string;
        codeWalkthrough: string;
        bugAnalysis: string;
        conclusion: string;
      }>;
      if (parsed.principleSection && parsed.codeWalkthrough) {
        return {
          principleSection: String(parsed.principleSection),
          codeWalkthrough: String(parsed.codeWalkthrough),
          bugAnalysis: String(parsed.bugAnalysis || '建议复核边界用例并记录调试过程。'),
          conclusion: String(parsed.conclusion || '请结合本次运行结果补充个人实验总结。'),
          usedRemote: true,
        };
      }
    } catch (err) {
      const local = buildLocalLabReport(input);
      const reason = err instanceof Error ? err.message : '远程接口异常';
      return {
        ...local,
        usedRemote: false,
        notice: `自定义 API 调用失败（${reason}），已切换本地智能引擎完成结构化梳理。`,
      };
    }
  }

  return {
    ...buildLocalLabReport(input),
    usedRemote: false,
  };
}

export function exportReportToMarkdown(report: LabReportDraft, courseName: string): string {
  return `# ${report.title}

- **所属课程**：${courseName}
- **编程语言**：${report.language}
- **生成时间**：${report.createdAt}
- **实验目的**：${report.objective || '巩固专业核心概念与代码工程实践能力'}

---

## 一、实验原理梳理

${report.principleSection}

## 二、核心代码与逻辑拆解

\`\`\`${report.language.toLowerCase()}
${report.code}
\`\`\`

### 逻辑分析
${report.codeWalkthrough}

## 三、运行结果验证

${report.terminalOutput ? `\`\`\`text\n${report.terminalOutput}\n\`\`\`` : '（已附带实机运行截图）'}

## 四、调试复盘与踩坑自查

${report.bugAnalysis}

## 五、实验总结与思考

${report.conclusion}
`;
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType = 'text/markdown;charset=utf-8',
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function exportReportToWordDoc(report: LabReportDraft, courseName: string): void {
  const screenshotHtml = report.screenshotDataUrl
    ? `<p><strong>运行结果截图凭证：</strong></p><p><img src="${report.screenshotDataUrl}" style="max-width:100%;border:1px solid #cbd5e1;border-radius:6px;" /></p>`
    : '';
  const terminalHtml = report.terminalOutput
    ? `<pre style="background:#0f172a;color:#e2e8f0;padding:12px;border-radius:6px;font-family:Consolas,monospace;font-size:10pt;white-space:pre-wrap;">${escapeHtml(report.terminalOutput)}</pre>`
    : '';

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(report.title)}</title>
<style>
  @page { size: A4; margin: 2.5cm 2.2cm; }
  body { font-family: "SimSun", "宋体", serif; font-size: 11pt; line-height: 1.65; color: #0f172a; }
  h1 { font-family: "SimHei", "黑体", sans-serif; font-size: 18pt; text-align: center; color: #1e3a8a; margin-bottom: 6pt; }
  .meta { text-align: center; color: #475569; font-size: 10pt; margin-bottom: 16pt; border-bottom: 1px solid #cbd5e1; padding-bottom: 8pt; }
  h2 { font-family: "SimHei", "黑体", sans-serif; font-size: 13pt; color: #1e40af; margin-top: 14pt; margin-bottom: 6pt; }
  p { margin: 4pt 0; white-space: pre-wrap; }
  pre.code { background: #f1f5f9; border: 1px solid #cbd5e1; padding: 10pt; font-family: Consolas, monospace; font-size: 9.5pt; line-height: 1.45; white-space: pre-wrap; }
</style>
</head>
<body>
  <h1>${escapeHtml(report.title)}</h1>
  <div class="meta">所属课程：${escapeHtml(courseName)} &nbsp;|&nbsp; 编程语言：${escapeHtml(report.language)} &nbsp;|&nbsp; 整理时间：${escapeHtml(report.createdAt)}</div>
  <h2>一、实验目的</h2>
  <p>${escapeHtml(report.objective || '完成课程规定实验内容，验证核心算法与工程实现逻辑。')}</p>
  <h2>二、实验原理梳理</h2>
  <p>${escapeHtml(report.principleSection)}</p>
  <h2>三、核心实现代码与逻辑拆解</h2>
  <pre class="code">${escapeHtml(report.code)}</pre>
  <p>${escapeHtml(report.codeWalkthrough)}</p>
  <h2>四、实机运行结果验证</h2>
  ${screenshotHtml}
  ${terminalHtml}
  <h2>五、调试复盘与踩坑自查</h2>
  <p>${escapeHtml(report.bugAnalysis)}</p>
  <h2>六、实验结论与个人思考</h2>
  <p>${escapeHtml(report.conclusion)}</p>
</body>
</html>`;

  const safeTitle = report.title.replace(/[\\/:*?"<>|]/g, '_');
  downloadTextFile(`${safeTitle}.doc`, html, 'application/msword;charset=utf-8');
}
