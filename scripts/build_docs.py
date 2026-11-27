# -*- coding: utf-8 -*-
"""
生成两份高质量 Word 文档：
1. docs/智图笔记_项目设计说明文档.docx
2. docs/智图笔记_展示视频演讲稿.docx
并精确统计展示视频演讲稿的纯口播字数与预计演示时长。
"""
import os
import re
import docx
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS_DIR = os.path.join(BASE_DIR, "docs")
os.makedirs(DOCS_DIR, exist_ok=True)

NAVY = RGBColor(15, 23, 42)
BLUE = RGBColor(30, 64, 175)
TEAL = RGBColor(13, 148, 136)
SLATE = RGBColor(51, 65, 85)
MUTED = RGBColor(100, 116, 139)
WHITE = RGBColor(255, 255, 255)


def set_run_font(run, font_name="微软雅黑", size_pt=10.5, bold=False, color=NAVY):
    run.font.name = font_name
    rPr = run._element.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    rFonts.set(qn("w:eastAsia"), font_name)
    rFonts.set(qn("w:ascii"), font_name)
    rFonts.set(qn("w:hAnsi"), font_name)
    run.font.size = Pt(size_pt)
    run.font.bold = bold
    if color:
        run.font.color.rgb = color


def set_cell_shading(cell, hex_color):
    shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    cell._tc.get_or_add_tcPr().append(shading)


def set_cell_margins(cell, top=80, bottom=80, left=120, right=120):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement("w:tcMar")
    for m, val in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        node = OxmlElement(f"w:{m}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)


def set_table_borders(table, color="CBD5E1", sz="6"):
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'</w:tblBorders>'
    )
    tblPr.append(borders)


def set_row_cant_split(row):
    trPr = row._tr.get_or_add_trPr()
    trPr.append(OxmlElement("w:cantSplit"))


def setup_a4_margins(doc):
    for sec in doc.sections:
        sec.page_width = Cm(21.0)
        sec.page_height = Cm(29.7)
        sec.top_margin = Cm(2.2)
        sec.bottom_margin = Cm(2.2)
        sec.left_margin = Cm(2.4)
        sec.right_margin = Cm(2.4)


def add_p(doc, text="", space_before=0, space_after=4, line_spacing=1.35,
          align=WD_ALIGN_PARAGRAPH.LEFT, font="宋体", size=10.5, bold=False,
          color=NAVY, first_line_indent=0, keep_with_next=False):
    p = doc.add_paragraph()
    p.alignment = align
    pf = p.paragraph_format
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.line_spacing = line_spacing
    if keep_with_next or (bold and size >= 10.8):
        pf.keep_with_next = True
    if first_line_indent:
        pf.first_line_indent = Pt(first_line_indent)
    if text:
        r = p.add_run(text)
        set_run_font(r, font, size, bold, color)
    return p


def add_callout_box(doc, title, body, bg_hex="EFF6FF", border_hex="2563EB", title_color=BLUE):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_row_cant_split(tbl.rows[0])
    cell = tbl.cell(0, 0)
    cell.width = Cm(16.2)
    set_cell_shading(cell, bg_hex)
    set_cell_margins(cell, top=100, bottom=100, left=160, right=140)
    tcPr = cell._tc.get_or_add_tcPr()
    borders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
        f'<w:left w:val="single" w:sz="24" w:space="0" w:color="{border_hex}"/>'
        f'<w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
        f'<w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>'
        f'</w:tcBorders>'
    )
    tcPr.append(borders)
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.line_spacing = 1.25
    r1 = p.add_run(title + "\n")
    set_run_font(r1, "微软雅黑", 10.0, True, title_color)
    r2 = p.add_run(body)
    set_run_font(r2, "宋体", 9.8, False, SLATE)


def add_styled_table(doc, headers, rows, col_widths_cm):
    tbl = doc.add_table(rows=len(rows) + 1, cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl, "94A3B8", "6")

    for row in tbl.rows:
        set_row_cant_split(row)

    for ci, htxt in enumerate(headers):
        c = tbl.cell(0, ci)
        c.width = Cm(col_widths_cm[ci])
        set_cell_shading(c, "1E3A8A")
        set_cell_margins(c, top=75, bottom=75, left=90, right=90)
        p = c.paragraphs[0]
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(htxt)
        set_run_font(r, "微软雅黑", 9.2, True, WHITE)

    for ri, row_vals in enumerate(rows, start=1):
        bg = "F8FAFC" if ri % 2 == 0 else "FFFFFF"
        for ci, val in enumerate(row_vals):
            c = tbl.cell(ri, ci)
            c.width = Cm(col_widths_cm[ci])
            set_cell_shading(c, bg)
            set_cell_margins(c, top=65, bottom=65, left=90, right=90)
            c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = c.paragraphs[0]
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.2
            r = p.add_run(val)
            set_run_font(r, "微软雅黑" if ci == 0 else "宋体", 9.0, ci == 0, NAVY)
    return tbl


def build_design_doc():
    doc = docx.Document()
    setup_a4_margins(doc)

    # 顶部标题 Banner
    banner = doc.add_table(rows=1, cols=1)
    banner.alignment = WD_TABLE_ALIGNMENT.CENTER
    c = banner.cell(0, 0)
    c.width = Cm(16.2)
    set_cell_shading(c, "0F172A")
    set_cell_margins(c, top=160, bottom=160, left=200, right=200)
    p = c.paragraphs[0]
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(4)
    r_tag = p.add_run("PROJECT DESIGN SPECIFICATION  |  开源项目设计说明书\n")
    set_run_font(r_tag, "微软雅黑", 9.0, True, RGBColor(94, 234, 212))
    r_title = p.add_run("《CL-智图笔记 MindGraph Lab》项目设计说明文档\n")
    set_run_font(r_title, "微软雅黑", 16.5, True, WHITE)
    r_sub = p.add_run("面向理工科大学生的 AI 知识图谱与实验报告辅助工作台")
    set_run_font(r_sub, "微软雅黑", 10.5, False, RGBColor(203, 213, 225))

    # 元信息表
    add_p(doc, "", space_after=4)
    add_styled_table(
        doc,
        ["项目属性", "详细信息"],
        [
            ["项目名称", "CL-智图笔记（MindGraph Lab）"],
            ["在线体验网页", "https://chaliang250-ops.github.io/mindgraph-lab/"],
            ["GitHub 开源仓库", "https://github.com/chaliang250-ops/mindgraph-lab （MIT 开源协议）"],
            ["技术栈选型", "React 19 + TypeScript 5.8 + Vite 6 + Tailwind CSS v4 + LocalStorage"],
            ["作者 / 班级信息", "（请按需自行填写：专业 / 班级 / 学号 / 姓名）"],
        ],
        [4.2, 12.0],
    )

    # 一、项目背景与现实生活痛点分析
    add_p(doc, "一、项目背景与现实生活中的真实痛点", space_before=12, space_after=4,
          font="黑体", size=13, bold=True, color=BLUE)
    add_p(
        doc,
        "作为一名 24 级计算机科学与技术专业的在校生，我在日常专业课学习与每周实验课实践中，切身感受到身边的同学普遍面临以下五个高频且真实的学习痛点，这也是本项目的直接出发点：",
        space_after=4, font="宋体", size=10.5, first_line_indent=21,
    )

    pain_points = [
        ("1. 知识高度碎片化，“收藏即学会”的伪学习困境：",
         "大学理工科课程（如《数据结构与算法》《操作系统》《计算机网络》）概念前置依赖极强。然而现实中，课堂 PPT、手写笔记、代码片段与报错截图分散在微信收藏、网盘和本地文件夹中，缺乏结构化的拓扑联系，导致考前复习只能孤立地死记硬背，一遇到综合题就无从下手。"),
        ("2. 实验报告机械整理耗时严重，挤占核心编程思考：",
         "在计算机专业每周的实验课上，真正思考算法逻辑和把代码调试跑通往往只需 30 分钟，但后续整理实验原理、对齐终端截图、调整 Word 格式与编写复盘却常耗费 1.5 至 2 小时。大量宝贵精力被“排版搬运”这种低价值机械劳动吞噬。"),
        ("3. 通用大模型脱离本校课纲，且存在学术代写越界风险：",
         "许多同学遇到不会写的实验报告会直接向通用聊天 AI 提问，一方面通用模型经常出现“学术幻觉”或脱离具体实验源码上下文，另一方面“一键生成整篇报告”极易演变为作业抄袭与学术不端，既不利于知识掌握，也无法通过高校课程的原创性要求。"),
        ("4. Debug 排错经验无法沉淀，同一个坑反复踩：",
         "无论是 C 语言单链表尾指针未置 NULL 引发的 Segmentation Fault，还是操作系统信号量 PV 顺序写反导致的死锁，每次解决完 Bug 后若没有及时关联到对应课程知识点进行对比复盘，几周后或换一门实验课仍会重复犯错。"),
        ("5. 考前突击违背遗忘规律，缺乏科学复习节奏：",
         "传统复习方式习惯在考试周前两天通宵刷题，平时学过的知识点在 1~3 天内已经快速衰减遗忘，既不知道哪些概念快忘光了，也没有工具能直观提醒今天最优先应该巩固哪几个薄弱节点。"),
    ]
    for title, desc in pain_points:
        p = add_p(doc, "", space_before=1, space_after=3, line_spacing=1.32, first_line_indent=21)
        r1 = p.add_run(title)
        set_run_font(r1, "微软雅黑", 10.2, True, NAVY)
        r2 = p.add_run(desc)
        set_run_font(r2, "宋体", 10.2, False, SLATE)

    # 二、整体定位与系统架构设计
    add_p(doc, "二、产品定位与技术架构设计", space_before=10, space_after=4,
          font="黑体", size=13, bold=True, color=BLUE)
    add_callout_box(
        doc,
        "核心设计哲学：不替代思考，只消灭机械整理内耗",
        "CL-智图笔记拒绝成为“代写作业生成器”，而是通过「知识图谱可视化 + 学术合规实验工作台 + 错题联动沉淀 + 艾宾浩斯记忆打卡」四位一体的闭环设计，帮助学生把精力集中在理解原理、编写代码与复盘错题本身。",
    )
    add_p(
        doc,
        "在技术架构上，本项目采用纯前端静态 Web 应用架构（React 19 + TypeScript 5.8 + Vite 6 + Tailwind CSS v4），刻意不依赖重型后端服务器，原因在于：① 零运维成本部署至 GitHub Pages，任何同学打开公网链接即可使用；② 隐私与安全可控，所有学习笔记、错题记录与选填的 API Key 均仅保存在本地浏览器的 localStorage 中；③ 构建产物通过 vite.config.ts 的 base: './' 相对路径适配，同时打包生成了零依赖的 Windows 本地一键启动包（内置 PowerShell 静态服务与离线单文件 HTML），在无网络环境下也能直接运行。",
        space_before=5, space_after=4, font="宋体", size=10.5, first_line_indent=21,
    )

    # 三、核心功能模块设计原因与用途详解
    add_p(doc, "三、核心功能模块设计原因与用途详解", space_before=10, space_after=4,
          font="黑体", size=13, bold=True, color=BLUE)
    add_p(
        doc,
        "针对前述现实痛点，本项目共划分为六个协同工作的功能模块，各模块的设计原因、核心用途及实现文件如下表所示：",
        space_after=4, font="宋体", size=10.5, first_line_indent=21,
    )

    add_styled_table(
        doc,
        ["模块名称", "解决的现实痛点", "设计原因与核心用途", "对应核心代码"],
        [
            [
                "1. 交互式课程知识图谱",
                "知识碎片化、前后置依赖模糊",
                "将离散笔记转化为层级有向图谱，支持缩放拖拽、掌握度标记、薄弱点高亮及 Markdown 笔记一键生图；右侧联动展示艾宾浩斯保留率。",
                "KnowledgeGraphView.tsx",
            ],
            [
                "2. 学术合规实验工作台",
                "报告排版内耗大、通用 AI 易诱导抄袭",
                "设置“本人实操代码 + 运行截图/日志”双闸门拦截，仅梳理原理与代码逻辑并保留结论留白，支持一键导出标准 .md / .doc 报告。",
                "LabWorkbenchView.tsx\naiEngine.ts",
            ],
            [
                "3. 错题代码库与标签联动",
                "Debug 经验易流失、同类错误重犯",
                "以红绿前后对比展示 Bug 修复过程，支持多维度标签筛选与行内增删标签，并可点击“在图谱中定位”直接跳回对应知识节点。",
                "DebugVaultView.tsx",
            ],
            [
                "4. 总览图表与艾宾浩斯曲线",
                "复习无从下手、违背人类记忆规律",
                "通过环形图、堆叠条与标签统计呈现全局学情；结合 7 阶艾宾浩斯衰减模型绘制曲线并排序待复习队列，打卡后实时刷新保留率。",
                "ProjectOverviewView.tsx\nebbinghaus.ts",
            ],
            [
                "5. 个性化外观与 UI 缩放",
                "不同屏幕尺寸适配差、久看视觉疲劳",
                "提供 5 套主题背景与本地图片压缩上传（带遮罩透明与模糊调节），支持全局 Ctrl+滚轮（80%~130%）无损缩放，提升长时间学习舒适度。",
                "AppearanceModal.tsx\nApp.tsx",
            ],
            [
                "6. 双引擎与便携分发",
                "无 API Key 难体验、无网环境不便演示",
                "默认内置本地规则与代码静态分析引擎（免 Key 可用），同时支持 BYOK 接入外部大模型；提供 JSON 备份及 Windows 一键启动包。",
                "storage.ts\npack-portable.mjs",
            ],
        ],
        [3.4, 3.2, 6.4, 3.2],
    )

    detail_sections = [
        ("3.1 交互式课程知识图谱模块",
         "在设计之初，考虑到学生不仅需要查看预置的专业课脉络，更需要把自己的课堂笔记转化为图谱，因此我们一方面预置了《数据结构与算法》（10 节点）、《操作系统》（8 节点）和《计算机网络》（8 节点）三门核心课程作为立即可用的知识底座；另一方面实现了 Markdown/提纲智能解析，可识别 #/##/### 标题层级与 A -> B -> C 依赖箭头，自动布局防重叠并绘制贝塞尔曲线依赖边。每个节点均带有掌握度色条（绿=已掌握、红=薄弱点、琥珀=待复习）及挂载错题数量红点徽章，帮助学生在考前迅速定位薄弱环。"),
        ("3.2 学术合规实验报告工作台模块",
         "这是本项目最具差异化的核心模块。为了从产品机制上规避“一键代写学术不端”风险，工作台在前端提交校验中设置了硬性双闸门：若代码框少于 20 个有效字符，或未上传实机终端运行截图且未填写不少于 10 字的运行日志，系统会直接弹出红色合规拦截提示。只有验证通过后，引擎才基于用户源码提取函数名、指针/递归/并发/Socket 等结构特征，辅助生成“实验原理梳理”“核心代码拆解”“报错排查建议”，并在“实验结论”区块以引导框提示学生亲自补充测试体会。此外，系统还内置了一键演示案例，方便访客 1 秒体验完整工作流，并支持导出排版规范的 .doc 文档（含嵌入式运行截图）。"),
        ("3.3 错题代码库与标签体系模块",
         "写代码时最容易出现“改完就忘”的情况。错题代码库针对每一条 Debug 记录保存报错日志、根因复盘以及修复前（红底）/修复后（绿底）的代码对比。为了解决错题积累过多后检索困难的问题，后续进一步迭代加入了标签系统：顶部自动汇总所有标签频次生成筛选云，卡片内支持点击标签过滤、点击 × 移除以及在 `+ 标签` 输入框敲回车即时追加，新建和实验工作台沉淀弹窗也提供了如“野指针”“边界条件”“死锁”“TCP粘包”等 8 个高频推荐标签快捷点选。"),
        ("3.4 全站图表总览与艾宾浩斯遗忘曲线模块",
         "为了让复习有科学依据，我们在「总览与曲线」模块引入了艾宾浩斯遗忘曲线算法（src/utils/ebbinghaus.ts）。系统设定了 7 轮递进记忆稳定性系数 S = [0.6, 1.5, 3.2, 6.5, 12, 22, 40] 天，依据每个节点距离上次复习的天数 t，按指数衰减公式 R(t) = e^(-t/S) × 100% 动态计算当前记忆保留率。在 SVG 图表中，红色虚线展示“无复习自然遗忘曲线”，蓝色实线展示“间隔复习巩固曲线”，70% 处设有橙色预警阈值线，所有课程知识点以彩色圆点实时映射在坐标系中。右侧「今日优先复习队列」按保留率从低到高自动排序，学生点击「打卡」即可推进记忆周期并实时重绘曲线。"),
        ("3.5 自定义背景与 Ctrl+滚轮 UI 缩放模块",
         "考虑到网页会在笔记本、台式大屏甚至教室投影仪上演示使用，我们加入了全局 UI 大小调节与个性化背景功能。通过动态修改根元素 html 的 font-size（12.8px ~ 20.8px，对应 80% ~ 130%），配合 Tailwind rem 单位实现全界面无损等比缩放，并在 window 上监听带 Ctrl/Cmd 修饰键的 wheel 事件实现快捷键顺滑缩放（同时处理了与图谱画布滚轮缩放的冲突放行）。上传本地背景图片时，通过离屏 Canvas 自动等比压缩至最大宽 1600px 并以 JPEG 0.78 质量转存，防止超出浏览器 localStorage 5MB 容量上限。"),
    ]
    for sub_t, sub_b in detail_sections:
        add_p(doc, sub_t, space_before=6, space_after=2, font="微软雅黑", size=10.8, bold=True, color=NAVY)
        add_p(doc, sub_b, space_before=0, space_after=3, font="宋体", size=10.2, color=SLATE, first_line_indent=21)

    # 四、开发中所使用的 AI 工具与人机协作说明（如实透明声明）
    add_p(doc, "四、开发中所使用的 AI 工具与人机协作说明（如实声明）", space_before=10, space_after=4,
          font="黑体", size=13, bold=True, color=BLUE)
    add_p(
        doc,
        "本着工程透明与学术诚信原则，现如实说明本项目在需求设计、代码开发、测试验证及文档整理过程中所使用的 AI 工具及具体分工情况：",
        space_after=4, font="宋体", size=10.5, first_line_indent=21,
    )

    add_styled_table(
        doc,
        ["AI 工具 / 接口名称", "使用阶段", "承担的具体辅助工作", "人类开发者的主导与把关"],
        [
            [
                "Google Antigravity\n（内置 Gemini 大模型）",
                "开发全周期\n（架构/编码/测试/文档）",
                "辅助完成 React + TypeScript 组件骨架生成、Tailwind v4 样式编写、SVG 交互画布与遗忘曲线公式实现、PowerShell 便携启动脚本编写、内置浏览器端到端自动化功能测试，以及设计说明与演讲稿排版生成。",
                "主导真实痛点挖掘、提出产品定位与去小程序化方向、审定学术合规拦截与遗忘曲线等核心需求、手动创建并配置 GitHub 仓库与协作者权限、逐页复核运行效果与文档真实性。",
            ],
            [
                "可选外部大模型 API\n（DeepSeek / 硅基流动 / OpenAI 兼容接口）",
                "产品运行时\n（可选 BYOK 增强）",
                "当用户在网页右上角自行填入个人 API Key 并启用后，用于替代本地静态规则引擎，执行更深度的课堂笔记图谱实体抽取与实验代码结构化解析。",
                "在代码层面严格限制接口仅作为前端直连可选能力，不收集不托管用户 Key；同时内置完整的免 Key 本地规则引擎作为默认兜底方案。",
            ],
        ],
        [3.6, 2.8, 5.2, 4.6],
    )

    # 五、开源部署成果与后续规划
    add_p(doc, "五、开源部署成果与后续演进规划", space_before=10, space_after=4,
          font="黑体", size=13, bold=True, color=BLUE)
    add_p(
        doc,
        "目前，本项目已采用 MIT 开源协议完整发布至 GitHub（https://github.com/chaliang250-ops/mindgraph-lab），并配置了 GitHub Actions 自动构建部署流水线（.github/workflows/deploy.yml），公网网页（https://chaliang250-ops.github.io/mindgraph-lab/）可实现代码推送后 1 分钟内自动更新上线；同时针对离线场景提供了 Windows 零依赖便携启动包与单文件 HTML 版本。后续若有更大规模的多端协同需求，可进一步接入 Supabase 等免费云数据库与 GitHub OAuth 登录，将当前的 localStorage 持久化无缝升级为跨设备实时同步。",
        space_after=4, font="宋体", size=10.5, first_line_indent=21,
    )

    out_path = os.path.join(DOCS_DIR, "智图笔记_项目设计说明文档.docx")
    doc.save(out_path)
    return out_path


def build_speech_doc():
    md_path = os.path.join(DOCS_DIR, "智图笔记_展示视频演讲稿.md")
    with open(md_path, "r", encoding="utf-8") as f:
        md_text = f.read()

    # 解析各个分段（## 标题、画面提示、口播台词）
    sections = []
    curr = None
    in_speech = False
    for raw_line in md_text.splitlines():
        line = raw_line.strip()
        if line.startswith("## "):
            if curr:
                sections.append(curr)
            curr = {"heading": line[3:].strip(), "action": "", "speech": []}
            in_speech = False
        elif curr is not None:
            if line.startswith("- **【画面与操作】**"):
                curr["action"] = line.replace("- **【画面与操作】**", "").strip()
                in_speech = False
            elif line.startswith("- **【口播台词】**"):
                rest = line.replace("- **【口播台词】**", "").strip()
                if rest:
                    curr["speech"].append(rest)
                in_speech = True
            elif in_speech and line and line != "---":
                curr["speech"].append(line.replace("**", "").replace("`", ""))

    if curr:
        sections.append(curr)

    # 统计纯口播文字数（含中文与英文数字词）
    pure_speech = "\n".join("\n".join(s["speech"]) for s in sections)
    cn_chars = len(re.findall(r"[\u4e00-\u9fff]", pure_speech))
    en_tokens = len(re.findall(r"[A-Za-z0-9]+(?:[./-][A-Za-z0-9]+)*", pure_speech))
    non_ws = len(re.sub(r"\s+", "", pure_speech))
    # 按演示兼操作平均语速约 255 字/分钟 + 切换画面/点击操作约 20 秒估算（确保 < 3 分钟）
    est_seconds = int(round((cn_chars + en_tokens) / 255.0 * 60 + 20))
    est_min = est_seconds // 60
    est_sec = est_seconds % 60

    doc = docx.Document()
    setup_a4_margins(doc)

    # 顶部标题 Banner
    banner = doc.add_table(rows=1, cols=1)
    banner.alignment = WD_TABLE_ALIGNMENT.CENTER
    c = banner.cell(0, 0)
    c.width = Cm(16.2)
    set_cell_shading(c, "1E3A8A")
    set_cell_margins(c, top=140, bottom=140, left=180, right=180)
    p = c.paragraphs[0]
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(2)
    r1 = p.add_run("DEMO VIDEO SCRIPT  |  项目录屏演示提词演讲稿\n")
    set_run_font(r1, "微软雅黑", 9.0, True, RGBColor(147, 197, 253))
    r2 = p.add_run("《CL-智图笔记 MindGraph Lab》展示视频演讲稿\n")
    set_run_font(r2, "微软雅黑", 16.0, True, WHITE)
    r3 = p.add_run(
        f"纯口播词统计：{cn_chars + en_tokens} 字/词（不含标点，含标点共 {non_ws} 字符） · 配合操作演示预计总时长约 {est_min} 分 {est_sec:02d} 秒"
    )
    set_run_font(r3, "微软雅黑", 9.8, False, RGBColor(226, 232, 240))

    add_p(doc, "", space_after=4)
    add_callout_box(
        doc,
        "录屏前准备建议（建议分辨率 1920×1080，严格控制在 3 分钟内）",
        "1. 浏览器提前打开 https://chaliang250-ops.github.io/mindgraph-lab/ （或本地 http://localhost:4173/），保持 100% 缩放，并在「总览与曲线」确认待复习队列有待打卡数据（需要时可点底部「重置演示数据」）。\n2. 每一段先看蓝色底框的【画面与操作】，再顺着下方大号口播正文以自然语速朗读，完整录屏约 2 分 40 秒，稳稳控制在 3 分钟以内。",
        bg_hex="F0FDFA", border_hex="0D9488", title_color=TEAL,
    )

    for sec in sections:
        add_p(doc, sec["heading"], space_before=10, space_after=3,
              font="黑体", size=12.5, bold=True, color=BLUE, keep_with_next=True)

        if sec["action"]:
            tbl = doc.add_table(rows=1, cols=1)
            tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
            set_row_cant_split(tbl.rows[0])
            cell = tbl.cell(0, 0)
            cell.width = Cm(16.2)
            set_cell_shading(cell, "EFF6FF")
            set_cell_margins(cell, top=60, bottom=60, left=120, right=120)
            set_table_borders(tbl, "BFDBFE", "4")
            cp = cell.paragraphs[0]
            cp.paragraph_format.space_before = Pt(0)
            cp.paragraph_format.space_after = Pt(0)
            cp.paragraph_format.line_spacing = 1.25
            cr1 = cp.add_run("【画面与录屏操作】")
            set_run_font(cr1, "微软雅黑", 9.5, True, BLUE)
            cr2 = cp.add_run(sec["action"].replace("`", ""))
            set_run_font(cr2, "微软雅黑", 9.5, False, SLATE)

        for para in sec["speech"]:
            add_p(doc, para, space_before=4, space_after=3, line_spacing=1.45,
                  font="宋体", size=11.0, color=NAVY, first_line_indent=22)

    out_path = os.path.join(DOCS_DIR, "智图笔记_展示视频演讲稿.docx")
    doc.save(out_path)
    return out_path, {
        "cn_chars": cn_chars,
        "en_tokens": en_tokens,
        "words_total": cn_chars + en_tokens,
        "non_ws_chars": non_ws,
        "est_duration": f"{est_min}m{est_sec:02d}s",
    }


if __name__ == "__main__":
    design_path = build_design_doc()
    speech_path, speech_stats = build_speech_doc()
    print("Design DOCX:", design_path)
    print("Speech DOCX:", speech_path)
    print("Speech stats:", speech_stats)
