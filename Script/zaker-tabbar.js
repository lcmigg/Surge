// ZAKER 底部 Tab 精简：只保留「资讯」和「我的」
//
// 依据 2026-12-27 冷启动抓包：
// GET https://iphone.myzaker.com/zaker/app_style.php
// 返回的 data 里有 local_tab（本地）和 news_flash_tab（快讯）两个
// 服务端下发的底部 Tab 配置，而「资讯」「我的」不在配置里，
// 推测是 App 原生固定的。删掉这两个键后，底部应只剩资讯和我的。
// 若删键后 App 仍显示或异常，可改成 data.local_tab = null 再试。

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
  if (data && typeof data === "object") {
    delete data.local_tab; // 本地
    delete data.news_flash_tab; // 快讯
  }

  $done({ body: JSON.stringify(body) });
})();
