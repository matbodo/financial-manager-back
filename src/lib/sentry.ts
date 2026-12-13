import * as Sentry from "@sentry/node";

const isProduction = process.env.NODE_ENV === "production";
const dsn = process.env.SENTRY_DSN;

if (isProduction && dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV,
    tracesSampleRate: 0.2,
  });
}

export { Sentry };
