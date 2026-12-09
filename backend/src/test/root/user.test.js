import { beforeEach, describe, expect, jest, test } from "@jest/globals";

const findMock = jest.fn();

jest.unstable_mockModule("../../models/User.js", () => ({
default: {
    find: findMock,
},
}));

const { default: userRouter } = await import("../../routes/users.js");

const getUsersHandler = userRouter.stack.find(
(layer) => layer.route?.path === "/" && layer.route?.methods?.get,
)?.route.stack[0].handle;

describe("GET /api/user", () => {
let req;
let res;
let sortMock;

beforeEach(() => {
    jest.clearAllMocks();
    req = {};
    res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    };
    sortMock = jest.fn();
});

test("registers a GET / route", () => {
    expect(getUsersHandler).toBeDefined();
});

test("loads users and returns them as JSON", async () => {
    const users = [
    { name: "Alice", email: "alice@example.com", role: "admin" },
    { name: "Bob", email: "bob@example.com", role: "member" },
    ];
    sortMock.mockResolvedValue(users);
    findMock.mockReturnValue({ sort: sortMock });

    await getUsersHandler(req, res);

    expect(res.json).toHaveBeenCalledWith(users);
    expect(res.status).not.toHaveBeenCalled();
});

test("requests only name, email, and role and sorts by name", async () => {
    sortMock.mockResolvedValue([]);
    findMock.mockReturnValue({ sort: sortMock });

    await getUsersHandler(req, res);

    expect(findMock).toHaveBeenCalledWith({}, "name email role");
    expect(sortMock).toHaveBeenCalledWith({ name: 1 });
});

test("returns an empty array when no users exist", async () => {
    sortMock.mockResolvedValue([]);
    findMock.mockReturnValue({ sort: sortMock });

    await getUsersHandler(req, res);

    expect(res.json).toHaveBeenCalledWith([]);
});

test("returns 500 when finding users fails", async () => {
    findMock.mockImplementation(() => {
    throw new Error("Database unavailable");
    });

    await getUsersHandler(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: "Unable to load users." });
});

test("returns 500 when sorting users fails", async () => {
    sortMock.mockRejectedValue(new Error("Sort failed"));
    findMock.mockReturnValue({ sort: sortMock });

    await getUsersHandler(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: "Unable to load users." });
});
});