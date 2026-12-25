// PUBLIC_URL is "" or "." for root builds and may end with a slash (GitHub
// Pages uses /todos_app), while react-router needs a clean sub-path or none.
export const getRouterBasename = (
  publicUrl: string | undefined = process.env.PUBLIC_URL
): string | undefined => {
  if (!publicUrl) {
    return undefined;
  }
  const { pathname } = new URL(publicUrl, "http://localhost");
  return pathname.replace(/\/+$/, "") || undefined;
};
