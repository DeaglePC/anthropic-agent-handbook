# 用 Claude 3.5 Sonnet 刷新 SWE-bench Verified 纪录：极简 Agent 脚手架与工具防错设计

> **原文来源**：[Raising the bar on SWE-bench Verified with Claude 3.5 Sonnet](https://www.anthropic.com/research/swe-bench-sonnet)  
> **发布日期**：2025-01-06 · **版权归属**：Anthropic, PBC  
> **收录说明**：本译文基于 Anthropic 官方公开文章完整精译，供中英双语工程研习使用。英文原文版权归 Anthropic, PBC 所有。

---

[SWE-bench](https://www.swebench.com/) 是一项用于衡量 AI 模型完成真实软件工程任务能力的评估基准。具体而言，它测试模型能否解决来自热门开源 Python 仓库的真实 GitHub Issue。对于基准中的每一道任务，AI 模型都会获得一个已配置好的 Python 运行环境，以及该仓库在问题被修复前一刻的本地代码检出副本（checkout）。模型需要自主理解代码、实施修改并运行测试，然后提交最终的修复方案。

每份提交方案都会使用当初关闭该 GitHub Issue 的 Pull Request 中自带的真实单元测试进行评分。这能够直接检验 AI 模型是否真正实现了与原始 PR 人类作者一致的功能目标。

SWE-bench 并非孤立地评测单个 AI 模型，而是在评测一整套完整的「Agent」系统。在这一语境下，「Agent」指的是 AI 模型与其外围软件脚手架（scaffolding）的结合体。这套脚手架负责构造输入给模型的提示词、解析模型输出以执行具体操作，并管理整个交互循环——将模型上一步动作的执行结果不断回填到下一轮提示词中。即便底层使用完全相同的 AI 模型，仅靠脚手架的差异，Agent 在 SWE-bench 上的表现也可能大相径庭。

市面上针对大语言模型编程能力的基准测试为数众多，但 SWE-bench 之所以广受青睐，主要基于以下三个原因：

1. 它采用源自实际开源项目的真实工程任务，而非算法竞赛题或面试刷题式题目；
2. 该基准尚未饱和——仍有充足的提升空间。截至本文撰写之时，尚未有任何模型在 SWE-bench Verified 上突破 50% 的解决率（不过更新后的 Claude 3.5 Sonnet 已经达到了 49%）；
3. 它衡量的是整个「Agent」系统，而非孤立的模型本身。许多开源开发者与初创团队围绕同一款底层模型不断优化脚手架，已经取得了非常可观的性能提升。

需要注意的是，原始 SWE-bench 数据集中包含一部分脱离 GitHub Issue 外部上下文便无法解决的任务（例如要求返回某些并未在 Issue 中写明的特定报错信息）。[SWE-bench-Verified](https://openai.com/index/introducing-swe-bench-verified/) 是从 SWE-bench 中筛选出的 500 道子集，全部经过人工复核确认可解，因此能够最清晰地衡量编程 Agent 的真实水平。本文后续讨论均以该基准为准。

## 刷新业界最佳成绩（SOTA）

### 使用工具的 Agent（Tool Using Agent）

在为更新版 Claude 3.5 Sonnet 打造专属 Agent 脚手架时，我们的核心设计理念是：**尽可能将控制权交还给语言模型本身，同时让脚手架保持极简**。整个 Agent 只包含三样东西：一份提示词、一个用于执行 Shell 命令的 Bash 工具（Bash Tool），以及一个用于查看和修改文件与目录的编辑工具（Edit Tool）。我们会持续让模型采样推进，直到模型自行判定任务完成，或触及 200k 上下文长度上限为止。这种极简脚手架允许模型依据自身判断来规划解题路线，而不是被硬编码捆死在某种固定套路或工作流中。

提示词里虽然为模型勾勒了一套建议的排查步骤，但对这类任务而言并不冗长，也没有事无巨细地写死。模型可以自由决定如何从一步过渡到下一步，而无需遵守严格、离散的状态跳转。如果你的场景对 Token 消耗不敏感，显式鼓励模型输出更详尽、更长的思考过程也会有所帮助。

以下代码展示了我们这套 Agent 脚手架使用的完整提示词：

```
<uploaded_files>
{location}
</uploaded_files>
I've uploaded a python code repository in the directory {location} (not in /tmp/inputs). Consider the following PR description:

<pr_description>
{pr_description}
</pr_description>

Can you help me implement the necessary changes to the repository so that the requirements specified in the <pr_description> are met?
I've already taken care of all changes to any of the test files described in the <pr_description>. This means you DON'T have to modify the testing logic or any of the tests in any way!

Your task is to make the minimal changes to non-tests files in the {location} directory to ensure the <pr_description> is satisfied.

Follow these steps to resolve the issue:
1. As a first step, it might be a good idea to explore the repo to familiarize yourself with its structure.
2. Create a script to reproduce the error and execute it with `python <filename.py>` using the BashTool, to confirm the error
3. Edit the sourcecode of the repo to resolve the issue
4. Rerun your reproduce script and confirm that the error is fixed!
5. Think about edgecases and make sure your fix handles them as well

Your thinking should be thorough and so it's fine if it's very long.
```

模型的第一个工具用于执行 Bash 命令。它的参数 Schema 非常简洁，只接收一条要在环境中运行的 `command` 字符串。但真正起关键作用的是工具的 `description`（描述字段）——我们在里面向模型交代了详尽的使用约束，包括参数无需 XML 转义、环境无法访问外网，以及如何将长耗时命令放到后台运行等细节。

下面展示的是 Bash 工具的完整规格定义：

```
{
   "name": "bash",
   "description": "Run commands in a bash shell\n
* When invoking this tool, the contents of the \"command\" parameter does NOT need to be XML-escaped.\n
* You don't have access to the internet via this tool.\n
* You do have access to a mirror of common linux and python packages via apt and pip.\n
* State is persistent across command calls and discussions with the user.\n
* To inspect a particular line range of a file, e.g. lines 10-25, try 'sed -n 10,25p /path/to/the/file'.\n
* Please avoid commands that may produce a very large amount of output.\n
* Please run long lived commands in the background, e.g. 'sleep 10 &' or start a server in the background.",
   "input_schema": {
       "type": "object",
       "properties": {
           "command": {
               "type": "string",
               "description": "The bash command to run."
           }
       },
       "required": ["command"]
   }
}
```

模型的第二个工具（编辑工具 `str_replace_editor`）要复杂得多，囊括了模型查看、创建和编辑文件所需的全部能力。同样地，我们在工具描述中为模型提供了非常详尽的操作指引。

我们在各类代理式任务上反复打磨了这些工具的描述与规格定义。通过大量测试，我们逐一排查模型可能误解规范的地方以及使用工具时的常见坑位，再反向修改工具描述，提前把这些问题消灭在萌芽阶段。我们深信：**为模型设计工具接口，应当投入与为人类设计工具接口同等程度的重视与精力。**

以下代码展示了我们编辑工具的描述部分：

```
{
   "name": "str_replace_editor",
   "description": "Custom editing tool for viewing, creating and editing files\n
* State is persistent across command calls and discussions with the user\n
* If `path` is a file, `view` displays the result of applying `cat -n`. If `path` is a directory, `view` lists non-hidden files and directories up to 2 levels deep\n
* The `create` command cannot be used if the specified `path` already exists as a file\n
* If a `command` generates a long output, it will be truncated and marked with `<response clipped>` \n
* The `undo_edit` command will revert the last edit made to the file at `path`\n
\n
Notes for using the `str_replace` command:\n
* The `old_str` parameter should match EXACTLY one or more consecutive lines from the original file. Be mindful of whitespaces!\n
* If the `old_str` parameter is not unique in the file, the replacement will not be performed. Make sure to include enough context in `old_str` to make it unique\n
* The `new_str` parameter should contain the edited lines that should replace the `old_str`",
...
```

我们提升系统表现的另一条关键经验，是对工具做**「防错设计（error-proof）」**。举例来说，当 Agent 在操作过程中切换离开仓库根目录后，模型有时会搞混相对文件路径。为了彻底杜绝这类低级失误，我们干脆规定该工具一律强制要求传入**绝对路径**。

我们还对比实验了多种用于指定文件修改位置的策略，最终发现**字符串替换（string replacement）**的可靠性最高：由模型指定目标文件中待替换的 `old_str` 与替换后的 `new_str`。只有当 `old_str` 在文件中**恰好匹配到唯一一处**时，替换才会真正执行；如果匹配到多处或一处未中，工具就会向模型返回清晰的报错信息，提示它补充上下文后重试。

编辑工具完整的输入参数规格如下：

```
...
   "input_schema": {
       "type": "object",
       "properties": {
           "command": {
               "type": "string",
               "enum": ["view", "create", "str_replace", "insert", "undo_edit"],
               "description": "The commands to run. Allowed options are: `view`, `create`, `str_replace`, `insert`, `undo_edit`."
           },
           "file_text": {
               "description": "Required parameter of `create` command, with the content of the file to be created.",
               "type": "string"
           },
           "insert_line": {
               "description": "Required parameter of `insert` command. The `new_str` will be inserted AFTER the line `insert_line` of `path`.",
               "type": "integer"
           },
           "new_str": {
               "description": "Required parameter of `str_replace` command containing the new string. Required parameter of `insert` command containing the string to insert.",
               "type": "string"
           },
           "old_str": {
               "description": "Required parameter of `str_replace` command containing the string in `path` to replace.",
               "type": "string"
           },
           "path": {
               "description": "Absolute path to file or directory, e.g. `/repo/file.py` or `/repo`.",
               "type": "string"
           },
           "view_range": {
               "description": "Optional parameter of `view` command when `path` points to a file. If none is given, the full file is shown. If provided, the file will be shown in the indicated line number range, e.g. [11, 12] will show lines 11 and 12. Indexing at 1 to start. Setting `[start_line, -1]` shows all lines from `start_line` to the end of the file.",
               "items": {
                   "type": "integer"
               },
               "type": "array"
           }
       },
       "required": ["command", "path"]
   }
}
```

## 评测结果

总体而言，升级后的 Claude 3.5 Sonnet 在推理、编程与数学能力上均超越了我们此前的历代模型，也超越了[此前的业界最佳（SOTA）模型](https://solverai.com/)。与此同时，它还展现出显著增强的代理式能力（agentic capabilities）——而精心打磨的工具与极简脚手架，恰好将这些跃升的能力发挥到了极致。

| 模型 | **Claude 3.5 Sonnet（新版）** | 此前 SOTA | Claude 3.5 Sonnet（旧版） | Claude 3 Opus |
| --- | --- | --- | --- | --- |
| SWE-bench Verified 得分 | 49% | 45% | 33% | 22% |

*我们部分模型在 SWE-bench Verified 上的测试成绩，全部基于同一套 Agent 脚手架运行。*

## Agent 行为实录

为了运行该基准测试，我们以 [SWE-Agent](https://swe-agent.com/) 框架作为底座构建了自己的 Agent 代码。在下方的执行日志中，我们将模型的文本思考输出、工具调用以及工具返回结果分别呈现为 `THOUGHT`、`ACTION` 和 `OBSERVATION`——但需要说明的是，我们在运行时并未强制约束模型必须遵循某种固定顺序。

下面几段日志将带你完整走一遍新版 Claude 3.5 Sonnet 解决一道真实 SWE-bench 任务的典型过程。

第一段代码块展示了传入模型的初始提示词片段，其中 `{pr_description}` 已被替换为某道 SWE-bench 任务的真实问题描述。值得注意的是，这道任务本身附带了问题复现步骤，为模型展开排查提供了非常宝贵的切入点。

```
<uploaded_files>
/repo
</uploaded_files>
I've uploaded a python code repository in the directory /repo (not in /tmp/inputs). Consider the following PR description:

<pr_description>
linear_model.RidgeClassifierCV's Parameter store_cv_values issue
#### Description
Parameter store_cv_values error on sklearn.linear_model.RidgeClassifierCV

#### Steps/Code to Reproduce
import numpy as np
from sklearn import linear_model as lm

#test database
n = 100
x = np.random.randn(n, 30)
y = np.random.normal(size = n)

rr = lm.RidgeClassifierCV(alphas = np.arange(0.1, 1000, 0.1), normalize = True,
                                         store_cv_values = True).fit(x, y)

#### Expected Results
Expected to get the usual ridge regression model output, keeping the cross validation predictions as attribute.

#### Actual Results
TypeError: __init__() got an unexpected keyword argument 'store_cv_values'

lm.RidgeClassifierCV actually has no parameter store_cv_values, even though some attributes depends on it.
```

模型随即做出响应，首先调用编辑工具查看仓库的目录结构。你可以在 `THOUGHT` 和 `ACTION` 下看到模型的文本输出与工具调用参数，在 `OBSERVATION` 下看到工具返回的部分目录内容：

```
THOUGHT:
I'll help you implement the changes to satisfy the PR description. Let's follow the steps you outlined.

1. First, let's explore the repo structure:
ACTION (str_replace_editor):
command:
view

path:
/repo

OBSERVATION:
Here's the files and directories up to 2 levels deep in /repo, excluding hidden items:
/repo
/repo/PULL_REQUEST_TEMPLATE.md
/repo/ISSUE_TEMPLATE.md
/repo/sklearn
/repo/sklearn/decomposition
/repo/sklearn/kernel_ridge.py
/repo/sklearn/model_selection
/repo/sklearn/covariance
/repo/sklearn/cluster
/repo/sklearn/base.py
/repo/sklearn/dummy.py
/repo/sklearn/naive_bayes.py
...
```

对仓库结构有了更清晰的把握后，模型继续调用编辑工具新建了一个复现脚本，用来复现故障并在后续验证修复效果：

```
THOUGHT:
Based on the repository structure, we'll need to modify the Ridge Classifier in the `sklearn/linear_model` directory.

Let's create a script to reproduce the error:
ACTION (str_replace_editor):
command:
create

path:
/repo/reproduce_error.py

file_text:
import numpy as np
from sklearn import linear_model as lm

#test database
n = 100
x = np.random.randn(n, 30)
y = np.random.normal(size = n)

rr = lm.RidgeClassifierCV(alphas=np.arange(0.1, 1000, 0.1), normalize=True,
                         store_cv_values=True).fit(x, y)

OBSERVATION:
File created successfully at: /repo/reproduce_error.py
```

接着，模型调用 Bash 工具运行自己刚刚写好的脚本，成功复现了任务描述中的 `TypeError` 报错：

```
THOUGHT:
Let's verify that we can reproduce the error:
ACTION (bash):
command:
python3 /repo/reproduce_error.py

OBSERVATION:
Traceback (most recent call last):
  File "/repo/reproduce_error.py", line 10, in <module>
    store_cv_values=True).fit(x, y)
TypeError: __init__() got an unexpected keyword argument 'store_cv_values'
```

确认问题可复现后，模型定位到 `RidgeClassifierCV` 虽然继承自 `_BaseRidgeCV`，却未在构造函数中接收并将 `store_cv_values` 透传给基类构造函数。于是它再次调用编辑工具的 `str_replace` 修改仓库源码，并重新运行复现脚本以验证修复是否生效：

```
THOUGHT:
The error is reproducible. Looking at the code, I can see that the issue is that while the `RidgeClassifierCV` class inherits from `_BaseRidgeCV`, it fails to pass the `store_cv_values` parameter from its constructor through to the base class constructor.

Let's fix this:
ACTION (str_replace_editor):
command:
str_replace

path:
/repo/sklearn/linear_model/ridge.py

old_str:
    def __init__(self, alphas=(0.1, 1.0, 10.0), fit_intercept=True,
                 normalize=False, scoring=None, cv=None, class_weight=None):
        super(RidgeClassifierCV, self).__init__(
            alphas=alphas, fit_intercept=fit_intercept, normalize=normalize,
            scoring=scoring, cv=cv)
        self.class_weight = class_weight

new_str:
    def __init__(self, alphas=(0.1, 1.0, 10.0), fit_intercept=True,
                 normalize=False, scoring=None, cv=None, class_weight=None,
                 store_cv_values=False):
        super(RidgeClassifierCV, self).__init__(
            alphas=alphas, fit_intercept=fit_intercept, normalize=normalize,
            scoring=scoring, cv=cv, store_cv_values=store_cv_values)
        self.class_weight = class_weight
```

在这个具体案例中，模型一共运行了 12 步就决定提交方案。随后该任务的官方测试集顺利跑通，验证了模型的修复确实解决了问题。而在其他一些更棘手的任务里，模型会推进超过 100 轮才最终交卷；还有一些任务中，模型会不断尝试，直到把整个上下文窗口耗尽为止。

将更新版 Claude 3.5 Sonnet 的解题轨迹与旧版模型对比复盘后，我们发现新版 3.5 Sonnet 的自我纠错频率明显更高。它也展现出尝试多种不同解题思路的能力，而不再像过去那样卡死在同一个错误上反复打转。

## 实践中的挑战

SWE-bench Verified 是一项极具价值的评测基准，但与简单的单轮问答评测相比，它的运行与维护要复杂得多。以下是我们在实践过程中遇到的四大挑战——其他 AI 开发者在落地类似评测时也很可能会碰上。

1. **耗时与高昂的 Token 成本（Duration and high token costs）。** 上文展示的是一个仅用 12 步就顺利通关的轻松案例。然而，许多最终跑通的任务需要模型交互数百轮，并消耗超过 100k Token。更新版 Claude 3.5 Sonnet 极其执着：只要给足时间，它往往真能绕过障碍找到出路，但这种执着换来的 Token 账单也相当可观；
2. **自动评分与环境问题（Grading）。** 在人工排查失败用例时，我们发现不少情况下模型本身的表现完全正确，失败的根源其实是环境配置出了岔子，或者安装补丁被重复打了两次。排查并修好这些底层系统工程问题，对于客观准确地评估 AI Agent 的真实水平至关重要。
3. **隐藏测试用例（Hidden tests）。** 由于模型看不到最终用来给它打分的隐藏测试，它常常「自以为」已经大功告成，实际上却没过评测。一部分失败是因为模型在错误的抽象层级上修了问题（只贴了一块临时创可贴，而没有做更深层的重构）；另一部分失败则显得略微冤枉——模型确实从功能上解决了问题，但实现细节恰好与原任务自带的单元测试不完全匹配。
4. **多模态能力缺口（Multimodal）。** 尽管更新版 Claude 3.5 Sonnet 本身具备出色的视觉与多模态理解能力，但我们在脚手架中并未为它实现查看本地生成图片文件或 URL 引用图像的通道。这让它在调试某些特定仓库的任务（尤其是 Matplotlib 相关 Issue）时格外吃力，也更容易诱发模型幻觉。这里显然存在着触手可及的改进红利——SWE-bench 也已经推出了专门[面向多模态任务的新评测](https://www.swebench.com/multimodal.html)。我们非常期待看到开发者们很快就能借助 Claude 在这项新评测上刷出更高的分数。

升级后的 Claude 3.5 Sonnet 仅凭一份简洁的提示词与两个通用工具，就在 SWE-bench Verified 上取得了 49% 的成绩，一举超越此前 45% 的业界最佳纪录。我们坚信，基于新版 Claude 3.5 Sonnet 进行构建的广大开发者，很快就能探索出更新、更强的方法，将 SWE-bench 的成绩推向远超我们此次初步演示的新高度。
