import React, { useMemo } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

// Configure marked defaults
marked.setOptions({
  gfm: true,
  breaks: true,
});

/**
 * Pre-processes LaTeX math notation into clean, accessible HTML badges/blocks
 * prior to Markdown parsing.
 */
function preprocessMathAndFormulas(text) {
  if (!text) return '';

  let cleaned = text;

  // Clean LaTeX display math $$...$$
  cleaned = cleaned.replace(/\$\$([\s\S]*?)\$\$/g, (match, formula) => {
    let cleanFormula = formula
      .replace(/\\text\{([^}]+)\}/g, '$1')
      .replace(/\\times/g, '×')
      .replace(/\\div/g, '÷')
      .replace(/\\pm/g, '±')
      .replace(/\\le/g, '≤')
      .replace(/\\ge/g, '≥')
      .replace(/\\ne/g, '≠')
      .replace(/\\approx/g, '≈')
      .replace(/\\_/g, '_')
      .trim();
    return `<div class="formula-display-card"><code>${cleanFormula}</code></div>`;
  });

  // Clean LaTeX inline math $...$ (avoiding currency like $100)
  cleaned = cleaned.replace(/(?<!\\)\$([^\$\n]+?)\$(?!\d)/g, (match, formula) => {
    // If it looks like a currency or solitary number, leave it
    if (/^\s*\d+([.,]\d+)?\s*$/.test(formula)) {
      return match;
    }
    let cleanFormula = formula
      .replace(/\\text\{([^}]+)\}/g, '$1')
      .replace(/\\times/g, '×')
      .replace(/\\div/g, '÷')
      .replace(/\\pm/g, '±')
      .replace(/\\le/g, '≤')
      .replace(/\\ge/g, '≥')
      .replace(/\\ne/g, '≠')
      .replace(/\\approx/g, '≈')
      .replace(/\\_/g, '_')
      .trim();
    return `<code class="formula-inline-badge">${cleanFormula}</code>`;
  });

  return cleaned;
}

export const MarkdownRenderer = ({ content, className = '', isUser = false }) => {
  const renderedHtml = useMemo(() => {
    if (!content) return '';

    try {
      // 1. Preprocess formulas
      const preprocessed = preprocessMathAndFormulas(content);

      // 2. Parse Markdown to HTML
      const rawHtml = marked.parse(preprocessed);

      // 3. Sanitize output safely
      return DOMPurify.sanitize(rawHtml, {
        ADD_TAGS: ['span', 'div', 'code', 'pre', 'mark', 'hr', 'table', 'thead', 'tbody', 'tr', 'th', 'td'],
        ADD_ATTR: ['class', 'target', 'rel']
      });
    } catch (e) {
      console.error('Error parsing markdown:', e);
      return content;
    }
  }, [content]);

  return (
    <div
      className={`markdown-preview ${isUser ? 'markdown-preview-user' : 'markdown-preview-assistant'} ${className}`}
      dangerouslySetInnerHTML={{ __html: renderedHtml }}
    />
  );
};

export default MarkdownRenderer;
