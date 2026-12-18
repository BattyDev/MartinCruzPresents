const demo = new URL("../../", import.meta.url);
const site = new URL("../", demo);

export const siteURL = (path) => new URL(path, site).href;
export const workspaceURL = (path) => new URL(path, demo).href;
export const storageKey = (key) => `${key}:guide`;
export const sessionKey = storageKey("mcp-demo-session");
