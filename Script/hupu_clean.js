
/*
 * 虎扑去广告 - Loon Response Script
 * 独立功能开关版
 */

const feature = $argument.feature;
let obj;

try {
  obj = JSON.parse($response.body);
} catch (e) {
  $done({});
}

const isObj = v => v !== null && typeof v === "object" && !Array.isArray(v);

switch (feature) {

  case "ad_open":
    if (Array.isArray(obj.ads)) obj.ads = [];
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
      if (isObj(obj.result.ad_poster))
        obj.result.ad_poster.is_ad = 0;
      if (isObj(obj.result.ad_inside_pop))
        obj.result.ad_inside_pop.is_ad = 0;
    }
    break;

  case "topic_ads":
    if (isObj(obj.data))
      obj.data.ad_flow = null;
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
      if (isObj(obj.data.game_mod))
        obj.data.game_mod.game_list = [];
      if (isObj(obj.data.mang_mod))
        obj.data.mang_mod.expert_list = [];
      if (isObj(obj.data.zaowu_mod))
        obj.data.zaowu_mod.play_list = [];
      if (Array.isArray(obj.data.cards)) {
        obj.data.cards = obj.data.cards.filter(x =>
          !x || !["advertisement", "multiIcon", "subscribe"].includes(x.code)
        );
      }
    }
    break;

  case "score_podcast":
    if (isObj(obj.data))
      delete obj.data.subscribeModuleList;
    break;

  case "ai_news":
    if (isObj(obj.result) && Array.isArray(obj.result.newsCommonItems)) {
      obj.result.newsCommonItems =
        obj.result.newsCommonItems.filter(item => {
          const d = item && item.data ? item.data : {};
          const describe =
            d.newsDescribeInfo && d.newsDescribeInfo.describeInfo || "";
          const link = d.linkUrl || "";
          const label = d.newsContentLabel || "";

          return describe !== "AI工坊" &&
            !link.includes("activity-static.hupu.com/shaper") &&
            !label.includes("drj_aigame_id");
        });
    }
    break;

  case "match_tabs":
    if (isObj(obj.result) && Array.isArray(obj.result.categoryList)) {
      const removed = new Set([
        "live_lottery",
        "live_insight",
        "live_odds",
        "live_game"
      ]);

      obj.result.categoryList =
        obj.result.categoryList.filter(x =>
          x && !removed.has(x.categoryId) &&
          !(typeof x.categoryId === "string" &&
            x.categoryId.startsWith("live_custom_"))
        );

      const d = obj.result.defaultCategoryId;

      if (removed.has(d) ||
          (typeof d === "string" && d.startsWith("live_custom_"))) {
        obj.result.defaultCategoryId =
          obj.result.categoryList.length
            ? obj.result.categoryList[0].categoryId
            : null;
      }
    }
    break;

  case "home_games":
    if (isObj(obj.result) && Array.isArray(obj.result.components)) {
      const blockedTitles = new Set([
        "电竞工坊",
        "冠军经理",
        "足球游戏",
        "AI工坊",
        "NBA游戏"
      ]);

      obj.result.components = obj.result.components.map(component => {
        if (!component || !isObj(component))
          return component;

        if (component.code === "match" &&
            isObj(component.data) &&
            Array.isArray(component.data.eventInfo)) {

          component.data.eventInfo =
            component.data.eventInfo.filter(item =>
              !/shaper|activity-static/.test(
                (item && item.jumpLink) || ""
              )
            );

        } else if (
          component.code === "prominentSlot" &&
          isObj(component.data) &&
          Array.isArray(component.data.configs)
        ) {

          component.data.configs =
            component.data.configs
              .filter(x => !x || !blockedTitles.has(x.title))
              .sort((a, b) => {
                const rank = x =>
                  x.title === "赛程" ? 0 :
                  x.title === "主队" ? 1 :
                  (x.title === "数据" ||
                   x.title === "积分榜") ? 2 : 10;

                return rank(a || {}) - rank(b || {});
              });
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
    if (isObj(obj.data))
      obj.data.ratingItems = [];
    break;

  default:
    $done({});
}

$done({
  body: JSON.stringify(obj)
});
