/**
 * 虎扑去广告·自定义开关版核心脚本
 */
const url = $request.url;
let body = $response.body;

if (!body) {
    $done({});
}

// 解析 Loon 传入的开关参数
const args = {};
if (typeof $argument !== "undefined" && $argument) {
    $argument.split(",").forEach(item => {
        const [k, v] = item.split("=");
        if (k) args[k.trim()] = v === "true";
    });
}
// 兼容默认全开
const isEnabled = (key) => args[key] !== false;

try {
    let obj = JSON.parse(body);

    // 1. 开屏与激励免广告弹窗
    if (isEnabled("ad_splash")) {
        if (url.includes("/interfaceAd/getOther")) {
            obj.ads = [];
            obj.ad_code = -41;
        } else if (url.includes("/reward-free-ad/popup") && obj.data) {
            obj.data.showPopup = false;
            obj.data.adpid = 0;
            obj.data.hours = 0;
        }
    }

    // 2. 信息流与新闻流广告
    if (isEnabled("ad_feed")) {
        if (url.includes("/bbsallapi/recommend/v2/getRecommendList") && obj.result) {
            obj.result.ad_flow = [];
            if (obj.result.ad_poster) obj.result.ad_poster.is_ad = 0;
            if (obj.result.ad_inside_pop) obj.result.ad_inside_pop.is_ad = 0;
        } else if (url.includes("/topics/getTopicThreads") && obj.data) {
            obj.data.ad_flow = null;
        } else if (/\/basketballapi\/news\/(recommendNewsCommonList|newsCommonList)/.test(url) && obj.result?.newsCommonItems) {
            obj.result.newsCommonItems = obj.result.newsCommonItems.filter(item => {
                const desc = item?.data?.newsDescribeInfo?.describeInfo || "";
                const link = item?.data?.linkUrl || "";
                const label = item?.data?.newsContentLabel || "";
                return desc !== "AI工坊" && !link.includes("https://hupu.com") && !label.includes("drj_aigame_id");
            });
        }
    }

    // 3. 专区顶部运营横幅
    if (isEnabled("ad_banner") && /\/topics\/[0-9]+(\?|$)/.test(url)) {
        if (obj.data) {
            obj.data.topicResources = [];
            obj.data.operatingBanner = null;
        }
        obj.operatingBanner = null;
    }

    // 4. 「我的」页净化
    if (isEnabled("ad_mine")) {
        if (url.includes("/gallery/getmod2") && obj.data) {
            if (obj.data.game_mod) obj.data.game_mod.game_list = [];
            if (obj.data.mang_mod) obj.data.mang_mod.expert_list = [];
            if (obj.data.zaowu_mod) obj.data.zaowu_mod.play_list = [];
        } else if (url.includes("/bbsallapi/lego/data") && Array.isArray(obj.data?.cards)) {
            const blockCodes = ["advertisement", "multiIcon", "subscribe"];
            obj.data.cards = obj.data.cards.filter(c => !blockCodes.includes(c.code));
        }
    }

    // 5. 评分插眼与播客订阅
    if (isEnabled("ad_score") && url.includes("/bpl/user/score/userspace/score/v2/detail") && obj.data) {
        delete obj.data.subscribeModuleList;
    }

    // 6. 比赛详情页冗余 Tab
    if (isEnabled("ad_match_tab") && url.includes("/matchallapi/liveTabList") && Array.isArray(obj.result?.categoryList)) {
        const blockTabs = ["live_lottery", "live_insight", "live_odds", "live_game"];
        const isBlockedTab = (id) => blockTabs.includes(id) || (typeof id === "string" && id.startsWith("live_custom_"));
        
        obj.result.categoryList = obj.result.categoryList.filter(t => !isBlockedTab(t.categoryId));
        if (isBlockedTab(obj.result.defaultCategoryId)) {
            obj.result.defaultCategoryId = obj.result.categoryList[0]?.categoryId || null;
        }
    }

    // 7 & 8. 首页赛程运营位 & 「主队」Tab置前
    if (url.includes("/bplbffapi/device/v1/nav/content") && Array.isArray(obj.result?.components)) {
        const blockGames = ["电竞工坊", "冠军经理", "足球游戏", "AI工坊", "NBA游戏"];
        obj.result.components.forEach(comp => {
            if (comp.code === "match" && Array.isArray(comp.data?.eventInfo) && isEnabled("ad_home_game")) {
                comp.data.eventInfo = comp.data.eventInfo.filter(e => !/(shaper|activity-static)/.test(e.jumpLink || ""));
            } else if (comp.code === "prominentSlot" && Array.isArray(comp.data?.configs)) {
                if (isEnabled("ad_home_game")) {
                    comp.data.configs = comp.data.configs.filter(c => !blockGames.includes(c.title));
                }
                if (isEnabled("sort_home_team")) {
                    const getOrder = (title) => {
                        if (title === "赛程") return 0;
                        if (title === "主队") return 1;
                        if (title === "数据" || title === "积分榜") return 2;
                        return 10;
                    };
                    comp.data.configs.sort((a, b) => getOrder(a.title) - getOrder(b.title));
                }
            }
        });
    }

    // 9. 搜索栏提示词与榜单
    if (isEnabled("ad_search")) {
        if (url.includes("/search/v2/hintkeylist") && obj.result) {
            obj.result.list = [];
            obj.result.banner = null;
        } else if (url.includes("/bbsrankapi/bff/v1/rating/list") && obj.data) {
            obj.data.ratingItems = [];
        }
    }

    body = JSON.stringify(obj);
} catch (e) {
    console.log("虎扑净化脚本解析异常: " + e.message);
}

$done({ body });
