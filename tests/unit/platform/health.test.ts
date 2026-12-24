// @vitest-environment node
import { createServer, type AddressInfo, type Socket } from "node:net";
import { afterEach, expect, test, vi } from "vitest";
import { checkDatabase } from "@/platform/db/health";

afterEach(() => vi.unstubAllEnvs());

test("a stalled query is reported in time and its connection is closed", async () => {
  // Accepts the login (AuthenticationOk, ReadyForQuery), then never answers.
  const ready = Buffer.from([0x52, 0, 0, 0, 8, 0, 0, 0, 0, 0x5a, 0, 0, 0, 5, 0x49]);
  const sockets: Socket[] = [];
  let queried = false;
  const server = createServer((socket) => {
    sockets.push(socket);
    socket.on("error", () => {});
    socket.once("data", () => {
      socket.write(ready);
      socket.on("data", () => (queried = true));
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as AddressInfo;
  vi.stubEnv("APP_ENV", "local");
  vi.stubEnv("DATABASE_URL", `postgresql://USER:PASSWORD@127.0.0.1:${port}/DATABASE`);

  try {
    const started = Date.now();
    expect(await checkDatabase()).toEqual({ ok: false, error: { kind: "temporarily_unavailable" } });
    expect(Date.now() - started).toBeLessThan(5000);
    expect(queried).toBe(true);
    expect(sockets).toHaveLength(1);
    await vi.waitFor(() => expect(sockets[0].destroyed).toBe(true), 2000);
  } finally {
    sockets.forEach((socket) => socket.destroy());
    server.close();
  }
}, 15_000);
