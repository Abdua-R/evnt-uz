import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Eye, Edit3, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface MarkdownEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    minLength?: number;
    rows?: number;
    error?: string;
}

export const MarkdownEditor: React.FC<MarkdownEditorProps> = ({
    value,
    onChange,
    placeholder = "Write your description...",
    minLength = 20,
    rows = 6,
    error
}) => {
    const [isPreview, setIsPreview] = useState(false);
    const [showHelp, setShowHelp] = useState(false);

    const markdownExamples = [
        { syntax: '**bold**', result: 'bold text' },
        { syntax: '*italic*', result: 'italic text' },
        { syntax: '# Heading', result: 'large heading' },
        { syntax: '## Subheading', result: 'smaller heading' },
        { syntax: '- item', result: 'bullet list' },
        { syntax: '1. item', result: 'numbered list' },
        { syntax: '[link](url)', result: 'clickable link' },
        { syntax: '`code`', result: 'inline code' },
        { syntax: '```code```', result: 'code block' },
        { syntax: '| a | b |', result: 'table' },
        { syntax: '- [x] task', result: 'checkbox' },
        { syntax: '> quote', result: 'blockquote' },
    ];

    return (
        <div className="relative">
            {/* Toolbar */}
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setIsPreview(false)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors ${
                            !isPreview
                                ? 'bg-[#FF0000]/10 text-[#FF0000] border border-[#FF0000]'
                                : 'bg-gray-100 text-gray-500 border border-gray-200 hover:bg-gray-200'
                        }`}
                    >
                        <Edit3 size={14} />
                        Edit
                    </button>
                    <button
                        type="button"
                        onClick={() => setIsPreview(true)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors ${
                            isPreview
                                ? 'bg-[#FF0000]/10 text-[#FF0000] border border-[#FF0000]'
                                : 'bg-gray-100 text-gray-500 border border-gray-200 hover:bg-gray-200'
                        }`}
                    >
                        <Eye size={14} />
                        Preview
                    </button>
                </div>
                <button
                    type="button"
                    onClick={() => setShowHelp(!showHelp)}
                    className={`px-2 py-1.5 text-xs rounded-lg flex items-center gap-1 transition-colors ${
                        showHelp
                            ? 'bg-blue-50 text-blue-600'
                            : 'text-gray-400 hover:text-gray-600'
                    }`}
                >
                    <HelpCircle size={14} />
                    Markdown
                </button>
            </div>

            {/* Help Panel */}
            <AnimatePresence>
                {showHelp && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mb-3 overflow-hidden"
                    >
                        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                            <p className="text-xs text-gray-500 mb-2">Markdown Syntax (GitHub Flavored):</p>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                {markdownExamples.map((ex, i) => (
                                    <div key={i} className="flex items-center gap-2 text-xs">
                                        <code className="bg-gray-200 px-1.5 py-0.5 rounded text-[#FF0000] font-mono text-[10px]">
                                            {ex.syntax}
                                        </code>
                                        <span className="text-gray-500">= {ex.result}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Editor / Preview */}
            <div className="relative">
                {isPreview ? (
                    <div className="bg-white border border-gray-200 rounded-xl p-4 min-h-[160px] overflow-auto light-scrollbar markdown-preview">
                        {value ? (
                            <ReactMarkdown
                                remarkPlugins={[remarkGfm]}
                                components={{
                                    h1: ({children}) => <h1 className="text-2xl font-bold text-gray-900 mb-4 mt-2 border-b border-gray-200 pb-2">{children}</h1>,
                                    h2: ({children}) => <h2 className="text-xl font-bold text-gray-900 mb-3 mt-4">{children}</h2>,
                                    h3: ({children}) => <h3 className="text-lg font-semibold text-gray-900 mb-2 mt-3">{children}</h3>,
                                    h4: ({children}) => <h4 className="text-base font-semibold text-gray-800 mb-2 mt-2">{children}</h4>,
                                    p: ({children}) => <p className="text-gray-700 mb-3 leading-relaxed">{children}</p>,
                                    a: ({href, children}) => <a href={href} className="text-[#FF0000] hover:underline" target="_blank" rel="noopener noreferrer">{children}</a>,
                                    strong: ({children}) => <strong className="font-bold text-gray-900">{children}</strong>,
                                    em: ({children}) => <em className="italic text-gray-700">{children}</em>,
                                    code: ({className, children, ...props}) => {
                                        const isBlock = className?.includes('language-');
                                        if (isBlock) {
                                            return (
                                                <code className="block bg-gray-900 text-gray-100 rounded-lg p-4 my-3 overflow-x-auto text-sm font-mono whitespace-pre">
                                                    {children}
                                                </code>
                                            );
                                        }
                                        return <code className="bg-gray-100 text-[#FF0000] px-1.5 py-0.5 rounded text-sm font-mono">{children}</code>;
                                    },
                                    pre: ({children}) => <pre className="my-3">{children}</pre>,
                                    ul: ({children}) => <ul className="list-disc list-inside text-gray-700 mb-3 space-y-1 ml-2">{children}</ul>,
                                    ol: ({children}) => <ol className="list-decimal list-inside text-gray-700 mb-3 space-y-1 ml-2">{children}</ol>,
                                    li: ({children, className}) => {
                                        // Handle task list items
                                        if (className?.includes('task-list-item')) {
                                            return <li className="list-none flex items-start gap-2">{children}</li>;
                                        }
                                        return <li className="text-gray-700">{children}</li>;
                                    },
                                    blockquote: ({children}) => (
                                        <blockquote className="border-l-4 border-[#FF0000] pl-4 py-2 my-3 bg-gray-50 rounded-r-lg italic text-gray-600">
                                            {children}
                                        </blockquote>
                                    ),
                                    hr: () => <hr className="my-6 border-gray-200" />,
                                    table: ({children}) => (
                                        <div className="overflow-x-auto my-4">
                                            <table className="min-w-full border-collapse border border-gray-200 rounded-lg overflow-hidden">
                                                {children}
                                            </table>
                                        </div>
                                    ),
                                    thead: ({children}) => <thead className="bg-gray-100">{children}</thead>,
                                    tbody: ({children}) => <tbody className="divide-y divide-gray-200">{children}</tbody>,
                                    tr: ({children}) => <tr className="hover:bg-gray-50">{children}</tr>,
                                    th: ({children}) => <th className="px-4 py-2 text-left text-sm font-semibold text-gray-900 border border-gray-200">{children}</th>,
                                    td: ({children}) => <td className="px-4 py-2 text-sm text-gray-700 border border-gray-200">{children}</td>,
                                    input: ({type, checked, ...props}) => {
                                        if (type === 'checkbox') {
                                            return (
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    readOnly
                                                    className="w-4 h-4 rounded border-gray-300 text-[#FF0000] focus:ring-[#FF0000] mr-2"
                                                />
                                            );
                                        }
                                        return <input type={type} {...props} />;
                                    },
                                    img: ({src, alt}) => (
                                        <img src={src} alt={alt} className="max-w-full h-auto rounded-lg my-3" />
                                    ),
                                    del: ({children}) => <del className="line-through text-gray-500">{children}</del>,
                                }}
                            >
                                {value}
                            </ReactMarkdown>
                        ) : (
                            <p className="text-gray-400 italic">Nothing to preview yet...</p>
                        )}
                    </div>
                ) : (
                    <textarea
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder={placeholder}
                        rows={rows}
                        className={`w-full bg-white border rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-colors resize-none font-mono text-sm light-scrollbar ${
                            error ? 'border-red-500' : 'border-gray-200'
                        }`}
                    />
                )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between mt-2">
                <p className="text-gray-500 text-xs">
                    {value.length} characters {minLength > 0 && `(min ${minLength})`}
                </p>
                <p className="text-gray-400 text-xs">
                    Supports Markdown formatting
                </p>
            </div>

            {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
        </div>
    );
};
