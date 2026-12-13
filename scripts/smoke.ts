const baseUrl = process.env.APP_URL ?? "http://localhost:3000";

async function check(path: string) {
  const response = await fetch(`${baseUrl}${path}`);
  console.log(`${path}: ${response.status}`);
  if (!response.ok && path !== "/api/delivery/health") {
    throw new Error(`Smoke check failed: ${path}`);
  }
}

async function main() {
  await check("/");
  await check("/about");
  await check("/privacy");
  await check("/terms");
  await check("/api/delivery/health");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
