import type { Request, Response } from "express";
import { Role, User } from "../models";
import { ok } from "../utils/response";

export const userController = {
  async list(_req: Request, res: Response) {
    const users = await User.findAll({
      include: [{ model: Role, as: "roles", through: { attributes: [] } }],
      order: [["fullName", "ASC"]],
    });
    return ok(res, users);
  },
};
