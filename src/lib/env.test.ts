import { describe, expect, it } from "vitest";
import { readPublicEnv } from "./env";

const KEY = "sb_publishable_abcdefghijklmnopqrstuvwxyz";

describe("readPublicEnv", () => {
  it("chưa cấu hình → null (bản preview chưa nối database)", () => {
    expect(readPublicEnv({})).toBeNull();
  });

  it("cấu hình đúng → trả về giá trị", () => {
    expect(readPublicEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: KEY }))
      .toEqual({ NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: KEY });
  });

  it("thiếu khóa → báo lỗi tiếng Việt", () => {
    expect(() => readPublicEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co" })).toThrow(/Cấu hình .env.local chưa đúng/);
  });

  it("URL http (không phải localhost) → từ chối", () => {
    expect(() => readPublicEnv({ NEXT_PUBLIC_SUPABASE_URL: "http://abc.supabase.co", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: KEY }))
      .toThrow(/https/);
  });

  it("dán nhầm khóa bí mật sb_secret_ → từ chối", () => {
    expect(() => readPublicEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_secret_abcdefghijklmnopqrstuvwxyz" }))
      .toThrow(/khóa bí mật/);
  });
});
