type UserRecord = {
  id: number;
  email?: string | null;
  username?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  password?: string | null;
};

export function toPublicUser(user: UserRecord) {
  return {
    id: user.id,
    email: user.email ?? null,
    username: user.username ?? null,
    first_name: user.first_name ?? null,
    last_name: user.last_name ?? null,
  };
}
