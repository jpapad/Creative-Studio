import React, { useMemo } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { captionLines, keywordIndexes, timedWords } from '../lib/captions';
import { FPS } from '../lib/schema';
import { captionPosition } from '../lib/subtitle';
import type { Scene } from '../lib/schema';
import { boxStyle, charWidth, subtitleLook, wordStyle } from './subtitle-look';
import { clamp, type Theme } from './theme';

export const Captions: React.FC<{ scene: Scene; /** Ύψος που πιάνει το badge πάνω αριστερά. */ badge: number; isTitle: boolean; theme: Theme }> = ({ scene, badge, isTitle, theme }) => {
  const t = useCurrentFrame() / FPS;
  const { captions: c, texture } = theme.preset;
  const { subtitle: st, portrait } = theme;
  const k = portrait ? 1 : 0;
  const look = subtitleLook(st, theme.preset);
  const { karaoke, effect, own } = look;
  const side = portrait ? 80 : 150;
  const scale = st.fontSize / c.size[0];
  // Μεγαλύτερα γράμματα, λιγότεροι χαρακτήρες: η γραμμή χωρά πάντα. Το karaoke έχει αραιότερες λέξεις.
  const base = Math.max(8, Math.round((c.maxChars[k] / scale) * (karaoke && c.mode !== 'active' ? 0.85 : 1)));
  const cw = charWidth(look) + (karaoke ? 0.04 : 0), room = (portrait ? 1080 : 1920) - side * 2 - (look.box ? 80 : 0);
  const longest = useMemo(() => Math.max(1, ...timedWords(scene).map((w) => w.text.length)), [scene]);
  const size = own ? Math.min(c.size[k] * scale, room / (longest * cw * 1.08)) : c.size[k] * scale;
  // Στο 9:16 έως δύο γραμμές. Σε πλαίσιο μία, ώστε να αγκαλιάζει το κείμενο.
  const chars = own ? Math.max(8, Math.min(base, Math.floor((room * (portrait && !look.box ? 1.7 : 1)) / (size * cw)))) : base;
  const lines = useMemo(() => captionLines(scene, chars), [scene, chars]);
  const line = lines.find((l) => t >= l.start && t < l.end);
  if (!line) return null;
  const keys = effect === 'keyword' ? keywordIndexes(line) : null;
  const position = captionPosition(st, scene, isTitle);
  const anim = look.animation;
  const at = t - line.start;
  const pop = anim === 'pop' ? interpolate(at, [0, 0.09, 0.16], [0.78, 1.05, 1], clamp) : anim === null && effect === 'keyword' ? interpolate(at, [0, 0.1], [0.9, 1], clamp) : 1;
  const opacity = anim === 'fade' ? Math.min(interpolate(at, [0, 0.16], [0, 1], clamp), interpolate(line.end - t, [0, 0.12], [0, 1], clamp)) : 1;
  const top = Math.max(portrait ? 230 : texture.letterbox ? 150 : 84, theme.reserveTop ?? 0) + badge;
  return (
    <AbsoluteFill style={{ justifyContent: { bottom: 'flex-end', center: 'center', top: 'flex-start' }[position], alignItems: 'center', padding: position === 'bottom' ? `0 ${side}px ${c.bottom[k]}px` : position === 'top' ? `${top}px ${side}px 0` : `0 ${side}px` }}>
      <div style={{ ...boxStyle(look, size, position === 'bottom'), fontSize: size, lineHeight: effect === 'keyword' ? 1.36 : 1.28, textAlign: 'center', textWrap: 'balance', opacity, transform: pop !== 1 ? `scale(${pop})` : look.paper ? 'rotate(0.5deg)' : undefined }}>
        {line.words.map((w, i) => {
          const start = w.start, end = line.words[i + 1]?.start ?? line.end;
          const now = t >= start && t < end;
          // transform και όχι fontSize: η γραμμή δεν μετακινείται όταν μεγαλώνει η λέξη.
          const up = now && (anim === null || anim === 'pop') ? interpolate(t - start, [0, 0.08], [1, 1.12], clamp) : 1;
          return <React.Fragment key={i}><span style={wordStyle(look, now, !!keys?.has(i), up)}>{w.text}</span>{' '}</React.Fragment>;
        })}
      </div>
    </AbsoluteFill>
  );
};
