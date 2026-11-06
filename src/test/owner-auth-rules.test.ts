import { describe, expect, it } from "vitest";
import { PRIMARY_SITE_ORIGIN, isFreshRecoverySession, isOwnerEmail, isOwnerIdentity, isResetCooldownActive, ownerSessionHours, safeResetOrigin, validateNewPassword } from "@/lib/owner-auth-rules";

describe("Password reset link destination", () => {
  it("keeps the shop's own website address", () => {
    expect(safeResetOrigin("https://vinayakpaints.lovable.app/x")).toBe(PRIMARY_SITE_ORIGIN);
    expect(safeResetOrigin("http://localhost:8080")).toBe(PRIMARY_SITE_ORIGIN);
  });
  it("reset links go to the live site vinayakpaints.lovable.app", () => {
    expect(PRIMARY_SITE_ORIGIN).toBe("https://vinayakpaints.lovable.app");
  });
  it("the old shop email no longer unlocks admin", () => {
    expect(isOwnerIdentity("9001455177", "nemirawat@gmail.com")).toBe(false);
  });
  it("never points to a foreign website", () => {
    expect(safeResetOrigin("https://evil.example.com")).toBe(PRIMARY_SITE_ORIGIN);
    expect(safeResetOrigin("https://vinayakpaints.lovable.app.evil.com")).toBe(PRIMARY_SITE_ORIGIN);
    expect(safeResetOrigin("not a url")).toBe(PRIMARY_SITE_ORIGIN);
  });
});

describe("Owner identity check", () => {
  it("accepts the registered phone 9001455177 with chetangupta212008@gmail.com", () => {
    expect(isOwnerIdentity("9001455177", "chetangupta212008@gmail.com")).toBe(true);
    expect(isOwnerIdentity("+91 90014 55177", " ChetanGupta212008@gmail.com ")).toBe(true);
  });
  it("denies a wrong phone", () => {
    expect(isOwnerIdentity("9001455178", "chetangupta212008@gmail.com")).toBe(false);
  });
  it("denies a wrong email", () => {
    expect(isOwnerIdentity("9001455177", "someone@gmail.com")).toBe(false);
  });
  it("only the registered email can receive a reset link", () => {
    expect(isOwnerEmail("chetangupta212008@gmail.com")).toBe(true);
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

describe("Saving a new password from the reset link", () => {
  const now = 1_800_000_000;
  it("accepts a session opened from a reset email within 1 hour", () => {
    expect(isFreshRecoverySession([{ method: "recovery", timestamp: now - 600 }], now)).toBe(true);
  });
  it("accepts a reset-link session the auth server records as 'otp'", () => {
    expect(isFreshRecoverySession([{ method: "otp", timestamp: now - 600 }], now)).toBe(true);
  });
  it("rejects an 'otp' reset session older than 1 hour", () => {
    expect(isFreshRecoverySession([{ method: "otp", timestamp: now - 3601 }], now)).toBe(false);
  });
  it("rejects a reset session older than 1 hour", () => {
    expect(isFreshRecoverySession([{ method: "recovery", timestamp: now - 3601 }], now)).toBe(false);
  });
  it("rejects a normal password login session", () => {
    expect(isFreshRecoverySession([{ method: "password", timestamp: now }], now)).toBe(false);
    expect(isFreshRecoverySession(undefined, now)).toBe(false);
  });
});

describe("Reset email cooldown (stops a new email cancelling the previous link)", () => {
  const now = Date.parse("2026-11-03T13:00:00Z");
  it("does not send another reset email within 10 minutes", () => {
    expect(isResetCooldownActive("2026-11-03T12:51:00Z", now)).toBe(true);
  });
  it("allows a new reset email after 10 minutes", () => {
    expect(isResetCooldownActive("2026-11-03T12:49:59Z", now)).toBe(false);
  });
  it("allows the first reset email", () => {
    expect(isResetCooldownActive(null, now)).toBe(false);
  });
});

describe("Owner session length", () => {
  it("Remember me keeps the owner signed in for 30 days", () => {
    expect(ownerSessionHours(true)).toBe(720);
  });
  it("without Remember me access lasts 12 hours", () => {
    expect(ownerSessionHours(false)).toBe(12);
  });
});
