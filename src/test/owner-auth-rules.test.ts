import { describe, expect, it } from "vitest";
import { isOwnerEmail, isOwnerIdentity, validateNewPassword } from "@/lib/owner-auth-rules";

describe("Owner identity check", () => {
  it("accepts the registered phone 9001455177 with nemirawat@gmail.com", () => {
    expect(isOwnerIdentity("9001455177", "nemirawat@gmail.com")).toBe(true);
    expect(isOwnerIdentity("+91 90014 55177", " NemiRawat@gmail.com ")).toBe(true);
  });
  it("denies a wrong phone", () => {
    expect(isOwnerIdentity("9001455178", "nemirawat@gmail.com")).toBe(false);
  });
  it("denies a wrong email", () => {
    expect(isOwnerIdentity("9001455177", "someone@gmail.com")).toBe(false);
  });
  it("only the registered email can receive a reset link", () => {
    expect(isOwnerEmail("nemirawat@gmail.com")).toBe(true);
    expect(isOwnerEmail("attacker@example.com")).toBe(false);
  });
});

describe("New owner password", () => {
  it("rejects passwords shorter than 12 characters", () => {
    expect(validateNewPassword("Short12abc", "Short12abc")).not.toBeNull();
  });
  it("rejects when confirm does not match", () => {
    expect(validateNewPassword("Vinayak2026Paints", "Vinayak2026Paint")).not.toBeNull();
  });
  it("accepts a 12+ character password with letters and numbers that matches", () => {
    expect(validateNewPassword("Vinayak2026Paints", "Vinayak2026Paints")).toBeNull();
  });
});
