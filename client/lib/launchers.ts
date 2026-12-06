export const VSCODE_ONLINE_URL = "https://vscode.dev";
export const VIDEO_EDITOR_URL = "https://clipchamp.com/en/video-editor/";

export function launchVsCode(): void {
  if (typeof window === "undefined") return;
  window.open(VSCODE_ONLINE_URL, "_blank", "noopener,noreferrer");
}

export function launchVideoEditor(): void {
  if (typeof window === "undefined") return;
  window.open(VIDEO_EDITOR_URL, "_blank", "noopener,noreferrer");
}
