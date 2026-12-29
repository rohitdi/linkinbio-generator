import { mkdtempSync, readFileSync, renameSync, rmSync, unwatchFile, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";

it("rebuilds after replacing the profile, even after an invalid save", async () => {
  const dir = mkdtempSync(join(tmpdir(), "bio-watch-"));
  const profile = join(dir, "profile.yaml");
  const sample = readFileSync("examples/profile.yaml", "utf8");
  const html = () => readFileSync(join(dir, "index.html"), "utf8");
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const argv = process.argv;
  try {
    writeFileSync(profile, sample);
    process.argv = ["node", "linkinbio", "build", profile, "--watch", "--out", dir, "--theme", "sunset"];
    await import("../src/cli.js");
    const original = html();
    expect(original).toContain("Asha Kulkarni");

    writeFileSync(profile, "name: [");
    await vi.waitFor(() => expect(error).toHaveBeenCalled(), { timeout: 2000 });
    expect(html()).toBe(original);

    const replacement = join(dir, "temp.yaml");
    writeFileSync(replacement, sample.replace("Asha Kulkarni", "Asha Updated"));
    renameSync(replacement, profile);
    await vi.waitFor(() => expect(html()).toContain("Asha Updated"), { timeout: 2000 });
  } finally {
    unwatchFile(profile);
    process.argv = argv;
    error.mockRestore();
    rmSync(dir, { recursive: true, force: true });
  }
});
