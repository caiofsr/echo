import { describe, it, expect } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { renderToString } from "react-dom/server";
import { EchoIcon, iconNames, iconSource } from "../src/components/ui/icons";

const publicDir = join(import.meta.dir, "..", "public");

describe("EchoIcon component", () => {
  it("has an illustrated and a simplified SVG for every registered icon", () => {
    for (const name of iconNames) {
      expect(existsSync(join(publicDir, `icons/${name}.svg`))).toBe(true);
      expect(existsSync(join(publicDir, `icons/${name}-sm.svg`))).toBe(true);
    }
  });

  it("uses the simplified version at small sizes", () => {
    expect(iconSource("board", 20)).toBe("/icons/board-sm.svg");
    expect(iconSource("board", 28)).toBe("/icons/board-sm.svg");
    expect(iconSource("board", 32)).toBe("/icons/board.svg");
    expect(iconSource("board", 72)).toBe("/icons/board.svg");
  });

  it("is decorative unless it has a title", () => {
    const html = renderToString(<EchoIcon name="board" />);
    expect(html).toContain('alt=""');
    expect(html).toContain('aria-hidden="true"');

    const titled = renderToString(
      <EchoIcon name="timer" title="Tempo ativo" />,
    );
    expect(titled).toContain('alt="Tempo ativo"');
    expect(titled).not.toContain("aria-hidden");
  });

  it("respects custom sizes", () => {
    const html = renderToString(<EchoIcon name="edit" size={18} />);
    expect(html).toContain('width="18"');
    expect(html).toContain('height="18"');
  });
});
