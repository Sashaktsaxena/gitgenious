import JSZip from "jszip";

export async function fetchRepoZip(owner: string, repo: string, ref: string) {
  // Use codeload which serves zip without API pagination and lower overhead
  const url = `https://codeload.github.com/${owner}/${repo}/zip/${ref}`;
  const resp = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      ...(process.env.GITHUB_TOKEN
        ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
        : {}),
    },
  });
  if (!resp.ok) throw new Error(`Zip download failed: ${resp.status}`);
  const buf = Buffer.from(await resp.arrayBuffer());
  return buf;
}

export async function listZipTextFiles(buf: Buffer) {
  const zip = await JSZip.loadAsync(buf);
  const files: Array<{ path: string; getText: () => Promise<string> }> = [];
  const allowExt = new Set([
    "md",
    "ts",
    "tsx",
    "js",
    "jsx",
    "json",
    "yml",
    "yaml",
    "py",
    "go",
    "rs",
    "java",
    "rb",
    "php",
    "css",
    "scss",
    "c",
    "h",
    "cpp",
    "cs",
    "html",
  ]);
  const denyFragments = [
    "/node_modules/",
    "/dist/",
    "/build/",
    "/.expo/",
    "/.next/",
    "/.git/",
    "package-lock.json",
    "pnpm-lock.yaml",
  ];
  zip.forEach((relativePath, file) => {
    if (file.dir) return;
    const path = relativePath.replace(/^([^/]+\/)*/, ""); // strip repo root folder
    if (!path) return;
    if (denyFragments.some((frag) => path.includes(frag))) return;
    const ext = path.split(".").pop() || "";
    if (!allowExt.has(ext)) return;
    files.push({ path, getText: () => file.async("string") });
  });
  return files;
}
