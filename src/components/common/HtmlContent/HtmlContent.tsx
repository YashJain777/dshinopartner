/**
 * HtmlContent — lightweight, theme-aware HTML renderer for CMS & FAQ copy.
 *
 * Supports Quill-generated HTML (h1-h3, p, strong/b, em/i, u, a, br, ul/ol/li
 * including `data-list="bullet" | "ordered"` and `ql-ui` spans) as well as
 * plain text, without third-party native or React-19-incompatible dependencies.
 */

import React, {useMemo} from 'react';
import {Linking, StyleProp, StyleSheet, TextStyle, View, ViewStyle} from 'react-native';
import {Text} from '../../atoms/Text';
import {useTheme} from '../../../hooks/useTheme';
import {decodeHtmlEntities} from '../../../utils/cms.utils';

export interface HtmlContentProps {
  html?: string | null;
  baseFontSize?: number;
  style?: StyleProp<ViewStyle>;
}

type Block =
  | {type: 'h1' | 'h2' | 'h3' | 'p'; html: string}
  | {type: 'li'; ordered: boolean; index: number; html: string}
  | {type: 'spacer'};

interface InlineStyleState {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  href?: string;
}

const BLOCK_REGEX =
  /<(h[1-6]|p|li)([^>]*)>([\s\S]*?)<\/\1>|<(ul|ol)[^>]*>([\s\S]*?)<\/\4>/gi;
const INLINE_TAG_REGEX = /<(\/?)(strong|b|em|i|u|a|br)([^>]*)>/gi;

const parseBlocks = (rawHtml: string): Block[] => {
  const cleaned = rawHtml
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<span[^>]*class="[^"]*ql-ui[^"]*"[^>]*>[\s\S]*?<\/span>/gi, '')
    .trim();

  if (!/<[a-z][\s\S]*>/i.test(cleaned)) {
    return cleaned
      .split(/\n{2,}/)
      .map(p => p.trim())
      .filter(Boolean)
      .map(p => ({type: 'p', html: p}));
  }

  const blocks: Block[] = [];
  let match: RegExpExecArray | null;
  BLOCK_REGEX.lastIndex = 0;

  while ((match = BLOCK_REGEX.exec(cleaned)) !== null) {
    if (match[4]) {
      // <ul> or <ol> container: parse inner <li> items
      const defaultOrdered = match[4].toLowerCase() === 'ol';
      const inner = match[5];
      const liRegex = /<li([^>]*)>([\s\S]*?)<\/li>/gi;
      let liMatch: RegExpExecArray | null;
      let orderCounter = 0;
      while ((liMatch = liRegex.exec(inner)) !== null) {
        const attrs = liMatch[1] || '';
        const isBullet = /data-list=["']bullet["']/i.test(attrs);
        const isOrdered = /data-list=["']ordered["']/i.test(attrs);
        const ordered = isBullet ? false : isOrdered ? true : defaultOrdered;
        orderCounter = ordered ? orderCounter + 1 : 0;
        const content = liMatch[2].trim();
        if (content) {
          blocks.push({type: 'li', ordered, index: orderCounter, html: content});
        }
      }
      continue;
    }

    const tag = match[1].toLowerCase();
    const content = match[3].trim();
    if (!content || /^<br\s*\/?>$/i.test(content)) {
      if (tag === 'p') {
        blocks.push({type: 'spacer'});
      }
      continue;
    }

    if (tag === 'h1') {
      blocks.push({type: 'h1', html: content});
    } else if (tag === 'h2') {
      blocks.push({type: 'h2', html: content});
    } else if (tag.startsWith('h')) {
      blocks.push({type: 'h3', html: content});
    } else {
      blocks.push({type: 'p', html: content});
    }
  }

  if (blocks.length === 0 && cleaned) {
    blocks.push({type: 'p', html: cleaned});
  }

  return blocks;
};

const renderInline = (
  html: string,
  linkColor: string,
  baseStyle: TextStyle,
): React.ReactNode[] => {
  const nodes: React.ReactNode[] = [];
  const stack: InlineStyleState[] = [];
  let lastIndex = 0;
  let key = 0;
  INLINE_TAG_REGEX.lastIndex = 0;

  const pushText = (raw: string) => {
    const stripped = decodeHtmlEntities(raw.replace(/<[^>]+>/g, ''));
    if (!stripped) {
      return;
    }
    const merged = stack.reduce<InlineStyleState>(
      (acc, cur) => ({...acc, ...cur}),
      {},
    );
    const style: TextStyle = {};
    if (merged.bold) {
      style.fontWeight = '700';
    }
    if (merged.italic) {
      style.fontStyle = 'italic';
    }
    if (merged.underline || merged.href) {
      style.textDecorationLine = 'underline';
    }
    if (merged.href) {
      style.color = linkColor;
    }

    const href = merged.href;
    nodes.push(
      <Text
        key={`t-${key++}`}
        style={[baseStyle, style]}
        onPress={href ? () => Linking.openURL(href).catch(() => {}) : undefined}>
        {stripped}
      </Text>,
    );
  };

  let match: RegExpExecArray | null;
  while ((match = INLINE_TAG_REGEX.exec(html)) !== null) {
    if (match.index > lastIndex) {
      pushText(html.slice(lastIndex, match.index));
    }
    const isClosing = match[1] === '/';
    const tag = match[2].toLowerCase();
    const attrs = match[3] || '';

    if (tag === 'br') {
      nodes.push(<Text key={`br-${key++}`}>{'\n'}</Text>);
    } else if (isClosing) {
      stack.pop();
    } else if (tag === 'strong' || tag === 'b') {
      stack.push({bold: true});
    } else if (tag === 'em' || tag === 'i') {
      stack.push({italic: true});
    } else if (tag === 'u') {
      stack.push({underline: true});
    } else if (tag === 'a') {
      const hrefMatch = attrs.match(/href=["']([^"']+)["']/i);
      stack.push({href: hrefMatch?.[1]});
    }

    lastIndex = INLINE_TAG_REGEX.lastIndex;
  }

  if (lastIndex < html.length) {
    pushText(html.slice(lastIndex));
  }

  return nodes;
};

export const HtmlContent: React.FC<HtmlContentProps> = ({
  html,
  baseFontSize = 14,
  style,
}) => {
  const {t} = useTheme();
  const blocks = useMemo(() => (html ? parseBlocks(html) : []), [html]);

  if (!blocks.length) {
    return null;
  }

  const bodyStyle: TextStyle = {
    fontSize: baseFontSize,
    lineHeight: Math.round(baseFontSize * 1.55),
    color: t.textSecondary,
  };

  return (
    <View style={[styles.root, style]}>
      {blocks.map((block, idx) => {
        if (block.type === 'spacer') {
          return <View key={idx} style={styles.spacer} />;
        }

        if (block.type === 'h1' || block.type === 'h2' || block.type === 'h3') {
          const headingStyle: TextStyle =
            block.type === 'h1'
              ? {fontSize: 19, lineHeight: 26, fontWeight: '700', color: t.textHeading}
              : block.type === 'h2'
              ? {fontSize: 16, lineHeight: 22, fontWeight: '700', color: t.textHeading}
              : {fontSize: 14.5, lineHeight: 20, fontWeight: '600', color: t.textHeading};

          return (
            <Text key={idx} style={[styles.heading, idx > 0 && styles.headingTop, headingStyle]}>
              {renderInline(block.html, t.brandAction, headingStyle)}
            </Text>
          );
        }

        if (block.type === 'li') {
          const marker = block.ordered ? `${block.index}.` : '•';
          return (
            <View key={idx} style={styles.listRow}>
              <Text style={[styles.marker, bodyStyle, {color: t.textPrimary}]}>
                {marker}
              </Text>
              <Text style={[styles.listText, bodyStyle]}>
                {renderInline(block.html, t.brandAction, bodyStyle)}
              </Text>
            </View>
          );
        }

        return (
          <Text key={idx} style={[styles.paragraph, bodyStyle]}>
            {renderInline(block.html, t.brandAction, bodyStyle)}
          </Text>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    gap: 0,
  },
  spacer: {
    height: 10,
  },
  heading: {
    marginBottom: 4,
  },
  headingTop: {
    marginTop: 10,
  },
  paragraph: {
    marginBottom: 6,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingLeft: 4,
    marginBottom: 3,
    gap: 8,
  },
  marker: {
    minWidth: 16,
    fontWeight: '600',
  },
  listText: {
    flex: 1,
  },
});
