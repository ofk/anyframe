// sandbox 内からは寸法だけを直近の親へ渡す。
if (document.querySelector(".gist")) {
  new ResizeObserver(() => {
    parent.postMessage(
      { height: Math.min(4000, document.body.getBoundingClientRect().height) },
      "*",
    );
  }).observe(document.body);
}
