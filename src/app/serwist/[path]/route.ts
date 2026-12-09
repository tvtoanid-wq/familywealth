import { spawnSync } from "node:child_process";
import { createSerwistRoute } from "@serwist/turbopack";

// Phiên bản precache: commit git hiện tại (Vercel cung cấp sẵn), dự phòng = thời điểm build
const revision =
  process.env.VERCEL_GIT_COMMIT_SHA ??
  spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf-8" }).stdout?.trim() ??
  String(Date.now());

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  additionalPrecacheEntries: [{ url: "/~offline", revision }],
  swSrc: "src/app/sw.ts",
  useNativeEsbuild: true,
});
