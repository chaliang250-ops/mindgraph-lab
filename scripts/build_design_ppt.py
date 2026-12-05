# -*- coding: utf-8 -*-
"""
依据《智图笔记 MindGraph Lab》项目设计说明文档，生成「7 页 3 分钟黄金汇报版」16:9 宽屏 PPT：
- 严格控制在 2 分 45 秒 ~ 2 分 55 秒讲解节奏
- 每一页均内置演讲者备注（Notes）提词
输出路径：docs/CL-智图笔记_项目设计说明PPT.pptx
"""
import os
import re
import numpy as np
import matplotlib.pyplot as plt
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PPTX_PATH = os.path.join(BASE_DIR, "docs", "CL-智图笔记_项目设计说明PPT.pptx")
ASSETS_DIR = r"C:\Users\CHALIANG\.gemini\antigravity\brain\4f491f18-c0b4-4862-a5b7-7d5f125f751b\scratch\design_ppt_assets"
os.makedirs(ASSETS_DIR, exist_ok=True)
os.makedirs(os.path.dirname(PPTX_PATH), exist_ok=True)

plt.rcParams["font.sans-serif"] = ["Microsoft YaHei", "SimHei", "SimSun"]
plt.rcParams["axes.unicode_minus"] = False

FONT_MAIN = "Microsoft YaHei"

C_NAVY = RGBColor(15, 23, 42)
C_SLATE = RGBColor(51, 65, 85)
C_MUTED = RGBColor(100, 116, 139)
C_BLUE = RGBColor(37, 99, 235)
C_DARK_BLUE = RGBColor(30, 58, 138)
C_LIGHT_BLUE = RGBColor(239, 246, 255)
C_TEAL = RGBColor(13, 148, 136)
C_LIGHT_TEAL = RGBColor(240, 253, 250)
C_AMBER = RGBColor(217, 119, 6)
C_LIGHT_AMBER = RGBColor(255, 251, 235)
C_RED = RGBColor(220, 38, 38)
C_LIGHT_RED = RGBColor(254, 242, 242)
C_BG = RGBColor(248, 250, 252)
C_WHITE = RGBColor(255, 255, 255)
C_BORDER = RGBColor(226, 232, 240)


def generate_charts():
    """生成 2 张高清 300 DPI 核心图表"""
    # 1. 实验课时间分配对比图
    fig, ax = plt.subplots(figsize=(6.0, 4.1), facecolor="#FFFFFF")
    cats = ["传统手动流程\n(150 分钟)", "CL-智图笔记辅助\n(55 分钟)"]
    code_m = np.array([30, 30])
    prep_m = np.array([120, 25])
    y = np.arange(2)
    h = 0.44

    ax.barh(y, code_m, height=h, color="#2563EB", label="核心编码调试（高价值思考）")
    b2 = ax.barh(y, prep_m, left=code_m, height=h, color="#DC2626", alpha=0.86, label="机械排版整理（低效内耗）")
    b2[1].set_color("#0D9488")

    ax.text(15, 0, "30m", ha="center", va="center", color="white", fontweight="bold", fontsize=11)
    ax.text(90, 0, "120 分钟（占 80%）", ha="center", va="center", color="white", fontweight="bold", fontsize=11)
    ax.text(15, 1, "30m", ha="center", va="center", color="white", fontweight="bold", fontsize=11)
    ax.text(42.5, 1, "25m", ha="center", va="center", color="white", fontweight="bold", fontsize=10)
    ax.text(62, 1, "机械耗时大幅压缩", ha="left", va="center", color="#0D9488", fontweight="bold", fontsize=11.5)

    ax.set_yticks(y)
    ax.set_yticklabels(cats, fontsize=11, fontweight="bold", color="#0F172A")
    ax.invert_yaxis()
    ax.set_xlim(0, 168)
    ax.set_xlabel("单次实验平均耗时（分钟）", fontsize=10.5, color="#334155", fontweight="bold")
    ax.set_title("现实痛点：实验课机械内耗占比对比", fontsize=13, fontweight="bold", color="#0F172A", pad=12)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.grid(axis="x", linestyle="--", alpha=0.35)
    ax.legend(loc="upper center", bbox_to_anchor=(0.48, -0.2), ncol=1, frameon=False, fontsize=10)
    pain_path = os.path.join(ASSETS_DIR, "chart_pain_bar.png")
    fig.savefig(pain_path, dpi=300, bbox_inches="tight", facecolor="#FFFFFF")
    plt.close(fig)

    # 2. 艾宾浩斯遗忘曲线与 7 阶间隔巩固图
    fig, ax = plt.subplots(figsize=(6.4, 4.3), facecolor="#FFFFFF")
    days = np.linspace(0, 15, 300)
    nat = 100 * (0.2 + 0.8 * np.exp(-days / 1.45))

    review_days = [1, 2, 4, 7, 15]
    stabs = [0.6, 1.5, 3.2, 6.5, 12.0, 22.0, 40.0]
    spaced = []
    for d in days:
        last_r = 0.0
        stg = 0
        for idx, rd in enumerate(review_days):
            if d >= rd:
                last_r = rd
                stg = idx + 1
        s_val = stabs[min(stg + 1, len(stabs) - 1)]
        spaced.append(100 * np.exp(-(d - last_r) / s_val))

    ax.plot(days, nat, color="#E11D48", linestyle="--", linewidth=2.2, label="无复习自然遗忘曲线")
    ax.plot(days, spaced, color="#2563EB", linewidth=2.6, label="7 阶间隔复习巩固曲线")
    ax.axhline(70, color="#D97706", linestyle=":", linewidth=1.6)
    ax.text(14.8, 67.0, "70% 建议复习预警线", ha="right", va="top", color="#D97706", fontsize=9.5, fontweight="bold")

    pts = [(1.2, 32, "#E11D48", "薄弱点: 单链表"), (2.3, 58, "#D97706", "待复习: 递归分治"), (1.8, 89, "#0D9488", "已巩固: 指针模型")]
    for px, py, pc, pl in pts:
        ax.scatter(px, py, s=85, color=pc, edgecolors="white", linewidths=2, zorder=5)
        ax.text(px + 0.35, py, pl, va="center", fontsize=9, fontweight="bold", color="#0F172A",
                bbox=dict(boxstyle="round,pad=0.2", facecolor="white", edgecolor=pc, alpha=0.9))

    ax.set_xlim(0, 15.2)
    ax.set_ylim(0, 108)
    ax.set_xlabel("距上次复习天数 (0 ~ 15 天)", fontsize=10.5, color="#334155", fontweight="bold")
    ax.set_ylabel("记忆保留率 R(t) %", fontsize=10.5, color="#334155", fontweight="bold")
    ax.set_title("艾宾浩斯衰减模型：R(t) = e^(-t/S) × 100%", fontsize=12.5, fontweight="bold", color="#0F172A", pad=10)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.grid(alpha=0.28, linestyle="--")
    ax.legend(loc="lower right", frameon=True, facecolor="white", edgecolor="#E2E8F0", fontsize=9.5)
    ebb_path = os.path.join(ASSETS_DIR, "chart_ebbinghaus.png")
    fig.savefig(ebb_path, dpi=300, bbox_inches="tight", facecolor="#FFFFFF")
    plt.close(fig)

    return pain_path, ebb_path


def set_bg(slide, color=C_BG):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_rect(slide, x, y, w, h, fill_color, border_color=None, border_pt=1.0, rounded=False):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE
    shp = slide.shapes.add_shape(shape_type, Inches(x), Inches(y), Inches(w), Inches(h))
    if rounded:
        shp.adjustments[0] = 0.06
    shp.fill.solid()
    shp.fill.fore_color.rgb = fill_color
    if border_color:
        shp.line.color.rgb = border_color
        shp.line.width = Pt(border_pt)
    else:
        shp.line.fill.background()
    return shp


def add_text(slide, x, y, w, h, text, size=14, bold=False, color=C_NAVY,
             align=PP_ALIGN.LEFT, valign=MSO_ANCHOR.TOP, font_name=FONT_MAIN, line_space=1.22):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = valign
    tf.margin_left = Pt(4)
    tf.margin_right = Pt(4)
    tf.margin_top = Pt(2)
    tf.margin_bottom = Pt(2)
    lines = text.split("\n")
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.text = line
        p.alignment = align
        p.line_spacing = line_space
        p.space_after = Pt(3)
        for run in p.runs:
            run.font.name = font_name
            run.font.size = Pt(size)
            run.font.bold = bold
            run.font.color.rgb = color
    return tb


def add_header_footer(slide, tag, title, page_num, total=7):
    set_bg(slide, C_BG)
    add_rect(slide, 0, 0, 13.333, 0.08, C_BLUE)
    pill = add_rect(slide, 0.65, 0.34, 2.75, 0.36, C_LIGHT_BLUE, C_BLUE, 1.0, rounded=True)
    pill.adjustments[0] = 0.5
    add_text(slide, 0.65, 0.35, 2.75, 0.34, tag, size=11, bold=True, color=C_BLUE,
             align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
    add_text(slide, 0.65, 0.80, 12.0, 0.62, title, size=24, bold=True, color=C_NAVY)
    add_rect(slide, 0.65, 7.02, 12.03, 0.015, C_BORDER)
    add_text(slide, 0.65, 7.08, 7.5, 0.3, "CL-智图笔记 MindGraph Lab  |  项目设计说明（3 分钟汇报版）", size=10, color=C_MUTED)
    add_text(slide, 10.65, 7.08, 2.03, 0.3, f"{page_num:02d} / {total:02d}", size=10, bold=True, color=C_BLUE, align=PP_ALIGN.RIGHT)


def add_card(slide, x, y, w, h, title, body, accent=C_BLUE, bg=C_WHITE, title_size=15, body_size=12.2):
    add_rect(slide, x, y, w, h, bg, C_BORDER, 1.0, rounded=True)
    add_rect(slide, x, y + 0.15, 0.08, 0.36, accent)
    add_text(slide, x + 0.22, y + 0.14, w - 0.34, 0.40, title, size=title_size, bold=True, color=C_NAVY)
    add_text(slide, x + 0.22, y + 0.58, w - 0.36, h - 0.68, body, size=body_size, color=C_SLATE)


def set_notes(slide, notes_text):
    notes_slide = slide.notes_slide
    notes_slide.notes_text_frame.text = notes_text


def build_design_ppt():
    pain_img, ebb_img = generate_charts()
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    all_notes = []

    # ==================== P01: 封面 (00:00 - 00:15) ====================
    s1 = prs.slides.add_slide(blank)
    set_bg(s1, C_NAVY)
    add_rect(s1, 0, 0, 0.22, 7.5, C_BLUE)
    add_rect(s1, 9.45, 0, 3.883, 7.5, RGBColor(23, 37, 84))
    add_rect(s1, 9.45, 0, 0.06, 7.5, C_TEAL)

    badge = add_rect(s1, 0.95, 1.15, 4.1, 0.44, RGBColor(30, 58, 138), C_BLUE, 1.0, rounded=True)
    badge.adjustments[0] = 0.5
    add_text(s1, 0.95, 1.16, 4.1, 0.42, "PROJECT DESIGN SPECIFICATION · MIT 开源",
             size=11.5, bold=True, color=RGBColor(147, 197, 253), align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)

    add_text(s1, 0.95, 1.95, 8.1, 1.05, "CL-智图笔记 MindGraph Lab", size=38, bold=True, color=C_WHITE)
    add_text(s1, 0.95, 2.95, 8.1, 0.65, "面向理工科大学生的 AI 知识图谱与实验报告辅助工作台", size=19, bold=True, color=RGBColor(94, 234, 212))
    add_text(s1, 0.95, 3.80, 8.0, 0.75, "项目设计说明（3 分钟路演版）—— 不替代思考，只消灭机械整理内耗",
             size=14.5, color=RGBColor(203, 213, 225))

    add_rect(s1, 0.95, 4.85, 8.0, 1.2, RGBColor(30, 41, 59), RGBColor(51, 65, 85), 1.0, rounded=True)
    add_text(s1, 1.18, 4.98, 7.6, 0.95,
             "在线公网体验：https://chaliang250-ops.github.io/mindgraph-lab/\nGitHub 开源：https://github.com/chaliang250-ops/mindgraph-lab\n技术栈：React 19 + TypeScript 5.8 + Vite 6 + Tailwind CSS v4",
             size=12, color=RGBColor(226, 232, 240))

    for idx, (num, desc, col) in enumerate([
        ("6 大模块", "图谱/实验/错题/记忆闭环", RGBColor(96, 165, 250)),
        ("7 阶曲线", "艾宾浩斯遗忘周期打卡", RGBColor(45, 212, 191)),
        ("零后端开源", "GitHub Pages + 便携包", RGBColor(251, 191, 36)),
    ]):
        yy = 1.45 + idx * 1.65
        add_rect(s1, 9.9, yy, 3.0, 1.35, RGBColor(30, 41, 59), RGBColor(51, 65, 85), 1.0, rounded=True)
        add_text(s1, 10.1, yy + 0.18, 2.6, 0.52, num, size=24, bold=True, color=col)
        add_text(s1, 10.1, yy + 0.78, 2.6, 0.4, desc, size=12, color=RGBColor(203, 213, 225))

    add_text(s1, 0.95, 6.45, 8.1, 0.4, "开发者：24 级计算机科学与技术在校生  |  版本：v1.0", size=12, color=RGBColor(148, 163, 184))
    n1 = "【00:00-00:15 封面】大家好！今天用三分钟向大家汇报我的开源项目——CL-智图笔记 MindGraph Lab，一款面向理工科大学生的 AI 知识图谱与实验报告辅助工作台。"
    set_notes(s1, n1)
    all_notes.append(n1)

    # ==================== P02: 痛点与设计哲学 (00:15 - 00:45) ====================
    s2 = prs.slides.add_slide(blank)
    add_header_footer(s2, "01 / 痛点与定位 (00:15–00:45)", "源于计算机专业五大真实痛点：不替代思考，只消灭机械整理内耗", 2)
    add_rect(s2, 0.65, 1.72, 5.45, 4.05, C_WHITE, C_BORDER, 1.0, rounded=True)
    s2.shapes.add_picture(pain_img, Inches(0.82), Inches(1.88), width=Inches(5.1))

    pains = [
        ("1. 知识碎片化", "课件与代码散落各处，“收藏即学会”，考前难以串联脉络。", C_BLUE),
        ("2. 报告排版内耗", "调通代码仅 30 分钟，整理原理、截图与排版却耗 1.5~2 小时。", C_RED),
        ("3. 通用 AI 越界风险", "脱离本校课纲，直接“一键生成全文”易触碰学术代写红线。", C_AMBER),
        ("4. Debug 经验流失 & 考前盲目突击", "踩坑未关联知识点复盘重复犯错；缺乏遗忘曲线提醒。", C_TEAL),
    ]
    for i, (pt, pd, pc) in enumerate(pains):
        add_card(s2, 6.35, 1.72 + i * 1.03, 6.33, 0.92, pt, pd, pc, C_WHITE, 13.5, 11.5)

    add_rect(s2, 0.65, 5.95, 12.03, 0.78, C_NAVY, None, 0, rounded=True)
    add_text(s2, 0.85, 6.02, 11.6, 0.64,
             "核心定位：拒绝成为“代写生成器”，构建「知识图谱 + 学术合规工作台 + 错题代码库 + 艾宾浩斯记忆打卡」学习闭环。",
             size=13.5, bold=True, color=RGBColor(94, 234, 212), valign=MSO_ANCHOR.MIDDLE)
    n2 = "【00:15-00:45 痛点与定位】平时我们写实验常有五个痛点：笔记碎片化“收藏即学会”；写代码半小时，排版整理却耗一两小时；通用AI脱离课纲还容易代写越界；改完Bug容易忘；考前盲目突击。因此我的设计原则很明确：不替代思考，只消灭机械整理内耗。"
    set_notes(s2, n2)
    all_notes.append(n2)

    # ==================== P03: 纯前端技术架构 (00:45 - 01:10) ====================
    s3 = prs.slides.add_slide(blank)
    add_header_footer(s3, "02 / 技术架构选型 (00:45–01:10)", "纯前端静态架构：零运维成本、隐私可控、在线与离线双分发", 3)
    layers = [
        ("交互视图层 (React 19 + TypeScript + Tailwind v4)", "知识图谱画布 · 实验工作台 · 错题代码库 · 总览遗忘曲线 · 外观弹窗", C_BLUE, C_LIGHT_BLUE),
        ("双模式智能引擎 (aiEngine.ts)", "默认免 Key 本地规则/静态分析引擎  ⇄  可选 BYOK OpenAI 兼容大模型", C_TEAL, C_LIGHT_TEAL),
        ("记忆与持久化层 (ebbinghaus.ts / storage.ts)", "7 阶遗忘衰减模型  ·  LocalStorage 自动存储  ·  JSON 备份导入导出", C_AMBER, C_LIGHT_AMBER),
        ("多形态分发层 (vite.config.ts base: './')", "GitHub Pages 公网在线版  |  Windows 零依赖一键启动包 & 单文件 HTML", C_SLATE, C_WHITE),
    ]
    for i, (lt, ld, lc, lbg) in enumerate(layers):
        yy = 1.78 + i * 1.25
        add_rect(s3, 0.65, yy, 7.6, 1.06, lbg, lc, 1.6, rounded=True)
        add_text(s3, 0.88, yy + 0.14, 7.15, 0.36, lt, size=14, bold=True, color=lc)
        add_text(s3, 0.88, yy + 0.54, 7.15, 0.4, ld, size=12, color=C_NAVY)

    reasons = [
        ("为什么选纯前端静态架构？", "直接托管在 GitHub Pages，零服务器费用且全天候在线，别人点链接就能用。", C_BLUE),
        ("为什么用 LocalStorage？", "所有笔记、错题和选填 API Key 仅存用户自己浏览器，零隐私泄露风险。", C_TEAL),
        ("为什么搓了本地一键启动包？", "内置 Windows 原生 PowerShell 静态服务与离线单文件 HTML，无网免 Node 也能跑。", C_AMBER),
    ]
    for i, (rt, rd, rc) in enumerate(reasons):
        add_card(s3, 8.5, 1.78 + i * 1.68, 4.18, 1.48, rt, rd, rc, C_WHITE, 14, 12)
    n3 = "【00:45-01:10 技术架构】架构上我特意采用纯前端静态方案，基于 React、TypeScript 和 Vite。好处有三点：第一零服务器成本直接上线 GitHub Pages；第二数据与 API Key 仅存本地浏览器保障隐私；第三通过相对路径适配打包了 Windows 一键启动包，没装 Node 也能双击即用。"
    set_notes(s3, n3)
    all_notes.append(n3)

    # ==================== P04: 核心功能上：图谱 + 合规工作台 (01:10 - 01:45) ====================
    s4 = prs.slides.add_slide(blank)
    add_header_footer(s4, "03 / 核心设计（上）(01:10–01:45)", "课程知识图谱可视化 + 学术合规双闸门实验工作台", 4)

    # 左栏：课程知识图谱
    add_rect(s4, 0.65, 1.76, 5.85, 4.94, C_WHITE, C_BORDER, 1.0, rounded=True)
    add_rect(s4, 0.65, 1.76, 5.85, 0.58, C_BLUE)
    add_text(s4, 0.88, 1.83, 5.4, 0.44, "模块一：交互式课程知识图谱 (KnowledgeGraphView)", size=14.5, bold=True, color=C_WHITE)
    add_text(s4, 0.9, 2.52, 5.35, 3.95,
             "• 预置 3 门核心课：《数据结构与算法》(10)、《操作系统》(8)、《计算机网络》(8)。\n\n"
             "• Markdown 笔记一键生图：自动解析 # 标题与 A -> B -> C 依赖箭头，按层级防重叠排布。\n\n"
             "• 掌握度三色视觉编码：绿(已掌握) / 红(薄弱点) / 琥珀(待复习)，右上角红点预警挂载错题数。\n\n"
             "• 详情抽屉集成艾宾浩斯保留率与「打卡复习」按钮。",
             size=12.2, color=C_SLATE)

    # 右栏：学术合规实验工作台
    add_rect(s4, 6.83, 1.76, 5.85, 4.94, C_WHITE, C_BORDER, 1.0, rounded=True)
    add_rect(s4, 6.83, 1.76, 5.85, 0.58, C_TEAL)
    add_text(s4, 7.06, 1.83, 5.4, 0.44, "模块二：学术合规实验工作台 (LabWorkbenchView)", size=14.5, bold=True, color=C_WHITE)
    add_text(s4, 7.08, 2.52, 5.35, 3.95,
             "• 硬性双闸门防代写：代码必须 ≥20 字符，且必须上传终端运行截图或 ≥10 字日志，否则直接拦截。\n\n"
             "• 智能逻辑梳理 + 结论留白：提取函数与指针/递归/并发结构辅助写原理与排错，结论框引导自行总结。\n\n"
             "• 标准导出：一键生成带截图的 Word (.doc) 或 .md；内置「一键填入演示案例」方便 1 秒体验。\n\n"
             "• 调试报错可一键沉淀进错题库并绑定知识节点。",
             size=12.2, color=C_SLATE)
    n4 = "【01:10-01:45 知识图谱与工作台】功能上首先看知识图谱：预置了计科三门核心课，也支持把 Markdown 笔记三秒生成依赖图，并能标记薄弱点与记忆打卡。第二个核心是实验工作台，我们做了硬性防代写双闸门：必须提交自己写的实操代码和终端截图日志才能解锁梳理，结论部分留白引导学生思考，并可导出带截图的 Word 文档。"
    set_notes(s4, n4)
    all_notes.append(n4)

    # ==================== P05: 核心功能下：遗忘曲线 + 错题 + 外观 (01:45 - 02:20) ====================
    s5 = prs.slides.add_slide(blank)
    add_header_footer(s5, "04 / 核心设计（下）(01:45–02:20)", "艾宾浩斯遗忘曲线闭环 + 错题标签联动 + 自定义外观缩放", 5)
    add_rect(s5, 0.65, 1.75, 6.25, 4.95, C_WHITE, C_BORDER, 1.0, rounded=True)
    s5.shapes.add_picture(ebb_img, Inches(0.8), Inches(1.98), width=Inches(5.95))

    add_card(s5, 7.15, 1.75, 5.53, 1.52, "模块三：错题代码库与标签联动 (DebugVaultView)",
             "红绿 Before/After 代码对比 + 顶部标签云筛选 + 行内增删与 8 个推荐标签，点击「在图谱中定位」直达对应薄弱节点。", C_RED, C_WHITE, 14, 11.6)
    add_card(s5, 7.15, 3.45, 5.53, 1.58, "模块四：总览图表与 7 阶艾宾浩斯打卡",
             "全站环形图、课程堆叠条与标签统计把握全局；按 R(t)=e^(-t/S) 排序今日待复习队列，点「打卡」保留率实时回升至 100%。", C_BLUE, C_LIGHT_BLUE, 14, 11.6)
    add_card(s5, 7.15, 5.21, 5.53, 1.49, "模块五：自定义背景与 Ctrl+滚轮 UI 缩放",
             "5 套预设 + Canvas 压缩上传壁纸（遮罩/模糊可调），全局 Ctrl+滚轮（80%~130%）无损缩放适配不同屏幕。", C_TEAL, C_WHITE, 14, 11.6)
    n5 = "【01:45-02:20 错题曲线与外观】往后是错题代码库和总览曲线：每次实验 Debug 都可以红绿对比入库，支持标签云筛选和一键定位图谱节点；总览页接入了 7 阶艾宾浩斯遗忘曲线模型，自动排序今日最该复习的知识点，点一下打卡保留率实时回升到百分之百。右上角还支持自定义壁纸和 Ctrl+滚轮调节全站 UI 大小。"
    set_notes(s5, n5)
    all_notes.append(n5)

    # ==================== P06: AI 工具声明 (02:20 - 02:40) ====================
    s6 = prs.slides.add_slide(blank)
    add_header_footer(s6, "05 / AI 工具透明声明 (02:20–02:40)", "如实标明开发中所使用的 AI 工具与人类开发者的主导责任", 6)

    add_rect(s6, 0.65, 1.78, 5.85, 4.92, C_WHITE, C_BORDER, 1.0, rounded=True)
    add_rect(s6, 0.65, 1.78, 5.85, 0.58, C_DARK_BLUE)
    add_text(s6, 0.88, 1.85, 5.4, 0.44, "开发辅助工具：Google Antigravity (Gemini)", size=15, bold=True, color=C_WHITE)
    add_text(s6, 0.9, 2.55, 5.35, 3.95,
             "• 工程编码辅助：协助生成 React + TypeScript 组件、Tailwind v4 样式及艾宾浩斯数学模型代码。\n\n"
             "• 自动化测试与文档：辅助编写便携打包脚本、设计文档排版脚本，并通过内置浏览器完成端到端验收。\n\n"
             "• 人类主导把关：开发者本人主导真实痛点提炼、去小程序化决策、合规与遗忘曲线需求审定、GitHub 配置及最终质量核验。",
             size=12.2, color=C_SLATE)

    add_rect(s6, 6.83, 1.78, 5.85, 4.92, C_WHITE, C_BORDER, 1.0, rounded=True)
    add_rect(s6, 6.83, 1.78, 5.85, 0.58, C_TEAL)
    add_text(s6, 7.06, 1.85, 5.4, 0.44, "产品运行时可选：外部大模型 API (BYOK)", size=15, bold=True, color=C_WHITE)
    add_text(s6, 7.08, 2.55, 5.35, 3.95,
             "• 兼容接口：支持 DeepSeek、硅基流动及任意 OpenAI 兼容接口。\n\n"
             "• 零 Key 默认兜底：不配置任何外部 API Key 时，内置的本地规则与静态分析引擎即可独立完成全流程演示。\n\n"
             "• 前端直连隐私：用户自行填写的 Key 仅保存于本地浏览器 localStorage，服务端不接触任何数据。",
             size=12.2, color=C_SLATE)
    n6 = "【02:20-02:40 AI 声明】如实向大家说明 AI 工具使用情况：开发阶段我借助了 Google Antigravity 辅助组件编码、打包脚本与自动化浏览器测试，而痛点提炼、合规防代写边界及仓库配置均由我本人主导把关；在产品运行时，免 Key 的本地引擎即可完整使用，也支持用户自行配置 DeepSeek 等外部接口。"
    set_notes(s6, n6)
    all_notes.append(n6)

    # ==================== P07: 开源成果与收尾 (02:40 - 02:55) ====================
    s7 = prs.slides.add_slide(blank)
    add_header_footer(s7, "06 / 开源成果与展望 (02:40–02:55)", "MIT 协议完整开源至 GitHub，在线即用、持续演进", 7)

    add_rect(s7, 0.65, 1.78, 5.65, 4.92, C_NAVY, None, 0, rounded=True)
    add_text(s7, 0.95, 2.05, 5.05, 0.45, "已交付开源与部署成果", size=17, bold=True, color=RGBColor(94, 234, 212))
    add_text(s7, 0.95, 2.65, 5.05, 3.8,
             "✓ MIT 开源仓库（含 LICENSE、完整 README）\n   github.com/chaliang250-ops/mindgraph-lab\n\n"
             "✓ GitHub Pages 自动部署公网网页\n   chaliang250-ops.github.io/mindgraph-lab/\n\n"
             "✓ Windows 零依赖便携启动包 (.zip & 单文件 HTML)\n\n"
             "✓ 配套设计说明文档 & 3 分钟内展示演讲稿",
             size=12.8, color=C_WHITE, line_space=1.3)

    roadmap = [
        ("Phase 1（已完成）· 纯前端开源与全功能闭环", "上线 6 大核心模块、GitHub Actions 自动构建及 Windows 一键启动包。", C_BLUE),
        ("Phase 2（演进规划）· 多端云同步与 GitHub 登录", "后续可按需接入 Supabase 云库与 OAuth 登录，实现跨设备同步。", C_TEAL),
        ("Phase 3（生态愿景）· 高校专业课图谱模板共创", "开放课程图谱 JSON 模板共享生态，服务更多理工科实验课程。感谢聆听！", C_AMBER),
    ]
    for i, (rt, rd, rc) in enumerate(roadmap):
        add_card(s7, 6.55, 1.78 + i * 1.68, 6.13, 1.50, rt, rd, rc, C_WHITE, 14.5, 12.2)
    n7 = "【02:40-02:55 开源成果与收尾】目前项目已以 MIT 协议完整开源在 GitHub，并开启了 Actions 自动部署，点开公网链接或使用本地一键启动包即可体验。未来计划接入 Supabase 实现多端云同步并开放专业课模板共享。我的三分钟汇报到此结束，感谢各位老师和同学！"
    set_notes(s7, n7)
    all_notes.append(n7)

    prs.save(PPTX_PATH)
    notes_all_txt = "\n".join(all_notes)
    cn_cnt = len(re.findall(r"[\u4e00-\u9fff]", notes_all_txt))
    en_cnt = len(re.findall(r"[A-Za-z0-9]+(?:[./-][A-Za-z0-9]+)*", notes_all_txt))
    print("Saved 7-slide Design PPTX:", PPTX_PATH)
    print(f"Speaker notes stats: {cn_cnt + en_cnt} words/tokens (~{(cn_cnt + en_cnt)/240:.2f} min at 240 wpm)")


if __name__ == "__main__":
    build_design_ppt()
