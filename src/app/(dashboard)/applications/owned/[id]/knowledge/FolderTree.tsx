"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Folder, FolderOpen } from "lucide-react";
import type { KnowledgeFolderNode } from "@/lib/knowledge-console-api";

type FolderTreeProps = {
  nodes: KnowledgeFolderNode[];
  /** Single selection (documents panel). */
  selectedId?: number | null;
  onSelect?: (node: KnowledgeFolderNode) => void;
  /** Multi selection with checkboxes (playground scope). */
  checkedIds?: Set<number>;
  onToggleCheck?: (node: KnowledgeFolderNode) => void;
};

/** Flattens the tree for selects: "Layanan / FAQ". */
export function flattenFolders(
  nodes: KnowledgeFolderNode[],
  prefix = "",
): Array<{ id: number; label: string; node: KnowledgeFolderNode }> {
  return nodes.flatMap((node) => {
    const label = prefix ? `${prefix} / ${node.name}` : node.name;
    return [
      { id: node.id, label, node },
      ...flattenFolders(node.children, label),
    ];
  });
}

export function findFolder(
  nodes: KnowledgeFolderNode[],
  id: number | null | undefined,
): KnowledgeFolderNode | null {
  if (id === null || id === undefined) return null;
  for (const node of nodes) {
    if (node.id === id) return node;
    const child = findFolder(node.children, id);
    if (child) return child;
  }
  return null;
}

export default function FolderTree(props: FolderTreeProps) {
  if (props.nodes.length === 0) {
    return (
      <p className="px-2 py-4 text-sm text-[var(--text-secondary)]">
        Belum ada folder.
      </p>
    );
  }
  return (
    <ul className="space-y-0.5">
      {props.nodes.map((node) => (
        <FolderTreeItem key={node.id} node={node} depth={0} {...props} />
      ))}
    </ul>
  );
}

function FolderTreeItem({
  node,
  depth,
  ...props
}: FolderTreeProps & { node: KnowledgeFolderNode; depth: number }) {
  const [expanded, setExpanded] = useState(depth < 1);
  const selected = props.selectedId === node.id;
  const hasChildren = node.children.length > 0;
  const checked = props.checkedIds?.has(node.id) ?? false;

  return (
    <li>
      <div
        className={`flex items-center gap-1 rounded-md pr-2 text-sm transition-colors ${
          selected
            ? "bg-[var(--action-primary)]/10 text-[var(--action-primary)]"
            : "text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        }`}
        style={{ paddingLeft: `${depth * 14 + 4}px` }}
      >
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className={`p-1 rounded ${hasChildren ? "visible" : "invisible"}`}
          aria-label={expanded ? "Tutup" : "Buka"}
        >
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
        </button>
        {props.onToggleCheck && (
          <input
            type="checkbox"
            checked={checked}
            onChange={() => props.onToggleCheck?.(node)}
            className="h-4 w-4 accent-[var(--action-primary)]"
            aria-label={`Pilih ${node.name}`}
          />
        )}
        <button
          type="button"
          onClick={() =>
            props.onSelect ? props.onSelect(node) : props.onToggleCheck?.(node)
          }
          className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left"
        >
          {selected || expanded ? (
            <FolderOpen className="h-4 w-4 shrink-0" />
          ) : (
            <Folder className="h-4 w-4 shrink-0" />
          )}
          <span className="truncate">{node.name}</span>
          <span className="ml-auto shrink-0 text-[10px] text-[var(--text-secondary)]">
            {node.documentCount}
          </span>
        </button>
      </div>
      {expanded && hasChildren && (
        <ul className="space-y-0.5">
          {node.children.map((child) => (
            <FolderTreeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              {...props}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
