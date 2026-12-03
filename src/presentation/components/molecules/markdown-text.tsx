import { cn } from "cn";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

type MarkdownTextProps = { source: string; className?: string };

/**
 * Deskripsi tugas (markdown) sebagai teks berformat. HTML mentah tidak dirender
 * (bawaan react-markdown), dan link selalu dibuka di tab baru.
 */
export function MarkdownText({ source, className }: MarkdownTextProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 text-sm break-words",
        "[&_a]:underline [&_a]:underline-offset-4 [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground",
        "[&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:font-mono [&_code]:text-xs [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3",
        "[&_h1]:text-base [&_h1]:font-semibold [&_h2]:text-base [&_h2]:font-semibold [&_h3]:font-semibold",
        "[&_li:has(>input)]:list-none [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5",
        "[&_table]:w-full [&_td]:border [&_td]:px-2 [&_th]:border [&_th]:px-2",
        className,
      )}
    >
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {source}
      </Markdown>
    </div>
  );
}
