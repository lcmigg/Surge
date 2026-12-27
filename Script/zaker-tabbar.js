// ZAKER 精简：底部只保留「资讯」和「我的」，并去掉「我的」页的
// 「活动中心」和「举报入口」。
//
// 依据 2026-12-27 冷启动抓包：
// - app_style.php 的 data 里有 local_tab（本地）和 news_flash_tab
//   （快讯）两个服务端下发的底部 Tab 配置，「资讯」「我的」不在
//   配置里，推测是 App 原生固定的。删掉 local_tab 后本地 Tab 消失，
//   但删掉 news_flash_tab 后快讯仍在，推测 App 有内置默认快讯 Tab，
//   所以改为把 news_flash_tab 置为 null。
// - mytab_toolbtn.php 的 data.list 就是「我的」页的按钮列表，
//   活动中心 key=zaker_club，举报入口 key=reporting_portal，
//   把这两项从 list 里过滤掉。

(function main() {
  // 开关关闭时原样放行。$argument 由插件 [Argument] 传入。
  const enabled =
    typeof $argument === "undefined" ||
    !$argument ||
    typeof $argument !== "object"
      ? true
      : $argument.simplifyTabBar !== false;
  if (!enabled) return $done({});

  let body;
  try {
    body = JSON.parse($response.body);
  } catch (e) {
    return $done({});
  }

  const data = body && typeof body === "object" ? body.data : null;
  if (!data || typeof data !== "object") return $done({});

  const url =
    typeof $request !== "undefined" && $request ? $request.url || "" : "";

  if (url.indexOf("mytab_toolbtn.php") !== -1) {
    if (Array.isArray(data.list)) {
      data.list = data.list.filter(function (item) {
        return (
          item &&
          item.key !== "zaker_club" && // 活动中心
          item.key !== "reporting_portal" && // 举报入口
          item.name !== "活动中心" &&
          item.name !== "举报入口"
        );
      });
    }
  } else {
    delete data.local_tab; // 本地
    data.news_flash_tab = null; // 快讯：删键会触发内置默认，改置空
  }

  $done({ body: JSON.stringify(body) });
})();
