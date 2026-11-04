import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
const root = process.env.OPENCLAW_PARSER_CHECK_ROOT || "/app";
const require = createRequire(`${root}/package.json`);
function packageVersion(entry) {
  let dir = path.dirname(entry);
  while (!fs.existsSync(path.join(dir, "package.json"))) dir = path.dirname(dir);
  return JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")).version;
}
const sdkEntry = require.resolve("@modelcontextprotocol/sdk/validation/ajv-provider.js");
const sdkRequire = createRequire(sdkEntry);
const ajvRequire = createRequire(sdkRequire.resolve("ajv"));
assert.equal(packageVersion(ajvRequire.resolve("fast-uri")), "4.2.3");
const uri = ajvRequire("fast-uri");
assert.ok(uri.parse("%6Aavascript:alert(1)").error);
assert.ok(uri.parse("http://ev\til.com/p").error);
assert.equal(uri.normalize("../x"), "../x");
assert.equal(
  uri.resolve("https://example.test/a/b", uri.normalize("../x")),
  "https://example.test/x",
);
const { AjvJsonSchemaValidator } = await import(pathToFileURL(sdkEntry).href);
const provider = new AjvJsonSchemaValidator();
assert.throws(() => provider.getValidator({ $id: "%6Aavascript:alert(1)", type: "object" }));
const validate = provider.getValidator({
  $id: "https://example.test/tool.json",
  type: "object",
  properties: { value: { $ref: "#/$defs/value" } },
  required: ["value"],
  $defs: { value: { type: "string" } },
});
assert.equal(validate({ value: "ok" }).valid, true);
assert.equal(validate({ value: 1 }).valid, false);
const tomlRequire = fs.existsSync(`${root}/dist/extensions/codex/package.json`)
  ? createRequire(`${root}/dist/extensions/codex/package.json`)
  : require;
assert.equal(packageVersion(tomlRequire.resolve("smol-toml")), "1.9.0");
const { parse, stringify } = tomlRequire("smol-toml");
const config = parse(
  'allowed_approval_policies = ["on-request"]\nallowed_sandbox_modes = ["workspace-write"]\n[model_providers.openai]\nbase_url = "https://example.test/v1"\n[projects."/workspace/example"]\ntrust_level = "trusted"\n',
);
assert.equal(Object.getPrototypeOf(config), null);
assert.equal(JSON.stringify(parse(stringify(config))), JSON.stringify(config));
const many = parse(Array.from({ length: 5000 }, (_, i) => `k${i} = ${i}`).join("\n"));
assert.equal(many.k4999, 4999);
assert.equal(Object.keys(many).length, 5000);
console.log(
  JSON.stringify({
    check: "installed-parsers",
    uri: "4.2.3",
    toml: "1.9.0",
    actualMcpAjv: true,
    configRoundTrip: true,
    node: process.version,
  }),
);
