# 语境增强检索（Contextual Retrieval）实践

> **原文来源**：[Introducing Contextual Retrieval](https://www.anthropic.com/research/contextual-retrieval)  
> **发布日期**：2024-09-19 · **版权归属**：Anthropic, PBC  
> **译注**：本译文依据 Anthropic 官方发布的英文原文完整精译，供中英双语工程研读使用。英文原文版权归 Anthropic, PBC 所有。

---

要让 AI 模型在特定业务场景中真正派上用场，它往往需要访问专门的背景知识。例如，客服对话机器人需要了解所在企业的具体业务规则，法律分析助手则需要查阅海量的历史判例。

开发者通常会借助**检索增强生成（Retrieval-Augmented Generation，RAG）**来扩展 AI 模型的知识边界。RAG 的核心思路是从知识库中检索与问题相关的信息，并将其附加到用户提示词中，从而大幅提升模型的回答质量。但传统 RAG 方案存在一个顽疾：在对文档切块编码的过程中会剥离原有语境，导致系统经常无法从知识库中准确召回最相关的信息。

在本文中，我们介绍一种能够大幅改进 RAG 检索环节的新方法，称为**语境增强检索（Contextual Retrieval）**。该方法包含两项核心子技术：**语境向量检索（Contextual Embeddings）**与**语境 BM25（Contextual BM25）**。这套方法可将检索失败率降低 49%，在与重排（Reranking）结合后更能将失败率降低高达 67%。检索准确率的显著飞跃，会直接转化为下游任务表现的全面提升。

你可以借助[我们的官方指南（Cookbook）](https://platform.claude.com/cookbook/capabilities-contextual-embeddings-guide)，基于 Claude 快速部署属于自己的 Contextual Retrieval 方案。

### 关于直接使用更长提示词的说明

有时候，最简单的方案反而是最好的。如果你的知识库总量小于 200,000 个 Token（大约相当于 500 页材料），你完全可以直接把整座知识库塞进提供给模型的提示词里，根本不需要引入 RAG 或其他类似方案。

几周前，我们为 Claude 推出了[提示词缓存（Prompt Caching）](https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching)功能，让这种「全文直传」的做法变得既快捷又划算。开发者现在可以在多次 API 调用之间缓存高频复用的提示词，将延迟降低 2 倍以上、成本削减最高达 90%（具体工作原理可参阅我们的 [Prompt Caching 指南](https://platform.claude.com/cookbook/misc-prompt-caching)）。

不过，一旦知识库规模继续膨胀，你就需要更具扩展性的架构——这正是 Contextual Retrieval 大显身手的地方。

## RAG 入门：扩展至更大规模的知识库

对于超出单次上下文窗口容量的大型知识库，RAG 是最典型的解决方案。RAG 通常按以下步骤对知识库进行预处理：

1. 将知识库（文档「语料库」）切分为较小的文本块（Chunks），通常每块不超过几百个 Token；
2. 使用 Embedding 模型将这些文本块转换为能够编码语义信息的向量（Vector Embeddings）；
3. 将这些向量存入支持语义相似度搜索的向量数据库中。

在运行时，当用户向模型发起查询，系统会先借助向量数据库找出与查询语义最相近的文本块，再把这些最相关的文本块拼接进提示词，一并发送给生成式模型。

虽然 Embedding 模型十分擅长捕捉语义关联，但它们很容易漏掉至关重要的精确匹配。好在有一项经典技术能够补足这一短板：**BM25（Best Matching 25）**是一种基于词法匹配的排序函数，专门用于查找精准的字词或短语匹配，对于包含唯一标识符或专业术语的查询尤其有效。

BM25 构建于 **TF-IDF（词频-逆文档频率，Term Frequency-Inverse Document Frequency）** 概念之上。TF-IDF 用于衡量某个词项在文档集合中对某篇文档的重要程度；BM25 在此基础上进一步引入文档长度归一化，并对词频施加饱和函数，从而防止高频常见词主导检索排序。

下面这个例子能直观说明 BM25 如何在语义 Embedding 失手的地方大放异彩：假设用户在技术支持数据库中查询「Error code TS-999」。Embedding 模型可能会召回一批泛泛讨论错误码的内容，却偏偏漏掉精确包含 `TS-999` 的那条记录；而 BM25 会直接锚定这一特定字符串，精准命中对应的排查文档。

RAG 系统可以按照以下步骤，将 Embedding 与 BM25 融合起来，从而更精准地召回最相关的文本块：

1. 将知识库（文档「语料库」）切分为较小的文本块，通常每块不超过几百个 Token；
2. 为这些文本块分别构建 TF-IDF 编码与语义向量（Embeddings）；
3. 使用 BM25 基于精确词法匹配召回排名靠前的文本块；
4. 使用向量检索基于语义相似度召回排名靠前的文本块；
5. 利用排序融合（Rank Fusion）技术，将第（3）步与第（4）步的结果合并并去重；
6. 将最终的 Top-K 个文本块加入提示词，交由模型生成回答。

通过双管齐下地结合 BM25 与 Embedding 模型，传统 RAG 系统得以兼顾精确术语匹配与宽泛语义理解，输出更全面、准确的检索结果。

![结合 Embedding 与 BM25 的标准 RAG 检索架构](https://assets.claude.com/45603646e979c62349ce27744a940abf30200d57.png?w=2560&q=70&fm=webp&fit=max)

> 图注：同时使用 Embedding 与 BM25（Best Match 25）检索信息的标准检索增强生成（RAG）系统。TF-IDF（词频-逆文档频率）用于衡量词项重要性，并构成 BM25 的基础。

这套架构使你能够以可控的成本扩展到极为庞大的知识库，远远突破单个提示词的容量天花板。但这类传统 RAG 系统存在一个显而易见的局限：**它们常常破坏了文本原有的语境**。

### 传统 RAG 中的语境难题

在传统 RAG 中，为了便于高效检索，文档通常会被切分成较小的文本块。尽管这在许多场景下运行良好，但一旦单个文本块脱离上下文后缺乏足够信息，问题就会接踵而至。

举例来说，假设你的知识库中收录了一批财务信息（比如美国证券交易委员会 SEC 的财报申报文件），此时用户提出了一个问题：「ACME 公司 2023 年第二季度的营收增速是多少？」

知识库里某个相关的文本块可能写着：「该公司营收较上一季度增长了 3%。」然而，单看这个切块本身，既没有说明「该公司」究竟是哪家企业，也没有点明具体的时间周期——这使得系统既难以准确检索到它，即便召回了也难以可靠地加以利用。

## 引入语境增强检索（Contextual Retrieval）

Contextual Retrieval 解决这一痛点的思路非常直接：在对每个文本块进行向量化（构建 **Contextual Embeddings**）以及建立 BM25 索引（构建 **Contextual BM25**）之前，先在文本块开头附加一段针对该切块的解释性语境说明。

让我们回到刚才那个 SEC 财报文档集合的例子。经过语境增强后，同一个文本块会变成下面这样：

```
original_chunk = "The company's revenue grew by 3% over the previous quarter."

contextualized_chunk = "This chunk is from an SEC filing on ACME corp's performance in Q2 2023; the previous quarter's revenue was $314 million. The company's revenue grew by 3% over the previous quarter."
```

值得一提的是，过去业界也曾提出过其他利用语境来改进检索的思路，包括：[向切块附加通用文档摘要](https://aclanthology.org/W02-0405.pdf)（我们实测后发现增益极其有限）、[假设性文档嵌入（HyDE）](https://arxiv.org/abs/2212.10496)，以及[基于摘要的索引（Summary-based Indexing）](https://www.llamaindex.ai/blog/a-new-document-summary-index-for-llm-powered-qa-systems-9a32ece2f9ec)（我们评测后发现效果欠佳）。这些方法均不同于本文提出的方案。

### 如何实现 Contextual Retrieval

当然，如果靠人工为知识库里成千上万甚至数百万个文本块逐一补写语境说明，工作量无疑是天文数字。为了实现 Contextual Retrieval，我们直接请 Claude 来完成这项工作。我们编写了一段提示词，要求模型结合整篇文档的全局信息，为当前文本块生成简明扼要、贴合该块的语境说明。以下是我们在实验中使用 Claude 3 Haiku 为每个切块生成语境所用的提示词：

```
<document>
{{WHOLE_DOCUMENT}}
</document>
Here is the chunk we want to situate within the whole document
<chunk>
{{CHUNK_CONTENT}}
</chunk>
Please give a short succinct context to situate this chunk within the overall document for the purposes of improving search retrieval of the chunk. Answer only with the succinct context and nothing else.
```

生成出的语境说明通常只有 50 到 100 个 Token，我们将其拼接到原始文本块的最前面，随后再做向量化和构建 BM25 索引。

在实际工程中，整个预处理流水线如下所示：

![Contextual Retrieval 预处理流程示意图](https://assets.claude.com/2496e7c6fedd7ffaa043895c23a4089638b0c21b.png?w=2560&q=70&fm=webp&fit=max)

> 图注：**Contextual Retrieval 是一种能够显著提升检索准确率的预处理技术。**

如果你想立刻动手实践 Contextual Retrieval，可以直接查阅[我们的官方指南（Cookbook）](https://platform.claude.com/cookbook/capabilities-contextual-embeddings-guide)。

### 使用 Prompt Caching 降低 Contextual Retrieval 的成本

得益于前文提到的 Claude 专属 Prompt Caching 特性，Contextual Retrieval 得以在极低成本下成为现实。有了 Prompt Caching，你无需为每个切块重复传入整篇参考文档——只需将完整文档载入缓存一次，后续处理该文档下的每一个切块时直接复用缓存内容即可。假设每个切块约 800 Token、每篇文档约 8,000 Token、语境生成指令约 50 Token、每个切块产出 100 Token 的语境说明，**生成全套语境化切块的一次性建库成本低至每百万文档 Token 仅需 1.02 美元**。

#### 实验方法

我们横跨多个知识领域（代码库、小说文学、ArXiv 论文、自然科学论文），针对多种 Embedding 模型、检索策略与评估指标开展了系统实验。你可以在[附录 II](https://assets.anthropic.com/m/1632cded0a125333/original/Contextual-Retrieval-Appendix-2.pdf) 中查看各领域的部分评测问答示例。

下图展示了采用表现最佳的 Embedding 配置（Gemini Text 004）并召回 Top-20 文本块时，在所有知识领域上的平均表现。我们选用 **1 减去 Recall@20**（即 Top-20 召回失败率）作为核心评估指标，用来衡量未能进入前 20 个召回结果的相关文档占比。完整数据可参阅文末附录——在我们测试的每一种「Embedding 模型 + 数据源」组合中，语境增强都带来了稳定的性能提升。

#### 性能提升

实验结果表明：

- **Contextual Embeddings 将 Top-20 切块检索失败率降低了 35%**（从 5.7% 降至 3.7%）。
- **结合 Contextual Embeddings 与 Contextual BM25，将 Top-20 切块检索失败率降低了 49%**（从 5.7% 降至 2.9%）。

![Contextual Embeddings 与 Contextual BM25 组合降低检索失败率对比图](https://assets.claude.com/7f8d739e491fe6b3ba0e6a9c74e4083d760b88c9.png?w=2560&q=70&fm=webp&fit=max)

> 图注：**组合使用 Contextual Embeddings 与 Contextual BM25 可将 Top-20 切块检索失败率降低 49%。**

#### 实现注意事项

在工程落地 Contextual Retrieval 时，以下几点值得重点关注：

1. **切块边界（Chunk Boundaries）：**仔细权衡文档的切分方式。切块大小、切分边界位置以及块间重叠（Overlap）都会直接影响检索效果[^1]。
2. **Embedding 模型选型：**虽然 Contextual Retrieval 在我们测试的所有 Embedding 模型上都能带来提升，但不同模型的受益幅度存在差异。我们在评测中发现 [Gemini](https://ai.google.dev/gemini-api/docs/embeddings) 与 [Voyage](https://www.voyageai.com/) 的 Embedding 表现尤为出色。
3. **定制化语境生成提示词：**尽管本文提供的通用提示词已经足够好用，但针对特定业务领域或场景量身定制提示词往往能取得更佳效果（例如在提示词中附上一份关键术语表，解释那些只在知识库其他文档中定义过的专有名词）。
4. **召回切块数量（Top-K）：**往上下文窗口里放进更多切块确实能提高命中相关信息的概率，但过多信息也会分散模型注意力，因此存在收益上限。我们对比了传入 5、10、20 个切块的效果，发现 20 个切块在这三档中表现最优（详细对比见附录），不过仍建议结合你的实际业务做针对性实验。

**务必运行评测（Always run evals）：**在最终生成回答阶段，直接向模型传入经过语境增强的切块，并清晰区分哪部分是补充语境、哪部分是原始切块，往往也能进一步改善生成质量。

## 利用重排（Reranking）进一步提升效果

在最后一步，我们还可以将 Contextual Retrieval 与另一项技术结合，把检索精度推向更高台阶。在传统 RAG 中，系统会从知识库里初筛出一批潜在相关的文本块；面对超大型知识库时，这轮初筛往往会返回数量可观（有时高达上百个）、相关度和重要性良莠不齐的候选切块。

**重排（Reranking）**是一种广泛使用的精筛过滤技术，旨在确保只有最相关的少数切块会被送入生成模型。由于最终进入模型的文本更少、质量更高，重排不仅能换来更优质的回答，还能同步降低生成阶段的成本与延迟。其核心步骤如下：

1. 执行初始检索，获取一批排名靠前的潜在相关切块（实验中我们取 Top-150）；
2. 将这批 Top-N 切块连同用户的查询一并送入重排模型；
3. 由重排模型根据每个切块与查询的相关性和重要程度逐一打分，并从中遴选出得分最高的 Top-K 个切块（实验中我们取 Top-20）；
4. 将这 Top-K 个切块作为上下文传入生成模型，产出最终回复。

![Contextual Retrieval 与 Reranking 组合架构图](https://assets.claude.com/8f82c6175a64442ceff4334b54fac2ab3436a1d1.png?w=2560&q=70&fm=webp&fit=max)

> 图注：**结合 Contextual Retrieval 与 Reranking，最大化检索准确率。**

### 性能提升

市面上有多款成熟的重排模型可供选择。我们在实验中使用了 [Cohere Reranker](https://cohere.com/rerank)；Voyage [同样提供重排模型](https://docs.voyageai.com/docs/reranker)，但本次实验我们尚未来得及测试。我们的跨领域实验证实，叠加重排步骤能够进一步显著优化检索表现。

具体数据上，我们发现**经重排后的 Contextual Embeddings 与 Contextual BM25 组合，将 Top-20 切块检索失败率降低了高达 67%**（从 5.7% 降至 1.9%）。

![加入 Reranking 后检索失败率降低 67% 对比图](https://assets.claude.com/93a70cfbb7cca35bb8d86ea0a23bdeeb699e8e58.png?w=2560&q=70&fm=webp&fit=max)

> 图注：**叠加重排后的 Contextual Embeddings 与 Contextual BM25 可将 Top-20 切块检索失败率降低 67%。**

#### 成本与延迟考量

引入重排时，必须审慎评估它对系统延迟和成本的影响，尤其是在需要对大量候选切块进行重排的场景下。由于重排在运行时增加了一个额外环节，即便重排模型能够并行给所有候选切块打分，也不可避免会带来小幅延迟开销。因此，在「重排更多切块以换取更高精度」与「重排更少切块以压低延迟和成本」之间存在天然权衡。我们建议针对你的具体业务场景对不同参数组合开展实测，找到最合适的平衡点。

## 结语

我们开展了大规模对比实验，横跨多种不同类型的数据集，系统测试了上述各项技术的排列组合（包括 Embedding 模型选型、是否启用 BM25、是否引入 Contextual Retrieval、是否叠加重排，以及最终传入的 Top-K 数量）。以下是我们的核心实验结论汇总：

1. **Embedding + BM25** 双路召回优于单独使用 Embedding；
2. 在我们评测过的模型中，**Voyage** 与 **Gemini** 的 Embedding 效果最为出色；
3. 向生成模型传入 **Top-20** 个切块比只传 Top-10 或 Top-5 效果更好；
4. 为切块补充上下文语境能大幅跃升检索准确率；
5. 加入重排（Reranking）明显优于不重排；
6. **所有这些增益都可以叠加**：为了达到极致性能，建议将（Voyage 或 Gemini 的）Contextual Embeddings 与 Contextual BM25 结合，再叠加一步重排，并将最终选出的 Top-20 个切块送入提示词。

我们鼓励所有深耕知识库应用的开发者使用[我们的官方指南（Cookbook）](https://platform.claude.com/cookbook/capabilities-contextual-embeddings-guide)亲手实验这套方法，解锁全新量级的检索性能。

## 附录 I

下图列出了在 **Retrievals @ 20** 设置下，跨越不同数据集、不同 Embedding 提供商、是否叠加 BM25、是否启用 Contextual Retrieval 以及是否叠加重排的完整细分结果。

如需查看 **Retrievals @ 10** 与 **Retrievals @ 5** 的细分结果，以及各个数据集的评测问答示例，请参阅[附录 II](https://assets.anthropic.com/m/1632cded0a125333/original/Contextual-Retrieval-Appendix-2.pdf)。

![各数据集与 Embedding 提供商的 1 减去 Recall@20 详细评测结果](https://assets.claude.com/646a894ec4e6120cade9951a362f685cd2ec89b2.png?w=2560&q=70&fm=webp&fit=max)

> 图注：**各数据集与不同 Embedding 提供商在 1 减去 Recall@20 指标上的完整评测结果。**
