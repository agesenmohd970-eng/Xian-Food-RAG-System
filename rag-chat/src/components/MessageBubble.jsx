import { Component } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import styles from './MessageBubble.module.css';

class MarkdownErrorBoundary extends Component {
  constructor(props) { 
    super(props); 
    this.state = { hasError: false }; 
  }
  
  static getDerivedStateFromError() { 
    return { hasError: true }; 
  }
  
  render() {
    if (this.state.hasError) {
      return <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontFamily: 'inherit' }}>{this.props.fallback}</pre>;
    }
    return this.props.children;
  }
}

export default function MessageBubble({ role, content, error }) {
  const isUser = role === 'user';
  const safeContent = String(content ?? '');

  return (
    <div className={`${styles.wrap} ${isUser ? styles.user : styles.assistant}`}>
      {!isUser && (
        <div className={styles.avatar}>🍜</div>
      )}
      <div className={`${styles.bubble} ${isUser ? styles.userBubble : styles.assistantBubble} ${error ? styles.error : ''}`}>
        {isUser ? (
          <p className={styles.text}>{safeContent}</p>
        ) : (
          <MarkdownErrorBoundary fallback={safeContent}>
            <div className={styles.markdown}>
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ node, inline, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || '');
                    return !inline && match ? (
                      <SyntaxHighlighter 
                        style={oneDark} 
                        language={match[1]} 
                        PreTag="div" 
                        {...props}
                      >
                        {String(children).replace(/\n$/, '')}
                      </SyntaxHighlighter>
                    ) : (
                      <code className={styles.inlineCode} {...props}>{children}</code>
                    );
                  },
                }}
              >
                {safeContent}
              </ReactMarkdown>
            </div>
          </MarkdownErrorBoundary>
        )}
      </div>
    </div>
  );
}
