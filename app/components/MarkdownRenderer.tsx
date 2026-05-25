import React from 'react';
import ReactMarkdown, { type Options } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

interface MarkdownRendererProps {
  children: string;
}

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ children }) => {
  const markdownComponents: Options['components'] = {
    div: ({ node, className, ...props }) => <div className={className} {...props} />,
  };

  // Preprocess the markdown string
  const preprocessMarkdown = (text: string): string => {
    let processed = text;
    // Replace \frac with \dfrac and @@ with placeholder
    processed = processed.replaceAll("@@\n", "$$$$\n").replaceAll("\n##", "\n$$$$").replaceAll("@@", "$$$$").replaceAll("##", "$$$$").replaceAll("\\frac", "\\dfrac");
    return processed;
  };

  const processedMarkdown = preprocessMarkdown(children);

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
      components={markdownComponents}
    >
      {processedMarkdown}
    </ReactMarkdown>
  );
};

export default MarkdownRenderer;
