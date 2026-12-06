import { afterEach, describe, expect, it, vi } from "vitest";
import {
  launchVideoEditor,
  launchVsCode,
  VSCODE_ONLINE_URL,
  VIDEO_EDITOR_URL,
} from "../../lib/launchers";

describe("editor launchers", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("exposes the correct editor URLs", () => {
    expect(VSCODE_ONLINE_URL).toBe("https://vscode.dev");
    expect(VIDEO_EDITOR_URL).toContain("clipchamp.com");
  });

  it("launchVsCode opens vscode.dev in a new tab", () => {
    const open = vi.fn();
    vi.stubGlobal("window", { open });

    launchVsCode();

    expect(open).toHaveBeenCalledWith(
      "https://vscode.dev",
      "_blank",
      "noopener,noreferrer"
    );
  });

  it("launchVideoEditor opens Clipchamp in a new tab", () => {
    const open = vi.fn();
    vi.stubGlobal("window", { open });

    launchVideoEditor();

    expect(open).toHaveBeenCalledWith(
      VIDEO_EDITOR_URL,
      "_blank",
      "noopener,noreferrer"
    );
  });

  it("does nothing when window is undefined (SSR)", () => {
    // In the node test environment window is already undefined;
    // the launchers must guard against it instead of throwing.
    expect(() => launchVsCode()).not.toThrow();
    expect(() => launchVideoEditor()).not.toThrow();
  });
});
