import type { AiConfig, CourseGraph, DebugEntry, UiPreferences } from '../types';

export const DEFAULT_AI_CONFIG: AiConfig = {
  enabled: false,
  baseUrl: 'https://api.deepseek.com/v1',
  apiKey: '',
  model: 'deepseek-chat',
};

export const DEFAULT_UI_PREFERENCES: UiPreferences = {
  uiScale: 1,
  themeMode: 'light',
  bgPreset: 'slate',
  customBgUrl: '',
  bgOverlayOpacity: 0.72,
  bgBlur: 4,
};

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

const RAW_COURSES: CourseGraph[] = [
  {
    id: 'ds',
    name: '数据结构与算法',
    code: 'CS201',
    description: '涵盖线性表、栈队列、树与二叉树、图论最短路径及哈希查找等核心本科专业课脉络。',
    updatedAt: '2026-11-27',
    nodes: [
      {
        id: 'ds-pointer',
        label: '指针与内存模型',
        chapter: '第1章 预备基础',
        level: 0,
        summary: '理解栈区与堆区内存分配、指针解引用及结构体自引用，是掌握链式结构的根基。',
        keyPoints: ['malloc/free 成对管理堆内存', '二级指针修改头指针地址', '野指针与悬空指针置 NULL 规范'],
        commonPitfalls: ['未判空直接解引用导致 Segmentation Fault', '释放节点后仍访问 p->next'],
        mastery: 'mastered',
      },
      {
        id: 'ds-seqlist',
        label: '顺序表',
        chapter: '第2章 线性表',
        level: 1,
        summary: '基于连续内存数组实现随机存取，适合读多写少场景，插入删除需移动元素。',
        keyPoints: ['O(1) 随机访问', '动态扩容倍增策略', '插入删除平均移动 n/2 个元素'],
        commonPitfalls: ['数组下标越界或 length 与 capacity 混淆', '边界条件 i=0 与 i=length 未单独检验'],
        mastery: 'mastered',
      },
      {
        id: 'ds-linkedlist',
        label: '单链表与双链表',
        chapter: '第2章 线性表',
        level: 1,
        summary: '通过指针域串联离散节点，无需连续内存，头插/尾插与原地反转是高频考点。',
        keyPoints: ['带头结点哨兵统一边界逻辑', '三指针迭代实现原地反转', '快慢指针检测环与定位中点'],
        commonPitfalls: ['尾插时未将新节点 next 置 NULL 形成野指针', '断链前忘记保存后继节点指针'],
        mastery: 'weak',
      },
      {
        id: 'ds-stack-queue',
        label: '栈与队列',
        chapter: '第3章 受限线性表',
        level: 2,
        summary: 'LIFO 与 FIFO 两种受限访问策略，支撑表达式求值、括号匹配与层序遍历。',
        keyPoints: ['循环队列 (rear+1)%M == front 判满', '单调栈求解最近更大元素', '双端队列滑动窗口最值'],
        commonPitfalls: ['循环队列取模忘加容量导致假溢出', '空栈 pop 未做前置检查'],
        mastery: 'mastered',
      },
      {
        id: 'ds-recursion',
        label: '递归与分治',
        chapter: '第4章 算法思想',
        level: 2,
        summary: '将原问题拆解为规模更小的同类子问题，借助系统调用栈回溯合并结果。',
        keyPoints: ['明确递归出口 Base Case', '归并排序与快速排序分治模型', '递归树与主定理分析时间复杂度'],
        commonPitfalls: ['缺少空节点或 n<=1 边界条件导致栈溢出', '快排基准选择不当退化至 O(n^2)'],
        mastery: 'review',
      },
      {
        id: 'ds-btree',
        label: '二叉树与遍历',
        chapter: '第5章 树形结构',
        level: 3,
        summary: '每个节点最多两个子树，前中后序递归/迭代遍历及层序 BFS 是树类题核心骨架。',
        keyPoints: ['前序+中序唯一确定二叉树', '队列辅助层序遍历', '递归求树高与节点总数'],
        commonPitfalls: ['访问 node.left 前未判断 node 是否为空', '后序非递归遍历右子树回溯时机判断失误'],
        mastery: 'weak',
      },
      {
        id: 'ds-bst',
        label: '二叉搜索树 (BST)',
        chapter: '第5章 查找树',
        level: 4,
        summary: '满足左小右大性质的二叉树，中序遍历有序；AVL/红黑树通过旋转维持平衡。',
        keyPoints: ['中序遍历严格递增', '删除双子节点时用右子树最小节点替代', 'LL/RR/LR/RL 四种平衡旋转'],
        commonPitfalls: ['误以为任意形态 BST 查找都是 O(log n)', '删除根节点时未更新父指针引用'],
        mastery: 'review',
      },
      {
        id: 'ds-graph-rep',
        label: '图的存储与遍历',
        chapter: '第6章 图论基础',
        level: 3,
        summary: '使用邻接矩阵或邻接表表达多对多关系，通过 DFS 与 BFS 实现连通性探索。',
        keyPoints: ['稀疏图用邻接表节省 O(V+E) 空间', 'visited 数组防止有环图死循环', '拓扑排序检测有向无环图 DAG'],
        commonPitfalls: ['无向图加边只加了单向边', '入队时未立即标记 visited 导致重复入队'],
        mastery: 'mastered',
      },
      {
        id: 'ds-dijkstra',
        label: '最短路径 Dijkstra',
        chapter: '第6章 图论进阶',
        level: 4,
        summary: '基于贪心与优先队列求解非负权图单源最短路径，是路径规划经典算法。',
        keyPoints: ['dist 数组松弛操作', '小根堆优化至 O((V+E)log V)', '仅适用于非负边权'],
        commonPitfalls: ['存在负权边仍使用 Dijkstra 导致结果错误', '堆中旧距离条目未跳过导致冗余松弛'],
        mastery: 'weak',
      },
      {
        id: 'ds-hash',
        label: '哈希表',
        chapter: '第7章 高效查找',
        level: 4,
        summary: '通过散列函数将键映射到桶位置，实现均摊 O(1) 增删改查，需妥善处理冲突。',
        keyPoints: ['拉链法 vs 开放定址法冲突解决', '装填因子 α 阈值触发 Rehash', '常用去重与两数之和加速'],
        commonPitfalls: ['自定义对象未同步重写 hash 与 equals', '开放定址删除直接置空截断探测链'],
        mastery: 'mastered',
      },
    ],
    edges: [
      { id: 'e-ds-1', source: 'ds-pointer', target: 'ds-seqlist', relation: '数组基址' },
      { id: 'e-ds-2', source: 'ds-pointer', target: 'ds-linkedlist', relation: '核心前置' },
      { id: 'e-ds-3', source: 'ds-seqlist', target: 'ds-stack-queue', relation: '顺序实现' },
      { id: 'e-ds-4', source: 'ds-linkedlist', target: 'ds-stack-queue', relation: '链式实现' },
      { id: 'e-ds-5', source: 'ds-stack-queue', target: 'ds-recursion', relation: '调用栈原理' },
      { id: 'e-ds-6', source: 'ds-recursion', target: 'ds-btree', relation: '分治遍历' },
      { id: 'e-ds-7', source: 'ds-stack-queue', target: 'ds-graph-rep', relation: 'BFS 队列' },
      { id: 'e-ds-8', source: 'ds-btree', target: 'ds-bst', relation: '有序特化' },
      { id: 'e-ds-9', source: 'ds-graph-rep', target: 'ds-dijkstra', relation: '邻接表输入' },
      { id: 'e-ds-10', source: 'ds-seqlist', target: 'ds-hash', relation: '桶数组存储' },
    ],
  },
  {
    id: 'os',
    name: '操作系统',
    code: 'CS301',
    description: '剖析进程线程并发同步、死锁预防与虚拟内存分页调度等系统底层机制。',
    updatedAt: '2026-11-27',
    nodes: [
      {
        id: 'os-proc',
        label: '进程与线程',
        chapter: '第2章 进程管理',
        level: 0,
        summary: '进程是资源分配的基本单位，线程是 CPU 调度的基本单位，同进程线程共享地址空间。',
        keyPoints: ['PCB 控制块结构', '三态/五态状态转换', '线程共享堆与全局变量、独享栈与寄存器'],
        commonPitfalls: ['混淆并发（逻辑同时）与并行（物理同时）', '僵尸进程未 wait 回收导致 PID 耗尽'],
        mastery: 'mastered',
      },
      {
        id: 'os-ctx',
        label: '上下文切换',
        chapter: '第2章 内核调度',
        level: 1,
        summary: '保存当前任务寄存器与程序计数器至 PCB/TCB，并恢复下一任务执行现场。',
        keyPoints: ['用户态与内核态切换开销', 'TLB 快表刷新代价', '进程切换比线程切换多页表切换开销'],
        commonPitfalls: ['高频线程创建销毁导致切换时间大于业务耗时'],
        mastery: 'mastered',
      },
      {
        id: 'os-sched',
        label: 'CPU 调度算法',
        chapter: '第2章 处理机调度',
        level: 2,
        summary: '权衡吞吐量、周转时间与响应时间，常见有 FCFS、SJF、时间片轮转与多级反馈队列。',
        keyPoints: ['平均带权周转时间计算', 'SJF 理论平均等待最短但可能饥饿', 'MLFQ 兼顾交互与长任务'],
        commonPitfalls: ['计算带权周转时间时误用等待时间代替周转时间'],
        mastery: 'review',
      },
      {
        id: 'os-mutex',
        label: '临界区与互斥',
        chapter: '第3章 并发同步',
        level: 1,
        summary: '确保同一时刻至多一个执行流进入共享资源访问区，避免竞态条件 (Race Condition)。',
        keyPoints: ['空闲让进、忙则等待、有限等待、让权等待', '原子指令 CAS / TestAndSet', '自旋锁 vs 互斥锁适用场景'],
        commonPitfalls: ['在多核下仅用普通 bool 标志位做锁导致数据竞争'],
        mastery: 'mastered',
      },
      {
        id: 'os-sem',
        label: '信号量与 PV 操作',
        chapter: '第3章 经典同步',
        level: 2,
        summary: 'Dijkstra 提出的原子 P(wait) / V(signal) 原语，解决生产者-消费者与读者-写者问题。',
        keyPoints: ['同步信号量与互斥信号量配合', '先申请资源信号量、再申请互斥锁', 'S<0 时绝对值表示阻塞队列长度'],
        commonPitfalls: ['P(mutex) 与 P(empty) 顺序颠倒引发死锁', '忘记 V 操作导致永久阻塞'],
        mastery: 'weak',
      },
      {
        id: 'os-deadlock',
        label: '死锁与银行家算法',
        chapter: '第3章 死锁处理',
        level: 3,
        summary: '多进程互相等待对方持有的不可剥夺资源而陷入僵局，银行家算法在分配前做安全性检查。',
        keyPoints: ['四大必要条件：互斥/占有且等待/不剥夺/循环等待', '按序加锁破坏循环等待', 'Work 与 Need 矩阵求安全序列'],
        commonPitfalls: ['银行家算法误用 Max 矩阵代替 Need 矩阵做比对'],
        mastery: 'weak',
      },
      {
        id: 'os-paging',
        label: '分页内存管理',
        chapter: '第4章 内存管理',
        level: 2,
        summary: '将逻辑地址空间与物理内存拆分为等长页与页框，通过页表与 MMU 完成地址翻译。',
        keyPoints: ['页号 = 逻辑地址 / 页大小；页内偏移取余', 'TLB 快表命中率与有效访问时间计算', '多级页表压缩连续内存占用'],
        commonPitfalls: ['忽略块表未命中时需访问两次物理内存'],
        mastery: 'review',
      },
      {
        id: 'os-vm',
        label: '虚拟内存与缺页置换',
        chapter: '第4章 虚拟存储',
        level: 3,
        summary: '利用局部性原理实现请求调页，常用 OPT、FIFO、LRU 与 Clock 页面置换算法。',
        keyPoints: ['缺页中断属于内中断（异常）', 'Belady 异常仅存在于 FIFO', '工作集模型防止系统颠簸 (Thrashing)'],
        commonPitfalls: ['统计缺页次数时漏算初始空页框装入前几页'],
        mastery: 'mastered',
      },
    ],
    edges: [
      { id: 'e-os-1', source: 'os-proc', target: 'os-ctx', relation: 'PCB 保存' },
      { id: 'e-os-2', source: 'os-ctx', target: 'os-sched', relation: '切换载体' },
      { id: 'e-os-3', source: 'os-proc', target: 'os-mutex', relation: '并发竞争' },
      { id: 'e-os-4', source: 'os-mutex', target: 'os-sem', relation: '原语封装' },
      { id: 'e-os-5', source: 'os-sem', target: 'os-deadlock', relation: '加锁顺序不当' },
      { id: 'e-os-6', source: 'os-proc', target: 'os-paging', relation: '独立页表' },
      { id: 'e-os-7', source: 'os-paging', target: 'os-vm', relation: '请求调页扩展' },
    ],
  },
  {
    id: 'net',
    name: '计算机网络',
    code: 'CS305',
    description: '自底向上贯通网络分层模型、IP 路由转发、TCP 可靠传输机制到 HTTP 应用层与 Socket 实践。',
    updatedAt: '2026-11-27',
    nodes: [
      {
        id: 'net-layer',
        label: 'TCP/IP 五层体系',
        chapter: '第1章 体系结构',
        level: 0,
        summary: '物理层、链路层、网络层、传输层与应用层各司其职，通过封装与解封装完成端到端通信。',
        keyPoints: ['帧 / IP 数据报 / TCP 段各层 PDU 名称', '协议栈逐层加首部与 CRC 校验', '端到端 vs 点对点通信差异'],
        commonPitfalls: ['把交换机工作层级误当成网络层'],
        mastery: 'mastered',
      },
      {
        id: 'net-ip',
        label: 'IP 编址与子网划分',
        chapter: '第4章 网络层',
        level: 1,
        summary: '使用 CIDR 无分类编址（如 /24）与子网掩码划分网络号与主机号，实现路由聚合。',
        keyPoints: ['主机号全0为网络地址，全1为广播地址', '可用主机数 = 2^(32-n) - 2', '最长前缀匹配原则'],
        commonPitfalls: ['计算可用 IP 数时忘记减去网络号和广播号两个地址'],
        mastery: 'review',
      },
      {
        id: 'net-arp',
        label: 'ARP 与路由转发',
        chapter: '第4章 跨网传输',
        level: 2,
        summary: 'ARP 通过局域网广播解析目标/网关 IP 对应的 MAC 地址，路由器依据转发表逐跳转发。',
        keyPoints: ['同网段直接 ARP 目标主机，跨网段 ARP 默认网关', '转发过程中源/目 IP 不变，源/目 MAC 逐跳变化', 'TTL 每经一跳减 1 防环'],
        commonPitfalls: ['误以为跨越路由器时目标 MAC 保持终点的网卡地址'],
        mastery: 'mastered',
      },
      {
        id: 'net-tcp-hs',
        label: 'TCP 三次握手与四次挥手',
        chapter: '第5章 传输层',
        level: 2,
        summary: '通过 SYN/ACK 序列号同步建立全双工可靠连接，四次挥手及 TIME_WAIT 确保报文消散。',
        keyPoints: ['为什么是三次而不是两次：防止失效连接请求报文', 'TIME_WAIT 等待 2MSL 原因', 'SYN Flood 攻击与半连接队列'],
        commonPitfalls: ['忽略服务器大量 TIME_WAIT 对本地端口耗尽的影响'],
        mastery: 'weak',
      },
      {
        id: 'net-tcp-cc',
        label: '流量与拥塞控制',
        chapter: '第5章 TCP 机制',
        level: 3,
        summary: '滑动窗口 rwnd 控制接收端缓冲不溢出，cwnd 通过慢开始、拥塞避免与快恢复感知网络拥堵。',
        keyPoints: ['发送窗口 = min(rwnd, cwnd)', '收到 3 个冗余 ACK 触发快重传与快恢复', '超时重传直接 cwnd 归 1 并减半 ssthresh'],
        commonPitfalls: ['混淆“超时重传”与“3次重复ACK”后的 ssthresh/cwnd 变化公式'],
        mastery: 'weak',
      },
      {
        id: 'net-dns',
        label: 'DNS 域名解析',
        chapter: '第6章 应用层',
        level: 3,
        summary: '分布式分层域名系统将人类可读域名翻译为 IP，通常基于 UDP 53 端口加速查询。',
        keyPoints: ['本地缓存 → 根 → 顶级域 → 权威 DNS', '递归查询 vs 迭代查询', 'A / CNAME / MX 记录类型'],
        commonPitfalls: ['误以为 DNS 仅使用 UDP（区域传送与大响应报文会用 TCP）'],
        mastery: 'mastered',
      },
      {
        id: 'net-http',
        label: 'HTTP 与 HTTPS',
        chapter: '第6章 Web 协议',
        level: 3,
        summary: '无状态应用层超文本协议；HTTPS 在 TCP 与 HTTP 间引入 TLS，结合非对称协商与对称加密。',
        keyPoints: ['HTTP/1.1 持久连接 vs HTTP/2 多路复用', '常见状态码 301/302/401/403/502', 'CA 证书链验证防止中间人攻击'],
        commonPitfalls: ['误以为 HTTPS 全程都用 RSA 非对称加密传输正文数据'],
        mastery: 'mastered',
      },
      {
        id: 'net-socket',
        label: 'Socket 编程与粘包',
        chapter: '第6章 实验实践',
        level: 4,
        summary: '通过 socket/bind/listen/accept/recv 系统调用编写网络程序，需处理 TCP 字节流边界。',
        keyPoints: ['TCP 面向字节流无消息边界，UDP 面向报文', '定长头+长度字段解决粘包/半包', 'select/epoll IO 多路复用模型'],
        commonPitfalls: ['假设一次 send() 必然对应对端一次 recv() 收全'],
        mastery: 'weak',
      },
    ],
    edges: [
      { id: 'e-net-1', source: 'net-layer', target: 'net-ip', relation: '网络层核心' },
      { id: 'e-net-2', source: 'net-ip', target: 'net-arp', relation: '跨网寻址' },
      { id: 'e-net-3', source: 'net-layer', target: 'net-tcp-hs', relation: '传输层可靠连接' },
      { id: 'e-net-4', source: 'net-tcp-hs', target: 'net-tcp-cc', relation: '连接后传输调控' },
      { id: 'e-net-5', source: 'net-tcp-hs', target: 'net-http', relation: '承载协议' },
      { id: 'e-net-6', source: 'net-ip', target: 'net-dns', relation: '域名到 IP' },
      { id: 'e-net-7', source: 'net-tcp-cc', target: 'net-socket', relation: '字节流缓冲实践' },
    ],
  },
];

export const INITIAL_COURSES: CourseGraph[] = RAW_COURSES.map((course, cIdx) => ({
  ...course,
  nodes: course.nodes.map((node, nIdx) => {
    const seed = cIdx * 7 + nIdx;
    if (node.mastery === 'weak') {
      return {
        ...node,
        reviewStage: seed % 2,
        lastReviewedAt: daysAgoIso(1.1 + (seed % 4) * 0.45),
      };
    }
    if (node.mastery === 'review') {
      return {
        ...node,
        reviewStage: 2,
        lastReviewedAt: daysAgoIso(1.8 + (seed % 3) * 0.65),
      };
    }
    return {
      ...node,
      reviewStage: 4 + (seed % 2),
      lastReviewedAt: daysAgoIso(0.5 + (seed % 5) * 0.75),
    };
  }),
}));

export const INITIAL_DEBUG_ENTRIES: DebugEntry[] = [
  {
    id: 'dbg-1',
    courseId: 'ds',
    nodeId: 'ds-linkedlist',
    title: '单链表尾插法忘记将新节点 next 置 NULL 引发段错误',
    errorMessage: 'Segmentation fault (core dumped) at traverseList() -> cur->data',
    rootCause: 'malloc 分配的堆内存不会自动清零，新节点 tail->next 残留脏地址，遍历链表时循环未在尾部终止并解引用了非法地址。',
    language: 'C',
    beforeCode: `Node* node = (Node*)malloc(sizeof(Node));
node->data = val;
// 缺陷：未初始化 node->next = NULL
tail->next = node;
tail = node;`,
    afterCode: `Node* node = (Node*)malloc(sizeof(Node));
if (!node) return;
node->data = val;
node->next = NULL; // 显式封尾，杜绝野指针
tail->next = node;
tail = node;`,
    tags: ['单链表', '野指针', 'Segmentation Fault'],
    createdAt: '2026-11-20 21:40',
  },
  {
    id: 'dbg-2',
    courseId: 'ds',
    nodeId: 'ds-btree',
    title: '二叉树递归求深度遗漏空节点出口抛出 AttributeError',
    errorMessage: "AttributeError: 'NoneType' object has no attribute 'left'",
    rootCause: '叶子节点的左右孩子均为 None，递归函数只判断了 node.left is None 而没有在函数入口统一处理 root is None。',
    language: 'Python',
    beforeCode: `def max_depth(root):
    # 缺陷：当初始树为空或传入 None 子节点时直接崩掉
    return 1 + max(max_depth(root.left), max_depth(root.right))`,
    afterCode: `def max_depth(root):
    if root is None:
        return 0
    return 1 + max(max_depth(root.left), max_depth(root.right))`,
    tags: ['二叉树', '递归出口', 'Python'],
    createdAt: '2026-11-22 15:18',
  },
  {
    id: 'dbg-3',
    courseId: 'os',
    nodeId: 'os-sem',
    title: '生产者-消费者实验 PV 顺序写反导致双线程卡死死锁',
    errorMessage: '[Hung] Producer & Consumer threads blocked indefinitely after buffer full',
    rootCause: '生产者先执行 P(mutex) 持有互斥锁后再等待 P(empty)，当缓冲区满时生产者阻塞并锁死 mutex，导致消费者无法进入缓冲区释放空间。',
    language: 'C',
    beforeCode: `// 生产者线程（错误顺序）
sem_wait(&mutex);
sem_wait(&empty); // 缓冲满时持锁挂起，消费者进不去！
put_item(item);
sem_post(&mutex);
sem_post(&full);`,
    afterCode: `// 生产者线程（先申请资源信号量，再申请互斥锁）
sem_wait(&empty);
sem_wait(&mutex);
put_item(item);
sem_post(&mutex);
sem_post(&full);`,
    tags: ['信号量', 'PV操作', '死锁'],
    createdAt: '2026-11-24 19:05',
  },
  {
    id: 'dbg-4',
    courseId: 'net',
    nodeId: 'net-socket',
    title: 'TCP Socket 连续发包出现 JSON 粘包解析失败',
    errorMessage: 'json.decoder.JSONDecodeError: Extra data: line 1 column 42',
    rootCause: 'TCP 是无边界字节流，客户端连续两次 send() 被内核合并成一段到达服务端 recv(1024)，单次读取拼接了两条 JSON。',
    language: 'Python',
    beforeCode: `# 服务端直接对 recv 结果反序列化
raw = conn.recv(1024).decode('utf-8')
payload = json.loads(raw) # 粘包时包含两个 JSON 直接报错`,
    afterCode: `# 4字节大端长度头 + 精确分帧读取
header = recv_exact(conn, 4)
body_len = struct.unpack('!I', header)[0]
raw = recv_exact(conn, body_len).decode('utf-8')
payload = json.loads(raw)`,
    tags: ['Socket', 'TCP粘包', '协议分帧'],
    createdAt: '2026-11-25 22:10',
  },
];

// 生成清晰的嵌入式 SVG 终端运行结果截图（离线可用、不依赖 Canvas API）
function createDemoTerminalSvgDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="320" viewBox="0 0 760 320">
  <rect width="760" height="320" rx="12" fill="#0f172a"/>
  <rect width="760" height="36" rx="12" fill="#1e293b"/>
  <circle cx="22" cy="18" r="6" fill="#ef4444"/>
  <circle cx="42" cy="18" r="6" fill="#f59e0b"/>
  <circle cx="62" cy="18" r="6" fill="#10b981"/>
  <text x="90" y="23" fill="#94a3b8" font-family="Consolas, monospace" font-size="13">MINGW64 /e/cs201-lab/reverse_list.exe</text>
  <text x="24" y="72" fill="#38bdf8" font-family="Consolas, monospace" font-size="14">$ gcc -Wall -O2 reverse_list.c -o reverse_list.exe &amp;&amp; ./reverse_list.exe</text>
  <text x="24" y="106" fill="#e2e8f0" font-family="Consolas, monospace" font-size="14">[Test 1] Input LinkedList  : 10 -&gt; 20 -&gt; 30 -&gt; 40 -&gt; 50 -&gt; NULL</text>
  <text x="24" y="138" fill="#4ade80" font-family="Consolas, monospace" font-size="14">[Test 1] Reversed Output   : 50 -&gt; 40 -&gt; 30 -&gt; 20 -&gt; 10 -&gt; NULL</text>
  <text x="24" y="170" fill="#e2e8f0" font-family="Consolas, monospace" font-size="14">[Test 2] Edge Case (Empty) : NULL -&gt; NULL (PASS)</text>
  <text x="24" y="202" fill="#e2e8f0" font-family="Consolas, monospace" font-size="14">[Test 3] Edge Case (Single): 99 -&gt; NULL -&gt; 99 -&gt; NULL (PASS)</text>
  <text x="24" y="242" fill="#fbbf24" font-family="Consolas, monospace" font-size="14">Memory Check: All 6 allocated nodes freed safely (0 leaks).</text>
  <text x="24" y="280" fill="#2dd4bf" font-family="Consolas, monospace" font-size="14">Process exited with code 0 in 0.012s</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const DEMO_LAB_SAMPLE = {
  courseId: 'ds',
  title: '实验二：单链表原地反转与内存安全释放',
  objective: '掌握单链表的头插/三指针迭代反转算法，验证 O(1) 辅助空间复杂度，并排查空表/单节点边界指针错误。',
  language: 'C',
  code: `#include <stdio.h>
#include <stdlib.h>

typedef struct Node {
    int data;
    struct Node* next;
} Node;

// 三指针迭代原地反转单链表，空间复杂度 O(1)
Node* reverseList(Node* head) {
    Node* prev = NULL;
    Node* curr = head;
    while (curr != NULL) {
        Node* nextTemp = curr->next; // 先暂存后继节点，防止断链
        curr->next = prev;           // 指针反向
        prev = curr;
        curr = nextTemp;
    }
    return prev;
}

void printList(Node* head) {
    Node* p = head;
    while (p != NULL) {
        printf("%d -> ", p->data);
        p = p->next;
    }
    printf("NULL\\n");
}

void freeList(Node* head) {
    while (head != NULL) {
        Node* tmp = head;
        head = head->next;
        free(tmp);
    }
}`,
  terminalOutput: `$ gcc -Wall -O2 reverse_list.c -o reverse_list.exe && ./reverse_list.exe
[Test 1] Input LinkedList  : 10 -> 20 -> 30 -> 40 -> 50 -> NULL
[Test 1] Reversed Output   : 50 -> 40 -> 30 -> 20 -> 10 -> NULL
[Test 2] Edge Case (Empty) : NULL -> NULL (PASS)
[Test 3] Edge Case (Single): 99 -> NULL -> 99 -> NULL (PASS)
Memory Check: All 6 allocated nodes freed safely (0 leaks).
Process exited with code 0 in 0.012s`,
  screenshotDataUrl: createDemoTerminalSvgDataUrl(),
};
