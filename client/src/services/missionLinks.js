// --- Technical Mission Link Helpers ---
// Tidies up and checks the GitHub and IDE links on Technical missions.
// Each function returns { value, error }. An empty link is allowed and gives a value of null.

// App links that may be opened from a mission. Keep in sync with IDE_LINK_SCHEMES in server/schemas.py.
const IDE_LINK_SCHEMES = [
  "https", "http",
  "vscode", "vscode-insiders", "vscodium", "cursor", "windsurf", "zed",
  "jetbrains", "idea", "pycharm", "webstorm", "phpstorm", "goland", "rider", "clion",
];

export function cleanGithubLink(input) {
  const text = input.trim();
  if (!text) return { value: null, error: "" };

  try {
    // Accepts "github.com/user/repo" as well as the full address
    const url = new URL(`https://${text.replace(/^https?:\/\//i, "")}`);
    const isGithub = url.hostname === "github.com" || url.hostname.endsWith(".github.com");
    if (isGithub) return { value: url.href, error: "" };
  } catch {
    // Not a valid address, so fall through to the error below
  }
  return { value: null, error: "GitHub link must look like https://github.com/user/repo" };
}

export function cleanIdeLink(input) {
  // Paths copied from a terminal or Windows Explorer can be wrapped in quotes
  const text = input.trim().replace(/^(["'])(.*)\1$/, "$2");
  if (!text) return { value: null, error: "" };

  // A plain folder path such as /Users/me/project or C:\project becomes a VS Code link
  if (/^\/(?!\/)/.test(text) || /^[a-z]:[\\/]/i.test(text)) {
    const path = text.replace(/\\/g, "/").replace(/^\//, "");
    const isFile = /\.[^/]+$/.test(path);
    const encoded = encodeURI(path).replace(/#/g, "%23").replace(/\?/g, "%3F");
    return { value: `vscode://file/${encoded}${isFile || path.endsWith("/") ? "" : "/"}`, error: "" };
  }

  const scheme = text.match(/^([a-z][a-z0-9+.-]*):\/\/\S/i)?.[1].toLowerCase();
  if (IDE_LINK_SCHEMES.includes(scheme)) return { value: text, error: "" };
  return {
    value: null,
    error: "IDE link must be a full folder path or an editor link such as vscode://file/...",
  };
}

// True for IDE links that open a web page, such as github.dev, instead of a desktop app
export function isWebLink(link) {
  return /^https?:\/\//i.test(link);
}
