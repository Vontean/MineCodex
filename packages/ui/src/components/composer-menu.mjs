// 与原生 Add 一样锚定输入框主体；diff 与请求队列不参与位置计算。
export function installComposerMenu(signal, ui) {
  return {
    composerMenu(node, anchor, { gap = 4, maxHeight = 320 } = {}) {
      const body = anchor.closest("[data-composer-body]");
      if (!body) throw new Error("Composer body is unavailable");
      ui.surface(node, "composer-menu");
      ui.layer(node, "floating");
      const rect = body.getBoundingClientRect();
      const root = anchor.closest("[data-codex-composer-root], [data-chatgpt-composer], [data-thread-find-composer][data-composer-placement]");
      const nativeSide = anchor.closest("[data-dropdown-overlay-side]")?.getAttribute("data-dropdown-overlay-side");
      // 新会话跟随原生 Add 方向，不能仅凭 home 将 Codex 模式改为向下。
      const preferBelow = root?.getAttribute("data-composer-placement") === "home" && nativeSide === "bottom";
      let top = rect.top;
      let aboveSpace = top - gap - 16;
      const belowSpace = innerHeight - rect.bottom - gap - 16;
      // 长草稿占满视口时退回工具栏锚点，允许菜单覆盖编辑区。
      if (Math.max(aboveSpace, belowSpace) < 160) {
        top = anchor.getBoundingClientRect().top;
        aboveSpace = top - gap - 16;
      }
      const below = preferBelow ? belowSpace >= Math.min(200, aboveSpace) : aboveSpace < Math.min(200, belowSpace);
      const style = getComputedStyle(node);
      const limit = style.getPropertyValue?.("--mcx-max-height-suggestion-menu")?.trim();
      if (limit?.endsWith("px")) maxHeight = Number.parseFloat(limit) || maxHeight;
      const zoom = Number.parseFloat(style.zoom) || 1;
      node.style.left = `${rect.left / zoom}px`;
      node.style.top = `${(below ? rect.bottom + gap : top - gap) / zoom}px`;
      node.style.transform = below ? "translateY(0)" : "translateY(-100%)";
      node.style.width = `${rect.width / zoom}px`;
      const availableHeight = below ? belowSpace : aboveSpace;
      node.style.maxHeight = `${Math.max(0, Math.min(maxHeight, availableHeight / zoom))}px`;
      return node;
    },
  };
}
