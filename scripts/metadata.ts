import { widths } from "../src/v1/width.ts";
import { samples } from "../src/v1/providers/examples.ts";
import { catalog } from "../src/v1/providers/index.ts";
const pixel = { type: "integer", minimum: 1, maximum: Number.MAX_SAFE_INTEGER };
function variant(type: string, properties: Record<string, object>, provider = false) {
  return {
    type: "object",
    required: [
      "source",
      "version",
      "id",
      "type",
      ...Object.keys(properties),
      ...(provider ? ["provider"] : []),
    ],
    properties: {
      source: { const: "embed" },
      version: { const: 1 },
      id: { anyOf: [{ type: "null" }, { type: "string", pattern: "^[a-zA-Z0-9_-]{1,64}$" }] },
      type: { const: type },
      provider: { type: "string", minLength: 1 },
      ...properties,
    },
  };
}
export const schema = {
  oneOf: [
    variant("ready", { sizing: { const: "content" } }, true),
    variant(
      "ready",
      { sizing: { const: "ratio" }, ratio: { type: "number", minimum: 0.25, maximum: 4 } },
      true,
    ),
    variant("ready", { sizing: { const: "fixed" }, recommendedHeight: pixel }, true),
    variant("rendered", {}, true),
    variant("resize", { width: pixel, height: pixel }),
    variant("unsupported", {}),
    variant("error", {
      code: { enum: ["load_failed", "timeout", "not_found", "rate_limited", "config_required"] },
    }),
  ],
};
export const providers = catalog.map(
  ({
    id,
    embedOnly = false,
    originalUrl,
    name,
    hosts,
    sizing,
    parameters,
    documentation,
    urlPatterns,
  }) => ({
    id,
    name,
    hosts,
    embedOnly,
    originalUrl,
    sizing,
    parameters: [...parameters, "maxWidth", "align"],
    maxWidth: widths.get(id)?.maxWidth,
    minWidth: widths.get(id)?.minWidth,
    documentation,
    urlPatterns,
    examples: samples.filter((item) => item.provider === id).map((item) => item.url),
    theme: parameters.includes("theme"),
    language: parameters.includes("lang"),
    requiresConfiguration: false,
  }),
);
export const listing = providers
  .map((p) => {
    const label = p.embedOnly ? p.sizing + ", embed URL only" : p.sizing;
    const sample = `- [${p.name}](${p.examples[0]}) (${label})`;
    return [sample, ...p.urlPatterns.map((pattern) => "  - `" + pattern + "`")].join("\n");
  })
  .join("\n");
export const guide = `# anyframe

Embed public content on a separate HTTPS origin. Resolve ./v1/ relative to this directory.
Set the fragment with URLSearchParams({ url, id, theme, lang, privacy, maxWidth, align }). Never include secrets.
Use maxWidth (1–4000 CSS px) and align (left, center or right, default center) in the anyframe fragment. Respect each provider’s maxWidth. A minWidth applies inside the embed only.
Omit privacy for enhanced privacy. Only use privacy=standard when explicitly requested for a service listing privacy in parameters. External requests and cookies are still possible.
For Google Forms only, include allow-forms in the outer iframe sandbox. For embedOnly entries use the official iframe src as url. Only use formats listed in [providers](./v1/providers.json).
Verify message origin, source, id and version. [Events](./v1/schema.json) include ready, rendered, resize, error and unsupported.
Register [attachResize](./v1/resize.js) before assigning src. [Types](./v1/types.d.ts) · [Compare automatic resizing](./resize/)
Rendered does not guarantee playback. Sizes refer to the embed box. Never promise access to the inner document or support for unknown services.
`;
