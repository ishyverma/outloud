import { isValidElement, type ReactNode } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { readDrawing } from '@/lib/drawing';
import { Drawing } from './drawing';

function Block({ children }: { children?: ReactNode }) {
  if (isValidElement<{ className?: string; children?: ReactNode }>(children)) {
    const { className, children: text } = children.props;
    if (className === 'language-draw') {
      const picture = readDrawing(String(text));
      return picture ? <Drawing picture={picture} /> : null;
    }
  }
  return <pre>{children}</pre>;
}
const PARTS = { pre: Block };

/** Text from a model can't add HTML, and can't load images, which could leak data in a URL. */
export function Prose({ children }: { children: string }) {
  return (
    <div className="prose-tight">
      <Markdown remarkPlugins={[remarkGfm]} disallowedElements={['img']} components={PARTS}>
        {children}
      </Markdown>
    </div>
  );
}
