/** Keep upstream authentication failures distinct from form validation errors. */
export function signupErrorResponse(error: {
  message: string;
  status?: number;
  code?: string;
}) {
  const upstreamStatus = error.status;
  const status =
    upstreamStatus === 429
      ? 429
      : upstreamStatus && upstreamStatus >= 500
        ? 503
        : upstreamStatus === 401 || upstreamStatus === 403
          ? 503
          : upstreamStatus === 422
            ? 422
            : 400;
  return {
    status,
    body: {
      error:
        status === 503
          ? "Account registration is temporarily unavailable. Please try again later."
          : error.message,
      code:
        error.code ||
        (status === 503 ? "auth_service_unavailable" : "signup_rejected"),
    },
  };
}
