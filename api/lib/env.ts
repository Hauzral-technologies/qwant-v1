import "dotenv/config";

function optionalEnv(name: string): string {
  const value = process.env[name];
  if (!value && process.env.NODE_ENV === "production") {
    console.warn(`[AI Studio] Environment variable not set: ${name}`);
  }
  return value ?? "";
}

export const env = {
  appId: optionalEnv("APP_ID"),
  appSecret: optionalEnv("APP_SECRET"),
  isProduction: process.env.NODE_ENV === "production",
  databaseUrl: optionalEnv("DATABASE_URL"),
  kimiAuthUrl: optionalEnv("KIMI_AUTH_URL"),
  kimiOpenUrl: optionalEnv("KIMI_OPEN_URL"),
  ownerUnionId: process.env.OWNER_UNION_ID ?? "",
};
