import { createModelRules } from '../src/domain/model-rules.mjs';
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const manifest = JSON.parse(await readFile(path.join(root, "codex-feature.json"), "utf8"));
test("registers a service-free Composer model selector", () => {
  assert.equal(manifest.entry.kind, "composer-model-selector");
  assert.equal(manifest.surfaceUrl, undefined);
  assert.equal(manifest.command, undefined);
  assert.equal(manifest.modelSelector.maxVisibleItems, 6);
  assert.equal(manifest.modelSelector.favoriteStorageKey, "codex-model-slider:favorites:v1");
  assert.equal(manifest.modelSelector.reasoningEffortOverrides, undefined);
});

test("keeps provider identity and brand identity separate", () => {
  assert.equal(manifest.modelSelector.providerAliases["opencode-go"], "OpenCode Go");
  const deepseek = manifest.modelSelector.brands.find((brand) => brand.id === "deepseek");
  assert.deepEqual(deepseek.keywords, ["deepseek"]);
  assert.equal(deepseek.icon.resource, "assets/providers/deepseek.svg");
  assert.equal(manifest.modelSelector.providerAliases["meta"], "Meta");
  const muse = manifest.modelSelector.brands.find((brand) => brand.id === "muse");
  assert.deepEqual(muse.keywords, ["muse", "muse-spark"]);
  assert.equal(muse.icon.resource, "assets/providers/muse.svg");
});

test("maps Tencent and OpenCode Go HY models to Hunyuan without broad HY matching", () => {
  const rules = createModelRules();
  const brandForModel = raw => rules.brandForModel(rules.modelIdentity(raw), manifest.modelSelector)?.id ?? null;

  assert.equal(brandForModel("opencode-go/step-5"), "stepfun");
  assert.equal(brandForModel("opencode-go/longcat-2.5"), "longcat");
  assert.equal(brandForModel("opencode-go/jev-1.16"), "opencode");
  assert.equal(brandForModel("opencode-go/hy3"), "hunyuan");
  assert.equal(brandForModel("opencode-go/hunyuan-3"), "hunyuan");
  assert.equal(brandForModel("tencent/model-3"), "hunyuan");
  assert.equal(brandForModel("tencent/hy-3"), "hunyuan");
  assert.equal(brandForModel("tencent/hunyuan-3"), "hunyuan");
  assert.equal(brandForModel("other-provider/hy3"), null);
  assert.equal(brandForModel("opencode-go/hyphen-3"), "opencode");
});

test("ships every configured SVG resource and localized selector copy", async () => {
  const resources = [
    ...Object.values(manifest.modelSelector.icons).map((icon) => icon.resource),
    ...manifest.modelSelector.brands.map((brand) => brand.icon.resource),
  ];
  await Promise.all(resources.map((resource) => access(path.join(root, resource))));
  assert.equal(manifest.modelSelector.strings.searchPlaceholder.en, "Search model");
  assert.equal(manifest.modelSelector.strings.searchPlaceholder["zh-CN"], "搜索模型");
  assert.equal(manifest.modelSelector.strings.noResults["zh-CN"], "未找到模型");
  assert.equal(manifest.modelSelector.strings.unstar.en, "Unstar {model}");
});
