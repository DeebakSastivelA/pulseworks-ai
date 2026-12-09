import { describe, expect, jest, test } from "@jest/globals";

const createTaskMock = jest.fn();

jest.unstable_mockModule("../../models/Task.js", () => ({
  default: {
    create: createTaskMock,
  },
}));

jest.unstable_mockModule("../../models/wsUserMap.js", () => ({
  default: {},
}));

const { default: taskRouter } = await import("../../routes/tasks.js");
const createTaskHandler = taskRouter.stack.find(
  (layer) => layer.route?.path === "/" && layer.route?.methods?.post,
)?.route.stack[0].handle;

describe("POST /api/tasks", () => {
  test("creates a task for the authenticated user", async () => {
    const task = { _id: "task-1", title: "Task 1 from the test API" };
    createTaskMock.mockResolvedValue(task);
    const req = {
      body: {
        title: task.title,
        owner: "Test User",
      },
      user: {
        userId: "user-1",
      },
      app: {
        get: jest.fn(),
      },
    };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };

    await createTaskHandler(req, res);

    expect(createTaskMock).toHaveBeenCalledWith({
      title: task.title,
      description: "",
      status: "todo",
      owner: "Test User",
      taskVisibility: "Private",
      workspaceId: undefined,
      userId: "user-1",
    });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(task);
  });
});
