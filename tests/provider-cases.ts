import { providers } from "../scripts/metadata.ts";
// 第三者の回答フォームは公開一覧に追加しない。
const verificationOnly = new Map([
  [
    "googleforms",
    [
      "https://docs.google.com/forms/d/e/1FAIpQLSeChqhovV70FbILIlfeo8K5UL9q3hfjPkngEe4IJkXMmCbawg/viewform",
    ],
  ],
]);
export const cases = providers.map(({ id, sizing, examples }) => ({
  id,
  sizing,
  minimum: sizing === "content" ? 3 : 2,
  urls: [...examples, ...(verificationOnly.get(id) ?? [])],
}));
