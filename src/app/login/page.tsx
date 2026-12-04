import LoginForm from "./login-form";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value;
  return (
    <LoginForm
      errorCode={first(params.error)}
      next={first(params.next) || first(params.redirect)}
    />
  );
}
