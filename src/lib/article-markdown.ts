import { toString } from "mdast-util-to-string";
import type { Root } from "mdast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

function addHeadingIds(tree: Root) {
  let index = 0;
  return tree.children.flatMap((node) => {
    if (node.type !== "heading") return [];
    const text = toString(node);
    const slug = text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "");
    const id = `section-${++index}${slug ? `-${slug}` : ""}`;
    // A Markdown H1 starts a section under the article's page title.
    if (node.depth === 1) node.depth = 2;
    node.data = { ...node.data, hProperties: { id } };
    return [{ id, text, depth: node.depth }];
  });
}

const parser = unified().use(remarkParse).use(remarkGfm);

export function articleHeadings(content: string) {
  return addHeadingIds(parser.parse(content)).filter(({ depth }) => depth <= 3);
}

export function remarkArticleHeadings() {
  return (tree: Root) => {
    addHeadingIds(tree);
  };
}
