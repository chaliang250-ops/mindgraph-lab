# -*- coding: utf-8 -*-
"""
依据《智图笔记 MindGraph Lab》项目设计说明文档，生成 12 页 16:9 高清设计说明 PPT：
输出路径：docs/CL-智图笔记_项目设计说明PPT.pptx
"""
import os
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
FONT_MONO = "Consolas"

# PPTX Colors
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
    """生成 2 张高清 300 DPI 数据对比图与遗忘曲线图"""
    # 1. 实验课时间分配对比图
    fig, ax = plt.subplots(figsize=(6.2, 4.2), facecolor="#FFFFFF")
    cats = ["传统手动流程\n(总计 150 分钟)", "CL-智图笔记辅助\n(总计 55 分钟)"]
    code_m = np.array([30, 30])
    prep_m = np.array([120, 25])
    y = np.arange(2)
    h = 0.44

    ax.barh(y, code_m, height=h, color="#2563EB", label="核心编程与调试（高价值思考）")
    b2 = ax.barh(y, prep_m, left=code_m, height=h, color="#DC2626", alpha=0.86, label="机械排版与原理搬运（低效内耗）")
    b2[1].set_color("#0D9488")

    ax.text(15, 0, "30m", ha="center", va="center", color="white", fontweight="bold", fontsize=11)
    ax.text(90, 0, "120 分钟（占 80%）", ha="center", va="center", color="white", fontweight="bold", fontsize=11)
    ax.text(15, 1, "30m", ha="center", va="center", color="white", fontweight="bold", fontsize=11)
    ax.text(42.5, 1, "25m", ha="center", va="center", color="white", fontweight="bold", fontsize=10)
    ax.text(62, 1, "整理耗时大幅压缩", ha="left", va="center", color="#0D9488", fontweight="bold", fontsize=11.5)

    ax.set_yticks(y)
    ax.set_yticklabels(cats, fontsize=11, fontweight="bold", color="#0F172A")
    ax.invert_yaxis()
    ax.set_xlim(0, 168)
    ax.set_xlabel("单次专业课实验平均耗时（分钟）", fontsize=10.5, color="#334155", fontweight="bold")
    ax.set_title("现实痛点：实验课机械内耗占比对比", fontsize=13, fontweight="bold", color="#0F172A", pad=12)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.grid(axis="x", linestyle="--", alpha=0.35)
    ax.legend(loc="upper center", bbox_to_anchor=(0.48, -0.2), ncol=1, frameon=False, fontsize=10)
    pain_path = os.path.join(ASSETS_DIR, "chart_pain_bar.png")
    fig.savefig(pain_path, dpi=300, bbox_inches="tight", facecolor="#FFFFFF")
    plt.close(fig)

    # 2. 艾宾浩斯遗忘曲线与 7 阶间隔巩固图
    fig, ax = plt.subplots(figsize=(6.6, 4.3), facecolor="#FFFFFF")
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

    # 示例知识点散点
    pts = [(1.2, 32, "#E11D48", "薄弱点: 单链表"), (2.3, 58, "#D97706", "待复习: 递归分治"), (1.8, 89, "#0D9488", "已巩固: 指针模型")]
    for px, py, pc, pl in pts:
        ax.scatter(px, py, s=85, color=pc, edgecolors="white", linewidths=2, zorder=5)
        ax.text(px + 0.35, py, pl, va="center", fontsize=9, fontweight="bold", color="#0F172A",
                bbox=dict(boxstyle="round,pad=0.2", facecolor="white", edgecolor=pc, alpha=0.9))

    ax.set_xlim(0, 15.2)
    ax.set_ylim(0, 108)
    ax.set_xlabel("距上次复习天数 (0 ~ 15 天)", fontsize=10.5, color="#334155", fontweight="bold")
    ax.set_ylabel("记忆保留率 R(t) %", fontsize=10.5, color="#334155", fontweight="bold")
    ax.set_title("艾宾浩斯记忆衰减模型：R(t) = e^(-t/S) × 100%", fontsize=12.5, fontweight="bold", color="#0F172A", pad=10)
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


def add_header_footer(slide, tag, title, page_num, total=12):
    set_bg(slide, C_BG)
    add_rect(slide, 0, 0, 13.333, 0.08, C_BLUE)
    pill = add_rect(slide, 0.65, 0.34, 2.55, 0.36, C_LIGHT_BLUE, C_BLUE, 1.0, rounded=True)
    pill.adjustments[0] = 0.5
    add_text(slide, 0.65, 0.35, 2.55, 0.34, tag, size=11, bold=True, color=C_BLUE,
             align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
    add_text(slide, 0.65, 0.80, 12.0, 0.62, title, size=24, bold=True, color=C_NAVY)
    add_rect(slide, 0.65, 7.02, 12.03, 0.015, C_BORDER)
    add_text(slide, 0.65, 7.08, 7.5, 0.3, "CL-智图笔记 MindGraph Lab  |  开源项目设计说明书", size=10, color=C_MUTED)
    add_text(slide, 10.65, 7.08, 2.03, 0.3, f"{page_num:02d} / {total:02d}", size=10, bold=True, color=C_BLUE, align=PP_ALIGN.RIGHT)


def add_card(slide, x, y, w, h, title, body, accent=C_BLUE, bg=C_WHITE, title_size=15.5, body_size=12.5):
    add_rect(slide, x, y, w, h, bg, C_BORDER, 1.0, rounded=True)
    add_rect(slide, x, y + 0.16, 0.08, 0.38, accent)
    add_text(slide, x + 0.22, y + 0.15, w - 0.34, 0.42, title, size=title_size, bold=True, color=C_NAVY)
    add_text(slide, x + 0.22, y + 0.62, w - 0.36, h - 0.72, body, size=body_size, color=C_SLATE)


def build_design_ppt():
    pain_img, ebb_img = generate_charts()
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    # ==================== P01: 封面页 ====================
    s1 = prs.slides.add_slide(blank)
    set_bg(s1, C_NAVY)
    add_rect(s1, 0, 0, 0.22, 7.5, C_BLUE)
    add_rect(s1, 9.45, 0, 3.883, 7.5, RGBColor(23, 37, 84))
    add_rect(s1, 9.45, 0, 0.06, 7.5, C_TEAL)

    badge = add_rect(s1, 0.95, 1.15, 3.85, 0.44, RGBColor(30, 58, 138), C_BLUE, 1.0, rounded=True)
    badge.adjustments[0] = 0.5
    add_text(s1, 0.95, 1.16, 3.85, 0.42, "PROJECT DESIGN SPECIFICATION · MIT 开源",
             size=11.5, bold=True, color=RGBColor(147, 197, 253), align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)

    add_text(s1, 0.95, 1.95, 8.1, 1.1, "CL-智图笔记 MindGraph Lab", size=38, bold=True, color=C_WHITE)
    add_text(s1, 0.95, 2.95, 8.1, 0.65, "面向理工科大学生的 AI 知识图谱与实验报告辅助工作台", size=19, bold=True, color=RGBColor(94, 234, 212))
    add_text(s1, 0.95, 3.80, 8.0, 0.75, "项目设计说明 PPT —— 源于真实痛点，构建「图谱 + 实验 + 错题 + 记忆」闭环",
             size=14.5, color=RGBColor(203, 213, 225))

    add_rect(s1, 0.95, 4.85, 8.0, 1.2, RGBColor(30, 41, 59), RGBColor(51, 65, 85), 1.0, rounded=True)
    add_text(s1, 1.18, 4.98, 7.6, 0.95,
             "在线公网体验：https://chaliang250-ops.github.io/mindgraph-lab/\nGitHub 开源：https://github.com/chaliang250-ops/mindgraph-lab\n技术栈：React 19 + TypeScript 5.8 + Vite 6 + Tailwind CSS v4",
             size=12, color=RGBColor(226, 232, 240), font_name=FONT_MAIN)

    for idx, (num, desc, col) in enumerate([
        ("6 大模块", "全流程学习闭环协同", RGBColor(96, 165, 250)),
        ("7 阶曲线", "艾宾浩斯遗忘周期打卡", RGBColor(45, 212, 191)),
        ("零后端开源", "GitHub Pages + 本地启动包", RGBColor(251, 191, 36)),
    ]):
        yy = 1.45 + idx * 1.65
        add_rect(s1, 9.9, yy, 3.0, 1.35, RGBColor(30, 41, 59), RGBColor(51, 65, 85), 1.0, rounded=True)
        add_text(s1, 10.1, yy + 0.18, 2.6, 0.52, num, size=24, bold=True, color=col)
        add_text(s1, 10.1, yy + 0.78, 2.6, 0.4, desc, size=12, color=RGBColor(203, 213, 225))

    add_text(s1, 0.95, 6.45, 8.1, 0.4, "开发者：24 级计算机科学与技术在校生  |  版本：v1.0", size=12, color=RGBColor(148, 163, 184))

    # ==================== P02: 目录总览 ====================
    s2 = prs.slides.add_slide(blank)
    add_header_footer(s2, "00 / 设计说明书脉络", "从现实痛点出发，系统性构建工程化解决方案", 2)
    toc = [
        ("01", "项目背景与现实痛点", "剖析理工科学生学习、写实验报告与考前复习中的五大真实痛点", C_RED),
        ("02", "产品定位与纯前端架构", "坚持「不替代思考，只消灭机械内耗」与纯前端静态零运维选型", C_BLUE),
        ("03", "六大核心模块设计解析", "逐一拆解知识图谱、合规工作台、错题库、遗忘曲线、外观与便携包", C_TEAL),
        ("04", "AI 工具与人机协作声明", "如实标明 Google Antigravity 与可选大模型接口的辅助边界", C_AMBER),
        ("05", "开源部署成果与演进规划", "MIT 开源落地、GitHub Actions CI/CD 成果及后续云同步展望", C_DARK_BLUE),
    ]
    for i, (num, t, d, col) in enumerate(toc):
        yy = 1.78 + i * 1.0
        add_rect(s2, 0.85, yy, 11.63, 0.84, C_WHITE, C_BORDER, 1.0, rounded=True)
        add_rect(s2, 0.85, yy, 1.05, 0.84, col)
        add_text(s2, 0.85, yy, 1.05, 0.84, num, size=20, bold=True, color=C_WHITE, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)
        add_text(s2, 2.15, yy + 0.1, 3.6, 0.62, t, size=16.5, bold=True, color=C_NAVY, valign=MSO_ANCHOR.MIDDLE)
        add_text(s2, 5.85, yy + 0.1, 6.4, 0.62, d, size=13, color=C_SLATE, valign=MSO_ANCHOR.MIDDLE)

    # ==================== P03: 现实痛点 ====================
    s3 = prs.slides.add_slide(blank)
    add_header_footer(s3, "01 / 现实生活痛点", "源于计算机专业一线的五大真实学习与实验困境", 3)
    add_rect(s3, 0.65, 1.75, 5.55, 4.98, C_WHITE, C_BORDER, 1.0, rounded=True)
    s3.shapes.add_picture(pain_img, Inches(0.82), Inches(2.05), width=Inches(5.2))

    pains = [
        ("1. 知识高度碎片化", "PPT、代码与报错截图散落各处，“收藏即学会”，考前难以串联拓扑脉络。", C_BLUE),
        ("2. 报告排版机械内耗", "调通代码仅 30 分钟，整理原理、截图与 Word 格式却常耗 1.5~2 小时。", C_RED),
        ("3. 通用 AI 幻觉与代写风险", "脱离本校课纲与实验源码，“一键生成全文”易诱发学术不端。", C_AMBER),
        ("4. Debug 经验易流失", "段错误、信号量死锁等踩坑未关联知识点复盘，同类错误反复重犯。", C_TEAL),
        ("5. 考前突击违背记忆规律", "学完 1~3 天快速遗忘，缺乏量化提醒，不知最优先该复习哪部分。", C_SLATE),
    ]
    for i, (pt, pd, pc) in enumerate(pains):
        yy = 1.75 + i * 1.01
        add_card(s3, 6.45, yy, 6.23, 0.90, pt, pd, pc, C_WHITE, 13.5, 11.2)

    # ==================== P04: 核心设计哲学与纯前端架构 ====================
    s4 = prs.slides.add_slide(blank)
    add_header_footer(s4, "02 / 产品定位与架构", "纯前端静态架构：零运维成本、个人数据隐私可控、多端即开即用", 4)
    add_rect(s4, 0.65, 1.72, 12.03, 0.95, C_NAVY, None, 0, rounded=True)
    add_text(s4, 0.9, 1.78, 11.5, 0.82,
             "核心设计哲学：不替代思考，只消灭机械整理内耗\n将「知识图谱 + 学术合规工作台 + 错题代码库 + 艾宾浩斯曲线」串成闭环，而非“代写作业生成器”。",
             size=14, bold=True, color=RGBColor(94, 234, 212), valign=MSO_ANCHOR.MIDDLE)

    # 四层架构框（左侧）
    layers = [
        ("交互视图层 (React 19 + Tailwind v4)", "知识图谱画布 · 实验工作台 · 错题代码库 · 总览与遗忘曲线 · 外观弹窗", C_BLUE, C_LIGHT_BLUE),
        ("智能解析与合规引擎 (aiEngine.ts)", "默认免 Key 本地规则/静态分析引擎  ⇄  可选 BYOK OpenAI 兼容接口", C_TEAL, C_LIGHT_TEAL),
        ("记忆与持久化引擎 (ebbinghaus.ts / storage.ts)", "7 阶遗忘衰减计算  ·  LocalStorage 自动保存  ·  JSON 备份导入导出", C_AMBER, C_LIGHT_AMBER),
        ("多形态分发层 (vite.config.ts base: './')", "GitHub Pages 线上公网网页  |  Windows 零依赖一键启动包 & 单文件 HTML", C_SLATE, C_WHITE),
    ]
    for i, (lt, ld, lc, lbg) in enumerate(layers):
        yy = 2.88 + i * 0.98
        add_rect(s4, 0.65, yy, 7.55, 0.84, lbg, lc, 1.5, rounded=True)
        add_text(s4, 0.85, yy + 0.08, 7.15, 0.32, lt, size=13, bold=True, color=lc)
        add_text(s4, 0.85, yy + 0.42, 7.15, 0.34, ld, size=11.5, color=C_NAVY)

    # 右侧三大选型原因
    reasons = [
        ("为什么不用重型后端？", "纯前端可直接托管于 GitHub Pages，零服务器费用且 24 小时稳定在线。", C_BLUE),
        ("为什么选择 LocalStorage？", "每位访客的数据与 API Key 仅存自己浏览器，零泄露风险、互不干扰。", C_TEAL),
        ("为什么做便携一键启动包？", "通过 PowerShell HttpListener 与单文件 HTML，无网或无 Node 电脑也能双击即用。", C_AMBER),
    ]
    for i, (rt, rd, rc) in enumerate(reasons):
        add_card(s4, 8.45, 2.88 + i * 1.32, 4.23, 1.18, rt, rd, rc, C_WHITE, 14, 11.8)

    # ==================== P05: 六大模块全景映射 ====================
    s5 = prs.slides.add_slide(blank)
    add_header_footer(s5, "03 / 模块架构全景", "六大协同模块精准对位现实痛点，各司其职", 5)
    mods = [
        ("1. 交互式课程知识图谱", "痛点：知识碎片化、依赖模糊\n用途：层级有向图谱 + 掌握度色条 + Markdown 一键生图 + 记忆打卡联动。\n源码：KnowledgeGraphView.tsx", C_BLUE),
        ("2. 学术合规实验工作台", "痛点：排版耗时、AI 代写风险\n用途：代码+截图双闸门拦截，梳理原理/逻辑并留白结论，导出 .md/.doc。\n源码：LabWorkbenchView.tsx", C_TEAL),
        ("3. 错题代码库与标签联动", "痛点：Debug 流失、同类错重犯\n用途：红绿 Diff 对比 + 标签云筛选 + 行内增删标签 + 一键定位图谱节点。\n源码：DebugVaultView.tsx", C_RED),
        ("4. 总览图表与艾宾浩斯曲线", "痛点：盲目突击、违背记忆规律\n用途：环形图/堆叠条/标签统计 + 7 阶衰减曲线 + 优先复习队列打卡。\n源码：ProjectOverviewView.tsx", C_AMBER),
        ("5. 个性化外观与 UI 缩放", "痛点：屏幕适配差、久看眼疲劳\n用途：5 套预设 + Canvas 压缩上传壁纸 + 全局 Ctrl+滚轮（80%~130%）缩放。\n源码：AppearanceModal.tsx", C_DARK_BLUE),
        ("6. 双引擎与便携分发", "痛点：无 Key 难用、无网不便\n用途：免 Key 本地静态引擎 + 可选 BYOK 大模型 + JSON 备份与离线包。\n源码：aiEngine.ts / pack-portable.mjs", C_SLATE),
    ]
    for i, (mt, md, mc) in enumerate(mods):
        col = i % 3
        row = i // 3
        add_card(s5, 0.65 + col * 4.1, 1.78 + row * 2.55, 3.85, 2.35, mt, md, mc, C_WHITE, 14.5, 11.5)

    # ==================== P06: 模块一 知识图谱 ====================
    s6 = prs.slides.add_slide(blank)
    add_header_footer(s6, "03.1 / 课程知识图谱", "将零散笔记转为可视拓扑网络，前置依赖与薄弱点一目了然", 6)
    add_card(s6, 0.65, 1.78, 5.8, 2.35, "设计原因与预置知识底座",
             "• 预置 3 门计算机核心课：《数据结构与算法》(10 节点)、《操作系统》(8 节点)、《计算机网络》(8 节点)\n• 按 level(0~4) 自动分列防重叠布局，绘制贝塞尔有向依赖边", C_BLUE, C_WHITE, 15, 12.2)
    add_card(s6, 0.65, 4.35, 5.8, 2.35, "Markdown 笔记一键生图引擎",
             "• 自动解析 #/##/### 标题层级、编号列表与 A -> B -> C 依赖箭头\n• 支持上传 .md/.txt 或粘贴课堂提纲，3 秒生成可交互新课程图谱", C_TEAL, C_LIGHT_TEAL, 15, 12.2)

    add_rect(s6, 6.7, 1.78, 5.98, 4.92, C_WHITE, C_BORDER, 1.0, rounded=True)
    add_text(s6, 6.95, 1.98, 5.5, 0.4, "交互体验与记忆状态联动设计", size=16, bold=True, color=C_NAVY)
    features6 = [
        ("掌握度三色视觉编码", "节点左侧色条区分 已掌握(绿) / 薄弱点(红) / 待复习(琥珀)，支持顶部「仅高亮薄弱点」。", C_BLUE),
        ("错题数量角标预警", "节点右上角红色数字徽章实时统计挂载的 Debug 错题数，悬停高亮上下游关联链路。", C_RED),
        ("右侧详情抽屉 + 记忆打卡", "展示概念摘要、核心考点、高频易错预警，并集成艾宾浩斯记忆保留率与「打卡复习」按钮。", C_TEAL),
    ]
    for i, (ft, fd, fc) in enumerate(features6):
        add_card(s6, 6.95, 2.52 + i * 1.35, 5.48, 1.18, ft, fd, fc, C_BG, 13.5, 11.5)

    # ==================== P07: 模块二 学术合规实验工作台 ====================
    s7 = prs.slides.add_slide(blank)
    add_header_footer(s7, "03.2 / 实验报告工作台", "硬性学术合规双闸门：只消除排版内耗，绝不纵容“一键代写”", 7)

    flow_steps = [
        ("① 双闸门合规校验", "硬性要求：\n• 实操代码 ≥ 20 字符\n• 终端截图或 ≥10 字日志\n不满足直接拦截警告", C_RED, C_LIGHT_RED),
        ("② 静态特征 / AI 梳理", "自动识别语言、函数定义、指针/递归/并发/Socket 结构，结合日志梳理原理与踩坑", C_BLUE, C_LIGHT_BLUE),
        ("③ 结论留白引导", "实验原理与代码拆解自动成稿，结论框刻意留出引导提示学生结合个人测试补充", C_AMBER, C_LIGHT_AMBER),
        ("④ 标准导出与沉淀", "支持在线修订，一键导出规范 Word (.doc，含截图) 或 .md；报错可一键入错题库", C_TEAL, C_LIGHT_TEAL),
    ]
    for i, (st, sd, sc, sbg) in enumerate(flow_steps):
        xx = 0.65 + i * 3.1
        add_rect(s7, xx, 1.85, 2.75, 2.85, sbg, sc, 1.8, rounded=True)
        add_text(s7, xx + 0.16, 2.02, 2.43, 0.42, st, size=14, bold=True, color=sc)
        add_text(s7, xx + 0.16, 2.55, 2.43, 1.95, sd, size=11.8, color=C_NAVY)
        if i < 3:
            add_text(s7, xx + 2.77, 3.05, 0.31, 0.45, "➔", size=18, bold=True, color=C_BLUE, align=PP_ALIGN.CENTER)

    add_card(s7, 0.65, 4.98, 5.85, 1.72, "为什么内置「一键填入演示案例」？",
             "为方便老师、评委及访客无需现写 C 语言代码和截屏即可在 1 秒内验证合规解锁效果，系统内置程序化生成的 SVG 终端截图与单链表反转实操源码。", C_NAVY)
    add_card(s7, 6.83, 4.98, 5.85, 1.72, "导出 Word (.doc) 的工程细节",
             "基于标准 A4 页边距与黑体/宋体/Consolas 等宽代码块 CSS 构建 Word HTML 文档，并将运行截图作为内联图像打包，下载后可直接打印提交。", C_TEAL)

    # ==================== P08: 模块三 错题代码库与标签 ====================
    s8 = prs.slides.add_slide(blank)
    add_header_footer(s8, "03.3 / 错题代码库与标签", "让每一次 Debug 踩坑都成为可检索、可回溯的个人数字资产", 8)
    quads = [
        ("设计动因：告别“改完就忘”",
         "• 大学生调试出的 Segmentation Fault、信号量死锁或 TCP 粘包往往改完就丢。\n• 通过集中沉淀「报错日志 + 根因复盘」，避免在期末实验和后续课程重复踩坑。", C_BLUE),
        ("核心呈现：红绿 Before/After Diff",
         "• 每张错题卡片并排展示「修复前 (Buggy)」红底代码与「修复后 (Fixed)」绿底代码。\n• 预置 4 条典型计科课程高频错误案例，开箱即看。", C_RED),
        ("多维标签筛选与行内管理",
         "• 顶部自动统计所有标签频次生成筛选云（如 #野指针 #死锁），点击即过滤。\n• 卡片内支持点 × 移除、点 + 标签 回车即时追加，弹窗内置 8 个推荐标签点选。", C_AMBER),
        ("跨模块联动：一键定位图谱节点",
         "• 每条错题在入库时精准绑定具体课程与知识图谱节点（nodeId）。\n• 点击卡片右上角「在图谱中定位」，自动跳回对应课程并高亮该薄弱节点。", C_TEAL),
    ]
    for i, (qt, qd, qc) in enumerate(quads):
        col = i % 2
        row = i // 2
        add_card(s8, 0.65 + col * 6.15, 1.80 + row * 2.52, 5.88, 2.30, qt, qd, qc, C_WHITE, 15, 12.2)

    # ==================== P09: 模块四 总览图表与艾宾浩斯遗忘曲线 ====================
    s9 = prs.slides.add_slide(blank)
    add_header_footer(s9, "03.4 / 总览图表与遗忘曲线", "用量化图表把握全局学情，按艾宾浩斯记忆周期精准提醒复习", 9)
    add_rect(s9, 0.65, 1.75, 6.45, 4.95, C_WHITE, C_BORDER, 1.0, rounded=True)
    s9.shapes.add_picture(ebb_img, Inches(0.8), Inches(1.98), width=Inches(6.15))

    add_card(s9, 7.35, 1.75, 5.33, 1.55, "数学模型与 7 阶稳定性参数",
             "公式：R(t) = e^(-t/S) × 100%（ebbinghaus.ts）\n稳定性 S = [0.6, 1.5, 3.2, 6.5, 12, 22, 40] 天\n低于 70% 触发复习预警，低于 55% 标红急需复习。", C_BLUE, C_LIGHT_BLUE, 14, 11.5)
    add_card(s9, 7.35, 3.48, 5.33, 1.52, "全站学习图表总览",
             "• 全站知识掌握比例 SVG 环形图 + 薄弱点快捷跳转胶囊\n• 各课程掌握度堆叠进度条（含错题数统计）\n• 高频错题标签分布条形图", C_TEAL, C_WHITE, 14, 11.5)
    add_card(s9, 7.35, 5.18, 5.33, 1.52, "今日优先复习队列与打卡闭环",
             "按保留率从低到高自动排序 Top 6 最易遗忘知识点，点击「打卡」立即推进记忆周期，保留率实时回升至 100% 并重绘散点。", C_AMBER, C_WHITE, 14, 11.5)

    # ==================== P10: 模块五与模块六 ====================
    s10 = prs.slides.add_slide(blank)
    add_header_footer(s10, "03.5 / 外观缩放与便携分发", "兼顾大屏/笔记本视觉体验与“无网免环境”分发需求", 10)

    add_rect(s10, 0.65, 1.78, 5.85, 4.92, C_WHITE, C_BORDER, 1.0, rounded=True)
    add_rect(s10, 0.65, 1.78, 5.85, 0.62, C_BLUE)
    add_text(s10, 0.88, 1.86, 5.4, 0.45, "模块五：自定义背景与全局 UI 缩放", size=16, bold=True, color=C_WHITE)
    add_text(s10, 0.9, 2.58, 5.35, 3.9,
             "• 5 套精选主题背景：极简科技灰、极光蓝青、护眼薄荷、暖纸书卷、深海暗夜。\n\n"
             "• 自定义图片与防超限压缩：支持本地传图或 URL，离屏 Canvas 自动等比压缩至 1600px (JPEG 0.78)，并支持调节遮罩透明度 (25%~92%) 与背景模糊度 (0~16px)。\n\n"
             "• 全局 Ctrl + 滚轮缩放：动态调整根 html font-size (80%~130%)，全站 rem 等比无损缩放。",
             size=12.2, color=C_SLATE)

    add_rect(s10, 6.83, 1.78, 5.85, 4.92, C_WHITE, C_BORDER, 1.0, rounded=True)
    add_rect(s10, 6.83, 1.78, 5.85, 0.62, C_TEAL)
    add_text(s10, 7.06, 1.86, 5.4, 0.45, "模块六：双引擎机制与便携启动包", size=16, bold=True, color=C_WHITE)
    add_text(s10, 7.08, 2.58, 5.35, 3.9,
             "• 双模式智能引擎：默认免 API Key 运行本地规则引擎；亦支持在「配置」中接入 DeepSeek / 硅基流动 / OpenAI 兼容接口（Key 仅存浏览器本地）。\n\n"
             "• JSON 数据迁移：随时导出/导入完整学习状态与重置演示数据。\n\n"
             "• Windows 零依赖一键启动包（npm run pack）：内含纯原生 PowerShell 静态服务 (.bat) 与单文件离线 HTML，无需安装 Node.js 即可运行。",
             size=12.2, color=C_SLATE)

    # ==================== P11: AI 工具使用与人机协作声明 ====================
    s11 = prs.slides.add_slide(blank)
    add_header_footer(s11, "04 / AI 辅助开发声明", "如实标明开发中所使用的 AI 工具与人类开发者的主导责任", 11)

    add_rect(s11, 0.65, 1.78, 5.85, 4.92, C_WHITE, C_BORDER, 1.0, rounded=True)
    add_rect(s11, 0.65, 1.78, 5.85, 0.58, C_DARK_BLUE)
    add_text(s11, 0.88, 1.85, 5.4, 0.44, "开发全周期工具：Google Antigravity (Gemini)", size=15, bold=True, color=C_WHITE)
    add_text(s11, 0.9, 2.55, 5.35, 3.95,
             "• 工程编码辅助：协助编写 React + TypeScript 组件骨架、Tailwind v4 样式及艾宾浩斯曲线公式实现。\n\n"
             "• 脚本与自动化测试：辅助编写 Windows 便携启动脚本（pack-portable.mjs）、设计文档生成脚本，并使用内置浏览器工具执行端到端点击验收。\n\n"
             "• 人类主导把关：开发者本人全程主导痛点提炼、去小程序化架构选型、合规与遗忘曲线需求审定、GitHub 建仓授权与最终逐页核验。",
             size=12.2, color=C_SLATE)

    add_rect(s11, 6.83, 1.78, 5.85, 4.92, C_WHITE, C_BORDER, 1.0, rounded=True)
    add_rect(s11, 6.83, 1.78, 5.85, 0.58, C_TEAL)
    add_text(s11, 7.06, 1.85, 5.4, 0.44, "产品运行时可选：外部大模型 API (BYOK)", size=15, bold=True, color=C_WHITE)
    add_text(s11, 7.08, 2.55, 5.35, 3.95,
             "• 支持接口类型：DeepSeek、硅基流动 (SiliconFlow) 及任意 OpenAI 兼容接口。\n\n"
             "• 严格隐私边界：仅当用户在页面右上角主动填写个人 API Key 并开启时，才由浏览器前端直连请求深度解析。\n\n"
             "• 零依赖兜底机制：不填写任何外部 API Key 时，默认内置的本地解析与代码静态分析引擎即可独立完成所有功能演示。",
             size=12.2, color=C_SLATE)

    # ==================== P12: 开源部署成果与演进规划 ====================
    s12 = prs.slides.add_slide(blank)
    add_header_footer(s12, "05 / 开源成果与展望", "已完整开源至 GitHub 并上线公网网页，持续迭代理工科学习生态", 12)

    add_rect(s12, 0.65, 1.78, 5.55, 4.92, C_NAVY, None, 0, rounded=True)
    add_text(s12, 0.95, 2.05, 4.95, 0.45, "当前已交付成果汇总", size=17, bold=True, color=RGBColor(94, 234, 212))
    add_text(s12, 0.95, 2.65, 4.95, 3.8,
             "✓ MIT 协议开源仓库（含 LICENSE、完整 README）\n   github.com/chaliang250-ops/mindgraph-lab\n\n"
             "✓ GitHub Actions 自动部署公网网页\n   chaliang250-ops.github.io/mindgraph-lab/\n\n"
             "✓ Windows 零依赖便携启动包 (.zip & 单文件 HTML)\n\n"
             "✓ 配套文档：项目设计说明文档 & 3 分钟内展示演讲稿",
             size=12.8, color=C_WHITE, line_space=1.3)

    roadmap = [
        ("Phase 1（已完成）· 纯前端开源与闭环验证", "上线 6 大核心模块、GitHub Pages 自动部署及 Windows 本地便携包，实现零门槛使用。", C_BLUE),
        ("Phase 2（演进规划）· 多端云同步与账号体系", "可选接入 Supabase 免费云数据库与 GitHub OAuth 登录，将 localStorage 升级为跨设备实时同步。", C_TEAL),
        ("Phase 3（生态愿景）· 高校专业课图谱模板共创", "开放课程图谱 JSON 模板共享社区，覆盖更多理工科实验课程与竞赛备考场景。", C_AMBER),
    ]
    for i, (rt, rd, rc) in enumerate(roadmap):
        add_card(s12, 6.45, 1.78 + i * 1.68, 6.23, 1.50, rt, rd, rc, C_WHITE, 14.5, 12.2)

    prs.save(PPTX_PATH)
    print("Saved Design PPTX:", PPTX_PATH)


if __name__ == "__main__":
    build_design_ppt()
