import { afterAll, beforeEach, describe, expect, jest, test } from "@jest/globals";
import requireAuth from "../../middleware/auth.js";

const originalJwtSecret = process.env.JWT_SECRET;

describe("authentication requirement middleware", () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    process.env.JWT_SECRET = "test-secret";
    req = { headers: {} };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    next = jest.fn();
  });

  afterAll(() => {
    if (originalJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalJwtSecret;
    }
  });

  test("rejects a request without an authorization header", () => {
    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "login required." });
    expect(next).not.toHaveBeenCalled();
  });

  test("rejects an authorization header without the Bearer scheme", () => {
    req.headers.authorization = "tokenGoesHere";

    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "login required." });
    expect(next).not.toHaveBeenCalled();
  });

  test("rejects an invalid bearer token", () => {
    req.headers.authorization = "Bearer tokenGoesHere";

    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Invalid or expired token" });
    expect(next).not.toHaveBeenCalled();
  });
});
