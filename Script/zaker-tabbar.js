// ZAKER 精简：去掉底部「本地」Tab（保留资讯、快讯、我的），
// 并去掉「我的」页的「活动中心」和「举报入口」。
//
// 依据 2026-12-27 冷启动抓包和真机验证：
// - app_style.php 的 data 里有 local_tab（本地）和 news_flash_tab
//   （快讯）两个服务端下发的底部 Tab 配置。删掉 local_tab 后本地
//   Tab 消失；但 news_flash_tab 无论删键还是置 null，快讯 Tab
//   都还在，推测 App 有内置默认快讯 Tab，无法通过配置消除，
//   所以快讯保持原样放出，不再处理。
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
    delete data.local_tab; // 本地；快讯无法通过配置消除，保持原样
  }

  $done({ body: JSON.stringify(body) });
})();
