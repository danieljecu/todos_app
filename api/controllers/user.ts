import { Request, Response } from "express";
import { prisma } from "./../utils/db_client";
import { toPublicUser } from "../utils/publicUser";

async function getAllUsers(req: Request, res: Response) {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }

  try {
    const user = await prisma.users.findUnique({
      where: { id: userId },
    });
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.status(200).json(toPublicUser(user));
  } catch (error) {
    res.status(500).json({ error: "Unable to load user" });
  }
}

async function getUser(req: Request, res: Response) {
  const userId = req.user?.id;
  const requestedId = parseInt(String(req.params.user_id), 10);
  if (!userId) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  if (requestedId !== userId) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  try {
    const user = await prisma.users.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        first_name: true,
        last_name: true,
      },
    });
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.status(200).json(user);
  } catch (db_error) {
    res.status(404).json({ error: "User not found" });
  }
}

async function createUser(req: Request, res: Response) {
  res.status(405).json({ error: "Use /register to create an account" });
}

async function updateUser(req: Request, res: Response) {
  res.status(405).json({ error: "Updating users is not supported" });
}

async function deleteUser(req: Request, res: Response) {
  res.status(405).json({ error: "Deleting users is not supported" });
}

export { getAllUsers, getUser, createUser, updateUser, deleteUser };
