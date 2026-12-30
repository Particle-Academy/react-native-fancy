import { parse, type XmlAST } from "react-native-svg";
import { inlineStyles } from "react-native-svg/css";

test("the installed SVG CSS adapter applies nested selectors and leaves non-matching paths alone", () => {
  const found: Record<string, XmlAST> = {};
  const xml = `<svg xmlns="http://www.w3.org/2000/svg">
    <style>g > path.accent[id="matched"] { fill: #123456; stroke-width: 3; }</style>
    <g><path id="matched" class="accent" d="M0 0L1 1" />
       <path id="other" class="quiet" d="M0 0L2 2" /></g>
  </svg>`;
  const result = parse(xml, (root) => {
    const styled = inlineStyles(root);
    const visit = (node: XmlAST) => {
      if (typeof node.props.id === "string") found[node.props.id] = node;
      for (const child of node.children) if (typeof child !== "string") visit(child);
    };
    visit(styled);
    return styled;
  });
  expect(result).not.toBeNull();
  expect(found.matched?.props.style).toMatchObject({ fill: "#123456", strokeWidth: "3" });
  expect(found.other?.props.style).toBeUndefined();
});
