import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/** Text from a model can't add HTML, and can't load images, which could leak data in a URL. */
export function Prose({ children }: { children: string }) {
  return (
    <div className="prose-tight">
      <Markdown remarkPlugins={[remarkGfm]} disallowedElements={['img']}>
        {children}
      </Markdown>
    </div>
  );
}
