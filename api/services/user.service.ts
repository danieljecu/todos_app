import { prisma } from "../utils/db_client";

async function getUserByEmail(email: string) {
  return prisma.users.findFirst({
    where: { email },
  });
}

async function getUserByUsername(username: string) {
  return prisma.users.findFirst({
    where: { username },
  });
}

async function getUserById(id: number) {
  return prisma.users.findUnique({
    where: { id },
  });
}

async function createNewUser({
  username,
  email,
  hashPassword,
  first_name,
  last_name,
}: {
  username: string;
  email: string;
  hashPassword: string;
  first_name?: string;
  last_name?: string;
}) {
  return prisma.users.create({
    data: {
      username,
      email,
      password: hashPassword,
      first_name,
      last_name,
    },
    select: {
      id: true,
      email: true,
      username: true,
      first_name: true,
      last_name: true,
    },
  });
}

export { getUserById, getUserByEmail, getUserByUsername, createNewUser };
