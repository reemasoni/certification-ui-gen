import { describe, it, expect, vi, beforeEach } from "vitest";
import { createProject } from "../create-project";

vi.mock("@/lib/auth", () => ({
  getSession: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    project: {
      create: vi.fn(),
    },
  },
}));

import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const mockGetSession = vi.mocked(getSession);
const mockProjectCreate = vi.mocked(prisma.project.create);

const mockSession = {
  userId: "user-123",
  email: "user@example.com",
  expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
};

const mockProject = {
  id: "proj-1",
  name: "My Project",
  userId: "user-123",
  messages: "[]",
  data: "{}",
  createdAt: new Date(),
  updatedAt: new Date(),
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("createProject", () => {
  it("throws Unauthorized when there is no session", async () => {
    mockGetSession.mockResolvedValue(null);

    await expect(
      createProject({ name: "Test", messages: [], data: {} })
    ).rejects.toThrow("Unauthorized");

    expect(mockProjectCreate).not.toHaveBeenCalled();
  });

  it("returns the created project on success", async () => {
    mockGetSession.mockResolvedValue(mockSession);
    mockProjectCreate.mockResolvedValue(mockProject);

    const result = await createProject({
      name: "My Project",
      messages: [],
      data: {},
    });

    expect(result).toEqual(mockProject);
  });

  it("calls prisma.project.create with the correct data", async () => {
    mockGetSession.mockResolvedValue(mockSession);
    mockProjectCreate.mockResolvedValue(mockProject);

    await createProject({ name: "My Project", messages: [], data: {} });

    expect(mockProjectCreate).toHaveBeenCalledWith({
      data: {
        name: "My Project",
        userId: "user-123",
        messages: "[]",
        data: "{}",
      },
    });
  });

  it("JSON-serializes non-trivial messages and data before storing", async () => {
    mockGetSession.mockResolvedValue({ ...mockSession, userId: "user-456" });
    mockProjectCreate.mockResolvedValue({ ...mockProject, userId: "user-456" });

    const messages = [{ role: "user", content: "Hello" }];
    const data = { files: { "index.tsx": "export default function App() {}" } };

    await createProject({ name: "Rich Project", messages, data });

    expect(mockProjectCreate).toHaveBeenCalledWith({
      data: {
        name: "Rich Project",
        userId: "user-456",
        messages: JSON.stringify(messages),
        data: JSON.stringify(data),
      },
    });
  });

  it("stores empty messages and data as '[]' and '{}'", async () => {
    mockGetSession.mockResolvedValue({ ...mockSession, userId: "user-789" });
    mockProjectCreate.mockResolvedValue({ ...mockProject, userId: "user-789" });

    await createProject({ name: "Empty Project", messages: [], data: {} });

    const callArgs = mockProjectCreate.mock.calls[0][0].data;
    expect(callArgs.messages).toBe("[]");
    expect(callArgs.data).toBe("{}");
  });

  it("propagates database errors", async () => {
    mockGetSession.mockResolvedValue(mockSession);
    mockProjectCreate.mockRejectedValue(new Error("DB connection failed"));

    await expect(
      createProject({ name: "My Project", messages: [], data: {} })
    ).rejects.toThrow("DB connection failed");
  });
});
