/*
 * 虎扑去广告 - Loon Response Script
 * 由 Surge 模块「虎扑去广告」(作者 LHC, 2026-12-23) 的 http-response-jq 规则转换
 * 每条 Script 规则以字符串参数传入 feature, 独立处理对应接口
 */

const feature = typeof $argument === "string" ? $argument : ($argument && $argument.feature);

let obj;
try {
  obj = JSON.parse($response.body);
} catch (e) {
  $done({});
}

const isObj = v => v !== null && typeof v === "object" && !Array.isArray(v);

if (!isObj(obj)) {
  $done({});
} else {
  switch (feature) {
    case "ad_open":
      obj.ads = [];
      obj.ad_code = -41;
      break;

    case "reward_popup":
      if (isObj(obj.data)) {
        obj.data.showPopup = false;
        obj.data.adpid = 0;
        obj.data.hours = 0;
      }
      break;

    case "feed_ads":
      if (isObj(obj.result)) {
        obj.result.ad_flow = [];
        if (isObj(obj.result.ad_poster)) obj.result.ad_poster.is_ad = 0;
        if (isObj(obj.result.ad_inside_pop)) obj.result.ad_inside_pop.is_ad = 0;
      }
      break;

    case "topic_ads":
      // 保持 null 类型, 替换成 [] 会导致 App 解码失败
      if (isObj(obj.data)) obj.data.ad_flow = null;
      break;

    case "topic_banner":
      if (isObj(obj.data)) {
        obj.data.topicResources = [];
        obj.data.operatingBanner = null;
      }
      obj.operatingBanner = null;
      break;

    case "my_page":
      if (isObj(obj.data)) {
        if (isObj(obj.data.game_mod)) obj.data.game_mod.game_list = [];
        if (isObj(obj.data.mang_mod)) obj.data.mang_mod.expert_list = [];
        if (isObj(obj.data.zaowu_mod)) obj.data.zaowu_mod.play_list = [];
        if (Array.isArray(obj.data.cards)) {
          obj.data.cards = obj.data.cards.filter(x =>
            !x || !["advertisement", "multiIcon", "subscribe"].includes(x.code));
        }
      }
      break;

    case "score_podcast":
      if (isObj(obj.data)) delete obj.data.subscribeModuleList;
      break;

    case "ai_news":
      if (isObj(obj.result) && Array.isArray(obj.result.newsCommonItems)) {
        obj.result.newsCommonItems = obj.result.newsCommonItems.filter(item => {
          const d = item && isObj(item.data) ? item.data : {};
          const describe = (isObj(d.newsDescribeInfo) && d.newsDescribeInfo.describeInfo) || "";
          const link = d.linkUrl || "";
          const label = d.newsContentLabel || "";
          return describe !== "AI工坊" &&
            !String(link).includes("activity-static.hupu.com/shaper") &&
            !String(label).includes("drj_aigame_id");
        });
      }
      break;

    case "match_tabs":
      if (isObj(obj.result) && Array.isArray(obj.result.categoryList)) {
        const removed = new Set(["live_lottery", "live_insight", "live_odds", "live_game"]);
        const isRemoved = id => removed.has(id) ||
          (typeof id === "string" && id.startsWith("live_custom_"));
        obj.result.categoryList = obj.result.categoryList.filter(x => x && !isRemoved(x.categoryId));
        if (isRemoved(obj.result.defaultCategoryId)) {
          obj.result.defaultCategoryId = obj.result.categoryList.length
            ? obj.result.categoryList[0].categoryId
            : null;
        }
      }
      break;

    case "home_games":
      if (isObj(obj.result) && Array.isArray(obj.result.components)) {
        const blockedTitles = new Set(["电竞工坊", "冠军经理", "足球游戏", "AI工坊", "NBA游戏"]);
        obj.result.components = obj.result.components.map(component => {
          if (!isObj(component)) return component;
          if (component.code === "match" && isObj(component.data) &&
              Array.isArray(component.data.eventInfo)) {
            component.data.eventInfo = component.data.eventInfo.filter(item =>
              !/shaper|activity-static/.test((item && item.jumpLink) || ""));
          } else if (component.code === "prominentSlot" && isObj(component.data) &&
              Array.isArray(component.data.configs)) {
            const rank = x => !x ? 10 :
              x.title === "赛程" ? 0 :
              x.title === "主队" ? 1 :
              (x.title === "数据" || x.title === "积分榜") ? 2 : 10;
            component.data.configs = component.data.configs
              .filter(x => !x || !blockedTitles.has(x.title))
              .sort((a, b) => rank(a) - rank(b));
          }
          return component;
        });
      }
      break;

    case "search_hint":
      if (isObj(obj.result)) {
        obj.result.list = [];
        obj.result.banner = null;
      }
      break;

    case "search_ranks":
      if (isObj(obj.data)) obj.data.ratingItems = [];
      break;

    case "home_ai_games":
      if (isObj(obj.result) && Array.isArray(obj.result.data)) {
        obj.result.data = obj.result.data.filter(item =>
          !item || (item.type !== "aigameforge" &&
            !(isObj(item.data) && item.data.type === "aigameforge") &&
            !(typeof item.xid === "string" && item.xid.startsWith("aigameforge"))));
      }
      break;

    default:
      break;
  }
  $done({ body: JSON.stringify(obj) });
}
