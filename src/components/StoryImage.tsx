import { useState, type ImgHTMLAttributes } from 'react';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src?: string | null;
  alt: string;
  priority?: boolean;
};

// Feed items sometimes supply tracking pixels, favicons, or WordPress site logos.
export function usablePhoto(url?: string | null) {
  return !!url && /^https?:\/\//i.test(url)
    && !/(?:favicon|gravatar\.com|site[-_]?icon|\/logo[.-]|[\/_-]\d{1,2}x\d{1,2}\.|[?&](?:key|api_key)=)/i.test(url);
}

export function StoryImage({ src, alt, loading, priority = false, ...props }: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  const useSource = usablePhoto(src) && failed !== src;
  const file = useSource ? src!.replace(/&amp;/g, '&').replace(/^http:/i, 'https:') : '/river.svg';
  return <img {...props} loading={loading ?? (priority ? 'eager' : 'lazy')}
    decoding="async" referrerPolicy="no-referrer"
    src={file} alt={useSource ? alt : ''}
    onLoad={event => {
      if (useSource && event.currentTarget.naturalWidth < 96) setFailed(src!);
      props.onLoad?.(event);
    }}
    onError={event => {
      if (useSource) setFailed(src!);
      props.onError?.(event);
    }}
  />;
}
