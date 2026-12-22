import { beforeEach, describe, expect, it, vi } from "vitest";
import { parseDisplay } from "@/components/site/display";
import { KEEP_SECONDS, sessionLifetime } from "@/lib/auth-cookies";

const auth = {
  signInWithPassword: vi.fn(), signUp: vi.fn(), signInWithOtp: vi.fn(), resetPasswordForEmail: vi.fn(), updateUser: vi.fn(), signOut: vi.fn(),
};
const jar = { set: vi.fn(), delete: vi.fn() };
const deleteLogin = vi.fn();
const deleteLearner = vi.fn();
vi.mock("@/lib/auth", () => ({ supabaseServer: async () => ({ auth }), getAccount: async () => ({ id: "u1", email: "maya@example.com" }) }));
vi.mock("@/lib/account", () => ({ deleteLogin: (id: string) => deleteLogin(id) }));
vi.mock("@/lib/db/client", () => ({ getDb: async () => "db" }));
vi.mock("@/lib/db/repo", () => ({ deleteLearner: (db: unknown, id: string) => deleteLearner(db, id) }));
vi.mock("next/headers", () => ({ cookies: async () => jar }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(`redirect ${to}`); } }));
const { changePassword, deleteAccount, logIn, requestPasswordReset, sendSignInLink, signUp } = await import("@/app/auth-actions");

const PASSWORD = "four random words";
let person = 0;
/** A new address each time, so the tries-per-minute limit doesn't join tests together. */
function form(fields: Record<string, string> = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ email: `p${++person}@example.com`, password: PASSWORD, ...fields })) data.set(key, value);
  return data;
}
const agreed = { adult: "on", terms: "on" };

beforeEach(() => {
  vi.resetAllMocks();
  for (const call of Object.values(auth)) call.mockResolvedValue({ data: { session: null }, error: null });
  vi.stubEnv("OWNER_LEGAL_NAME", "Test Company");
  vi.stubEnv("OWNER_ADDRESS", "1 Test Street");
  vi.stubEnv("OWNER_EMAIL", "owner@example.com");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("login", () => {
  it("goes to the app, and keeps the device logged in only when asked", async () => {
    await expect(logIn(null, form())).rejects.toThrow("redirect /");
    expect(jar.delete).toHaveBeenCalledWith("m3n-keep");
    await expect(logIn(null, form({ keep: "on" }))).rejects.toThrow("redirect /");
    expect(jar.set).toHaveBeenCalledWith("m3n-keep", "1", expect.objectContaining({ httpOnly: true, maxAge: KEEP_SECONDS }));
  });

  it("doesn't say whether the email or the password was wrong", async () => {
    auth.signInWithPassword.mockResolvedValue({ data: {}, error: { code: "invalid_credentials", status: 400 } });
    expect((await logIn(null, form())).message).toBe("That email and password don't match.");
  });

  it("stops repeated guesses at one account", async () => {
    auth.signInWithPassword.mockResolvedValue({ data: {}, error: { code: "invalid_credentials", status: 400 } });
    const tries = form({ email: "Target@example.com" });
    for (let i = 0; i < 6; i++) await logIn(null, tries);
    expect((await logIn(null, form({ email: "target@example.com" }))).message).toMatch(/^Too many tries/);
    expect(auth.signInWithPassword).toHaveBeenCalledTimes(6);
  });
});

describe("sign-up", () => {
  it("needs a long password, an adult and agreement to the terms", async () => {
    expect((await signUp(null, form({ ...agreed, password: "short" }))).message).toContain("12 characters");
    expect((await signUp(null, form({ ...agreed, password: "é".repeat(40) }))).message).toContain("too long");
    expect((await signUp(null, form({ terms: "on" }))).message).toContain("18");
    expect((await signUp(null, form({ adult: "on" }))).message).toContain("terms");
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it("stays closed until the owner's details are filled in", async () => {
    vi.stubEnv("OWNER_EMAIL", "");
    expect((await signUp(null, form(agreed))).message).toBe("Sign-ups aren't open yet.");
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it("records which terms were accepted, and gives the same answer for a taken email", async () => {
    const fresh = await signUp(null, form(agreed));
    expect(auth.signUp.mock.calls[0][0].options.data).toMatchObject({ terms_version: expect.any(String), terms_accepted_at: expect.any(String) });
    auth.signUp.mockResolvedValue({ data: { session: null }, error: { code: "user_already_exists" } });
    expect(await signUp(null, form(agreed))).toEqual(fresh);
  });
});

it("never creates an account from a login link, or reveals who has one", async () => {
  const known = await sendSignInLink(null, form());
  expect(auth.signInWithOtp.mock.calls[0][0].options.shouldCreateUser).toBe(false);
  auth.signInWithOtp.mockResolvedValue({ data: {}, error: { code: "otp_disabled" } });
  expect(await sendSignInLink(null, form())).toEqual(known);
});

it("sends reset links back to the reset page", async () => {
  await requestPasswordReset(null, form());
  expect(auth.resetPasswordForEmail.mock.calls[0][1].redirectTo).toMatch(/\/auth\/callback\?next=reset$/);
});

it("signs out other devices after a password change", async () => {
  expect((await changePassword(null, form({ current: "the old password" }))).ok).toBe(true);
  expect(auth.updateUser).toHaveBeenCalledWith({ password: PASSWORD, current_password: "the old password" });
  expect(auth.signOut).toHaveBeenCalledWith({ scope: "others" });
});

describe("account deletion", () => {
  it("needs the word DELETE", async () => {
    expect((await deleteAccount(null, form({ confirm: "yes" }))).message).toContain("DELETE");
    expect(deleteLogin).not.toHaveBeenCalled();
  });

  it("removes the login and the data of the signed-in person", async () => {
    await expect(deleteAccount(null, form({ confirm: "delete" }))).rejects.toThrow("redirect /login?deleted=1");
    expect(deleteLogin).toHaveBeenCalledWith("u1");
    expect(deleteLearner).toHaveBeenCalledWith("db", "u1");
  });

  it("doesn't claim success when it fails", async () => {
    deleteLogin.mockRejectedValue(new Error("down"));
    expect((await deleteAccount(null, form({ confirm: "DELETE" }))).ok).toBeUndefined();
    expect(auth.signOut).not.toHaveBeenCalled();
  });
});

it("ends login cookies with the session unless kept, and never revives a deleted one", () => {
  expect(sessionLifetime({ path: "/", maxAge: 999 }, false)).toEqual({ path: "/" });
  expect(sessionLifetime({ path: "/", maxAge: 999 }, true)).toEqual({ path: "/", maxAge: KEEP_SECONDS });
  expect(sessionLifetime({ path: "/", maxAge: 0 }, true)).toEqual({ path: "/", maxAge: 0 });
});

it("falls back to normal display settings when the saved ones are damaged", () => {
  expect(parseDisplay('{"text":"larger","lessMotion":true}')).toEqual({ text: "larger", lessMotion: true });
  for (const bad of [null, "{", '{"text":"<script>"}', "[]"]) expect(parseDisplay(bad)).toEqual({ text: "normal", lessMotion: false });
});
