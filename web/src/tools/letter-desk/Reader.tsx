/** 打開分享連結的畫面：整個視窗就是一封信，看完可以寫回信 */
import { PenLine } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ensureFont } from '@/core/fonts';
import { Button } from '@/ui';
import { charsOf } from './art';
import { fontsOf, mailConfig, mailCss, mountInPage, type SharedMail, titleOf } from './mail';
import { SCENES } from './model';
import { S } from './strings';

/** 字型最多等幾毫秒 */
const FONT_WAIT = 4000;
const CSS = mailCss(true)('#letter-mail');

export function Reader({
  mail,
  onReply,
  onWrite,
}: {
  mail: SharedMail;
  /** 信匣滿了時沒有 */
  onReply?: () => void;
  onWrite: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const { letter: l, keys, level } = mail;
  useEffect(() => {
    const before = document.title;
    document.title = titleOf(l);
    return () => {
      document.title = before;
    };
  }, [l]);
  useEffect(() => {
    let live = true;
    const text = charsOf(l);
    const fonts = Promise.all(
      fontsOf(l).map(([family, weight]) => ensureFont(family, weight, text).catch(() => undefined)),
    );
    void Promise.race([fonts, new Promise((r) => setTimeout(r, FONT_WAIT))]).then(
      () => live && setReady(true),
    );
    return () => {
      live = false;
    };
  }, [l]);
  useEffect(() => {
    const el = root.current;
    if (!ready || !el) return;
    const config = mailConfig(l, null, { keys, level, sound: level > 0 ? SCENES[l.scene][1] : '' });
    const handle = mountInPage(el, config);
    return () => handle.destroy();
  }, [ready, l, keys, level]);
  return (
    <main className="fixed inset-0 bg-[#12161c]" data-testid="letter-reader">
      <h1 className="sr-only">{titleOf(l)}</h1>
      <style>{CSS}</style>
      <div id="letter-mail" ref={root} />
      <div className="absolute top-3 right-3 z-10 flex flex-wrap justify-end gap-2">
        <Button icon={<PenLine />} onClick={onReply ?? onWrite} data-testid="letter-reply">
          {onReply ? S.reply : S.write}
        </Button>
      </div>
    </main>
  );
}
