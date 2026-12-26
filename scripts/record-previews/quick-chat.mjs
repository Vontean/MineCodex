// 前置状态：侧栏可见；历史会话标题在录制时自动加轻度模糊。
import { shoot, connect } from "./lib.mjs";
// 录制用薄码：只模糊历史会话标题，日期与面板保持清晰。
const BLUR = `(() => { const s = document.createElement("style"); s.id = "demo-blur"; s.textContent = "[data-floating-chat-surface] ul li:not(:first-child) button > span.truncate{filter:blur(4px)}"; document.head.append(s); })()`;
setTimeout(() => { console.log("TIMEOUT"); process.exit(2); }, 120000);
const vis = s => `[...document.querySelectorAll('${s}')].find(e => e.offsetWidth)`;

await shoot("quick-chat", {
  posterAt: 0.7,
  async prepare({ d, rect, center, sleep, key, cdp }) {
    await cdp.evaluate(BLUR);
    for (let i = 0; i < 2; i++) { await key("Escape", "Escape", 0, 27); await sleep(250); }
    const m = await rect(vis("[data-floating-chat-surface] button[aria-label=\"Minimize chat\"]"));
    if (m) { await d.moveTo(...center(m), 200); await d.click(); await sleep(800); }
    await d.moveTo(560, 180, 200);
  },
  async act({ d, rect, center, sleep }) {
    const row = await rect(`[...document.querySelectorAll('a,button')].find(e => e.offsetWidth && e.textContent.trim() === 'New chat')`);
    await d.frame([row], 10); await sleep(150);
    await d.moveTo(row.x + row.width * 0.55, row.y + row.height / 2, 450); await sleep(350);
    const entry = await rect(vis("[data-mcx-quick-chat-entry]"));
    await d.frame([row, entry], 10);
    await d.moveTo(...center(entry), 250); await d.click(); await sleep(900);     // 侧栏打开
    const bar = await rect(vis("[data-floating-chat-surface]"));
    await d.frame([bar], 12);
    await d.moveTo(bar.x + bar.width * 0.35, bar.y + bar.height / 2, 600); await sleep(450);
    const close = await rect(vis("[data-mcx-quick-chat-close]"));
    await d.frame([bar, close], 12);
    await d.moveTo(...center(close), 300); await d.click(); await sleep(800);
  },
});
{ const c = await connect(); await c.evaluate(`document.getElementById('demo-blur')?.remove()`); }
process.exit(0);
