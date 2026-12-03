import { describe, expect, it } from "vitest";
import { fitWithin, isLocalUploadPath, sniffImageType } from "./event-image";

const bytes = (...b: number[]) => new Uint8Array(b);
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));

describe("sniffImageType", () => {
  it("recognises JPEG, PNG and WebP from their first bytes", () => {
    expect(sniffImageType(bytes(0xff, 0xd8, 0xff, 0xe0))?.mime).toBe("image/jpeg");
    expect(sniffImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))?.ext).toBe("png");
    expect(sniffImageType(bytes(...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WEBP")))?.ext).toBe("webp");
  });
  it("rejects anything else, whatever the file claims to be", () => {
    expect(sniffImageType(bytes(...ascii("<svg onload=alert(1)>")))).toBeNull();
    expect(sniffImageType(bytes(...ascii("GIF89a")))).toBeNull();
    expect(sniffImageType(bytes())).toBeNull();
  });
});

describe("isLocalUploadPath", () => {
  it("accepts files saved by the local fallback", () => {
    expect(isLocalUploadPath("/uploads/event-covers/0b5c9e1a-1f2d-4c3b-9a8e-7f6d5c4b3a21.jpg")).toBe(true);
  });
  it("rejects other paths", () => {
    expect(isLocalUploadPath("/uploads/event-covers/../../secret.jpg")).toBe(false);
    expect(isLocalUploadPath("/uploads/event-covers/a.svg")).toBe(false);
    expect(isLocalUploadPath("//evil.example/uploads/event-covers/a.jpg")).toBe(false);
  });
});

describe("fitWithin", () => {
  it("scales the longest side down to the limit", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(1000, 2000, 500)).toEqual({ width: 250, height: 500 });
  });
  it("never scales small images up", () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });
});
