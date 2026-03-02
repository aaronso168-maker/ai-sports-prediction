import { invokeLLM } from "./_core/llm";
import { ENV } from "./_core/env";

/**
 * 自动赛事推荐引擎 + 新闻抓取翻译
 * 全自动流程：搜索当天赛程 → AI筛选高价值比赛(3-5场) → 生成预测 → 抓取关联新闻 → 翻译
 */

// ========== 自动发现今日赛事 ==========
export async function autoDiscoverTodayMatches(): Promise<{
  matches: Array<{
    homeTeam: string;
    awayTeam: string;
    league: string;
    matchTime: string;
    venue?: string;
    reason: string;
    valueRating: number;
  }>;
}> {
  const apiKey = ENV.braveSearchApiKey || ENV.braveProApiKey;
  if (!apiKey) return { matches: [] };

  try {
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const queries = [
      `football matches today ${dateStr} schedule fixtures`,
      `soccer fixtures today ${dateStr} Premier League La Liga Serie A Bundesliga`,
    ];

    let allResults: any[] = [];
    for (const q of queries) {
      try {
        const resp = await fetch(
          `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(q)}&count=10`,
          {
            headers: {
              Accept: "application/json",
              "Accept-Encoding": "gzip",
              "X-Subscription-Token": apiKey,
            },
          }
        );
        if (resp.ok) {
          const data = await resp.json();
          allResults.push(...(data.web?.results || []));
        }
      } catch (_) {}
    }

    const searchContext = allResults
      .slice(0, 8)
      .map((r: any) => `${r.title}: ${r.description}`)
      .join("\n");

    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: `你是一位顶级足球赛事分析师。根据今天的赛程信息，筛选出 3-5 场最具分析价值的比赛。
筛选标准：
1. 优先选择五大联赛（英超、西甲、意甲、德甲、法甲）和欧冠/欧联的比赛
2. 选择数据充分、有明确分析角度的比赛
3. 避免选择实力悬殊过大的比赛
4. 每场比赛说明推荐原因和价值评级(1-10)
5. 如果今天没有找到合适的比赛，返回空数组

重要要求：
- 球队名称必须使用中国大陆简体中文译名，例如：阿森纳、切尔西、曼联、曼城、利物浦、热刺、皇马、巴萨、拜仁、国米、AC米兰、尤文、巴黎圣日耳曼、多特蒙德
- 联赛名称使用大陆中文：英超、西甲、意甲、德甲、法甲、欧冠、欧联
- 推荐原因也用简体中文书写

返回JSON格式。`,
        },
        {
          role: "user",
          content: `今天日期: ${dateStr}\n\n以下是搜索到的今天赛程信息：\n${searchContext}\n\n请筛选 3-5 场最具分析价值的比赛，返回JSON数组，每个元素包含: homeTeam, awayTeam, league, matchTime(格式HH:MM), venue(可选), reason(推荐原因), valueRating(1-10)`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "daily_picks",
          strict: true,
          schema: {
            type: "object",
            properties: {
              matches: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    homeTeam: { type: "string" },
                    awayTeam: { type: "string" },
                    league: { type: "string" },
                    matchTime: { type: "string" },
                    venue: { type: "string" },
                    reason: { type: "string" },
                    valueRating: { type: "number" },
                  },
                  required: [
                    "homeTeam",
                    "awayTeam",
                    "league",
                    "matchTime",
                    "venue",
                    "reason",
                    "valueRating",
                  ],
                  additionalProperties: false,
                },
              },
            },
            required: ["matches"],
            additionalProperties: false,
          },
        },
      },
    });

    const content = response.choices[0]?.message?.content;
    if (!content || typeof content !== "string") return { matches: [] };
    return JSON.parse(content);
  } catch (error) {
    console.error("[AI Engine] Auto discover failed:", error);
    return { matches: [] };
  }
}

// ========== 自动发现今日NBA赛事 ==========
export async function autoDiscoverTodayNBAMatches(): Promise<{
  matches: Array<{
    homeTeam: string;
    awayTeam: string;
    league: string;
    matchTime: string;
    venue?: string;
    reason: string;
    valueRating: number;
  }>;
}> {
  const apiKey = ENV.braveSearchApiKey || ENV.braveProApiKey;
  if (!apiKey) return { matches: [] };

  try {
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const queries = [
      `NBA games today ${dateStr} schedule`,
      `NBA basketball today ${dateStr} matchups predictions`,
    ];

    let allResults: any[] = [];
    for (const q of queries) {
      try {
        const resp = await fetch(
          `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(q)}&count=10`,
          {
            headers: {
              Accept: "application/json",
              "Accept-Encoding": "gzip",
              "X-Subscription-Token": apiKey,
            },
          }
        );
        if (resp.ok) {
          const data = await resp.json();
          allResults.push(...(data.web?.results || []));
        }
      } catch (_) {}
    }

    const searchContext = allResults
      .slice(0, 8)
      .map((r: any) => `${r.title}: ${r.description}`)
      .join("\n");

    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: `你是一位顶级NBA篮球赛事分析师。根据今天的赛程信息，筛选出 2-4 场最具分析价值的NBA比赛。
筛选标准：
1. 优先选择强队对决、季后赛关键战、排名争夺战
2. 选择数据充分、有明确分析角度的比赛
3. 避免选择实力悬殊过大的比赛（除非有特殊看点）
4. 每场比赛说明推荐原因和价值评级(1-10)
5. 如果今天没有NBA比赛，返回空数组

重要要求：
- 球队名称必须使用中国大陆简体中文译名，例如：湖人、勇士、凯尔特人、雄鹿、掘金、76人、热火、太阳、独行侠、快船、尼克斯、篮网、猛龙、公牛、骑士、灰熊、鹈鹕、国王、雷霆、森林狼、步行者、老鹰、魔术、奇才、活塞、黄蜂、马刺、火箭、爵士、开拓者
- 联赛名称统一写"NBA"
- 推荐原因用简体中文书写

返回JSON格式。`,
        },
        {
          role: "user",
          content: `今天日期: ${dateStr}\n\n以下是搜索到的今天NBA赛程信息：\n${searchContext}\n\n请筛选 2-4 场最具分析价值的NBA比赛，返回JSON数组，每个元素包含: homeTeam, awayTeam, league(固定为"NBA"), matchTime(格式HH:MM), venue(可选), reason(推荐原因), valueRating(1-10)`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "nba_daily_picks",
          strict: true,
          schema: {
            type: "object",
            properties: {
              matches: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    homeTeam: { type: "string" },
                    awayTeam: { type: "string" },
                    league: { type: "string" },
                    matchTime: { type: "string" },
                    venue: { type: "string" },
                    reason: { type: "string" },
                    valueRating: { type: "number" },
                  },
                  required: ["homeTeam", "awayTeam", "league", "matchTime", "venue", "reason", "valueRating"],
                  additionalProperties: false,
                },
              },
            },
            required: ["matches"],
            additionalProperties: false,
          },
        },
      },
    });

    const content = response.choices[0]?.message?.content;
    if (!content || typeof content !== "string") return { matches: [] };
    return JSON.parse(content);
  } catch (error) {
    console.error("[AI引擎] NBA赛事发现失败:", error);
    return { matches: [] };
  }
}

// ========== 新闻抓取与翻译 ==========
export interface NewsArticle {
  title: string;
  titleOriginal?: string;
  summary: string;
  summaryOriginal?: string;
  source: string;
  sourceType:
    | "major_media"
    | "self_media"
    | "press_conference"
    | "official"
    | "other";
  sourceUrl: string;
  isTranslated: boolean;
  originalLanguage?: string;
}

/**
 * 抓取特定赛事相关新闻，自动翻译英文新闻为中文
 */
export async function fetchMatchNews(
  homeTeam: string,
  awayTeam: string,
  league: string
): Promise<NewsArticle[]> {
  const apiKey = ENV.braveSearchApiKey || ENV.braveProApiKey;
  if (!apiKey) return [];

  try {
    const queries = [
      `${homeTeam} vs ${awayTeam} ${league} news preview analysis`,
      `${homeTeam} ${awayTeam} football news`,
    ];

    let allResults: any[] = [];
    for (const q of queries) {
      try {
        const resp = await fetch(
          `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(q)}&count=8&freshness=pd`,
          {
            headers: {
              Accept: "application/json",
              "Accept-Encoding": "gzip",
              "X-Subscription-Token": apiKey,
            },
          }
        );
        if (resp.ok) {
          const data = await resp.json();
          allResults.push(...(data.web?.results || []));
        }
      } catch (_) {}
    }

    if (allResults.length === 0) return [];

    const newsData = allResults.slice(0, 10).map((r: any) => ({
      title: r.title,
      description: r.description,
      url: r.url,
    }));

    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: `你是一位专业的足球新闻编辑。请处理以下新闻搜索结果：
1. 筛选与 ${homeTeam} vs ${awayTeam} 相关的新闻（最多5条）
2. 如果是英文新闻，翻译标题和摘要为中文，保留原文
3. source字段必须填写具体的媒体名称（如：BBC Sport、ESPN、天空体育、Goal.com、马卡报、每日邮报、卫报、转会市场等），绝对不能写"大媒体"、"自媒体"等分类标签
4. sourceType字段根据来源分类：major_media, self_media, press_conference, official, other
5. 生成简洁的中文摘要（50-150字）
6. 翻译要准确流畅，保留专业术语

返回JSON数组。`,
        },
        {
          role: "user",
          content: JSON.stringify(newsData),
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "match_news",
          strict: true,
          schema: {
            type: "object",
            properties: {
              articles: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: {
                      type: "string",
                      description: "中文标题",
                    },
                    titleOriginal: {
                      type: "string",
                      description: "原文标题（英文时保留）",
                    },
                    summary: {
                      type: "string",
                      description: "中文摘要",
                    },
                    summaryOriginal: {
                      type: "string",
                      description: "原文摘要",
                    },
                    source: {
                      type: "string",
                      description: "新闻来源名称",
                    },
                    sourceType: {
                      type: "string",
                      enum: [
                        "major_media",
                        "self_media",
                        "press_conference",
                        "official",
                        "other",
                      ],
                    },
                    sourceUrl: { type: "string" },
                    isTranslated: { type: "boolean" },
                    originalLanguage: { type: "string" },
                  },
                  required: [
                    "title",
                    "titleOriginal",
                    "summary",
                    "summaryOriginal",
                    "source",
                    "sourceType",
                    "sourceUrl",
                    "isTranslated",
                    "originalLanguage",
                  ],
                  additionalProperties: false,
                },
              },
            },
            required: ["articles"],
            additionalProperties: false,
          },
        },
      },
    });

    const content = response.choices[0]?.message?.content;
    if (!content || typeof content !== "string") return [];
    const parsed = JSON.parse(content);
    return parsed.articles || [];
  } catch (error) {
    console.error("[AI Engine] News fetch failed:", error);
    return [];
  }
}
