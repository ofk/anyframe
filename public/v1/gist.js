// sandbox 内からは寸法だけを直近の親へ渡す。
if (document.querySelector(".gist")) {
  const anchor = document.currentScript.dataset.anchor;
  if (anchor) {
    // 行 ID には反応せず、ファイルの ID と完全に一致した場合だけ絞る。
    let id = anchor;
    try {
      id = decodeURIComponent(anchor);
    } catch {
      // 不正なエスケープでも高さの通知を続ける。
    }
    const target = document.getElementById(id);
    const selected = target?.matches(".file") && target.closest(".gist-file");
    if (selected) {
      for (const file of document.querySelectorAll(".gist .gist-file")) {
        if (file !== selected) file.remove();
      }
    }
  }
  new ResizeObserver(() => {
    parent.postMessage(
      { height: Math.min(4000, document.body.getBoundingClientRect().height) },
      "*",
    );
  }).observe(document.body);
}
