import { describe, expect, it, vi } from "vitest";
import { api, getAccessToken, setAccessToken } from "./api";

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
    ...init
  });
}

describe("api client", () => {
  it("stores the access token after login", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        accessToken: "access-token",
        user: { id: "user-1", email: "user@example.com" }
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const session = await api.login("user@example.com", "password-123");

    expect(session.accessToken).toBe("access-token");
    expect(getAccessToken()).toBe("access-token");
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:4100/auth/login",
      expect.objectContaining({
        method: "POST",
        credentials: "include"
      })
    );
    const headers = fetchMock.mock.calls[0][1].headers as Headers;
    expect(headers.get("Content-Type")).toBe("application/json");
  });

  it("refreshes the session once and retries an authorized request", async () => {
    setAccessToken("expired-token");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ error: { message: "Unauthorized" } }, { status: 401 }))
      .mockResolvedValueOnce(jsonResponse({ accessToken: "fresh-token", user: { id: "user-1", email: "user@example.com" } }))
      .mockResolvedValueOnce(jsonResponse({ user: { id: "user-1", email: "user@example.com" }, profile: null }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await api.me();

    expect(result.user.id).toBe("user-1");
    expect(getAccessToken()).toBe("fresh-token");
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "http://localhost:4100/me",
      "http://localhost:4100/auth/refresh",
      "http://localhost:4100/me"
    ]);
    const retryHeaders = fetchMock.mock.calls[2][1].headers as Headers;
    expect(retryHeaders.get("Authorization")).toBe("Bearer fresh-token");
  });

  it("clears the token and throws ApiError when refresh fails", async () => {
    setAccessToken("expired-token");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ error: { message: "Unauthorized" } }, { status: 401 }))
      .mockResolvedValueOnce(jsonResponse({ error: { message: "Session expired" } }, { status: 401 }))
      .mockResolvedValueOnce(jsonResponse({ error: { message: "Unauthorized" } }, { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(api.me()).rejects.toMatchObject({ status: 401, message: "Unauthorized" });
    expect(getAccessToken()).toBeNull();
  });

  it("does not set JSON content type for file uploads", async () => {
    setAccessToken("access-token");
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        status: "needs_review",
        upload: {},
        message: { id: "m1", conversationId: "c1", role: "assistant", text: "ok" },
        labs: []
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    await api.uploadChatFile("conversation-1", new File(["text"], "labs.txt", { type: "text/plain" }), "Проверь", "labs");

    const headers = fetchMock.mock.calls[0][1].headers as Headers;
    expect(headers.get("Content-Type")).toBeNull();
    expect(headers.get("Authorization")).toBe("Bearer access-token");
  });
});
